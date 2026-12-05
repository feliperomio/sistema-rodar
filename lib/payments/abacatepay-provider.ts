import { prisma } from "@/lib/prisma";
import { getAbacatePayProductId, getAllowedAbacatePayPaymentMethods, getAppUrl, requirePaymentMethod } from "@/lib/payments/config";
import type { CheckoutPaymentMethod, CreateCheckoutParams, PaymentProvider } from "@/lib/payments/types";

type AbacatePayEnvelope<T> = {
  data?: T;
  success?: boolean;
  error?: unknown;
};

type AbacatePayCustomer = {
  id: string;
};

type AbacatePayCheckout = {
  id: string;
  url: string;
  status?: string;
};

function getAbacatePayBaseUrl() {
  return (process.env.ABACATEPAY_BASE_URL ?? "https://api.abacatepay.com/v2").replace(/\/$/, "");
}

function getAbacatePayApiKey() {
  const apiKey = process.env.ABACATEPAY_API_KEY?.trim();
  if (!apiKey) throw new Error("ABACATEPAY_API_KEY precisa estar configurada no backend.");
  return apiKey;
}

async function requestAbacatePay<T>(path: string, body: unknown) {
  const response = await fetch(`${getAbacatePayBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getAbacatePayApiKey()}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body),
    cache: "no-store"
  });

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as AbacatePayEnvelope<T>) : {};
  if (!response.ok || payload.success === false) {
    const apiMessage =
      typeof payload.error === "string"
        ? payload.error
        : payload.error && typeof payload.error === "object" && "message" in payload.error
          ? String((payload.error as { message?: unknown }).message)
          : "Erro na AbacatePay.";
    throw new Error(apiMessage);
  }
  if (!payload.data) throw new Error("Resposta invalida da AbacatePay.");
  return payload.data;
}

function toAbacatePayMethod(paymentMethod: CheckoutPaymentMethod) {
  if (paymentMethod === "card") return "CARD";
  if (paymentMethod === "pix") return "PIX";
  throw new Error("Boleto nao esta disponivel para assinatura recorrente na AbacatePay.");
}

async function ensureCustomer(params: CreateCheckoutParams) {
  const { ctx } = params;
  if (ctx.company.abacatepayCustomerId) return ctx.company.abacatepayCustomerId;

  const user = await prisma.user.findUnique({ where: { id: ctx.userId } });
  if (!user?.email) throw new Error("Usuario sem email para criar customer na AbacatePay.");

  const customer = await requestAbacatePay<AbacatePayCustomer>("/customers/create", {
    email: user.email,
    name: user.name ?? ctx.company.name,
    taxId: ctx.company.document ?? undefined,
    metadata: {
      companyId: ctx.companyId,
      userId: ctx.userId
    }
  });

  await prisma.company.update({
    where: { id: ctx.companyId },
    data: { abacatepayCustomerId: customer.id }
  });

  return customer.id;
}

export const abacatePayProvider: PaymentProvider = {
  code: "ABACATEPAY",
  async createCheckout(params: CreateCheckoutParams) {
    const { ctx, planCode, paymentMethod } = params;
    const productId = getAbacatePayProductId(planCode);
    const selectedPaymentMethod = requirePaymentMethod(paymentMethod, getAllowedAbacatePayPaymentMethods());
    const customerId = await ensureCustomer(params);
    const appUrl = getAppUrl();
    const externalId = `company_${ctx.companyId}_${planCode}_${Date.now()}`;

    const checkout = await requestAbacatePay<AbacatePayCheckout>("/subscriptions/create", {
      items: [{ id: productId, quantity: 1 }],
      customerId,
      methods: [toAbacatePayMethod(selectedPaymentMethod)],
      externalId,
      returnUrl: `${appUrl}/billing?canceled=1`,
      completionUrl: `${appUrl}/billing?success=1`,
      metadata: {
        companyId: ctx.companyId,
        planCode
      }
    });

    await prisma.subscription.upsert({
      where: { companyId: ctx.companyId },
      create: {
        companyId: ctx.companyId,
        status: "INCOMPLETE",
        provider: "ABACATEPAY",
        providerCustomerId: customerId,
        providerCheckoutId: checkout.id,
        providerProductId: productId,
        providerStatus: checkout.status,
        abacatepayCheckoutId: checkout.id,
        abacatepayProductId: productId
      },
      update: {
        status: "INCOMPLETE",
        provider: "ABACATEPAY",
        providerCustomerId: customerId,
        providerCheckoutId: checkout.id,
        providerProductId: productId,
        providerStatus: checkout.status,
        abacatepayCheckoutId: checkout.id,
        abacatepayProductId: productId
      }
    });

    return { provider: "ABACATEPAY", url: checkout.url, checkoutId: checkout.id };
  }
};
