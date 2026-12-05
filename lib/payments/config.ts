import type { PlanCode } from "@prisma/client";
import type { CheckoutPaymentMethod, PaymentProviderCode } from "@/lib/payments/types";

const providerAliases: Record<string, PaymentProviderCode> = {
  stripe: "STRIPE",
  STRIPE: "STRIPE",
  abacatepay: "ABACATEPAY",
  ABACATEPAY: "ABACATEPAY",
  abacate: "ABACATEPAY",
  ABACATE: "ABACATEPAY"
};

export function getPrimaryPaymentProvider(): PaymentProviderCode {
  const configured = process.env.PAYMENT_PROVIDER?.trim();
  if (!configured) return "STRIPE";
  const provider = providerAliases[configured];
  if (!provider) throw new Error("PAYMENT_PROVIDER invalido. Use STRIPE ou ABACATEPAY.");
  return provider;
}

export function getFallbackPaymentProvider(): PaymentProviderCode | null {
  const configured = process.env.PAYMENT_FALLBACK_PROVIDER?.trim();
  if (!configured || configured.toLowerCase() === "none") return null;
  const provider = providerAliases[configured];
  if (!provider) throw new Error("PAYMENT_FALLBACK_PROVIDER invalido. Use STRIPE, ABACATEPAY ou none.");
  return provider;
}

export function getAppUrl() {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL;
  if (!url) throw new Error("NEXT_PUBLIC_APP_URL ou NEXTAUTH_URL precisa estar configurado.");
  return url.replace(/\/$/, "");
}

export function getStripePriceId(planCode: PlanCode) {
  const priceByPlan: Record<PlanCode, string | undefined> = {
    STARTER: process.env.STRIPE_PRICE_STARTER,
    PRO: process.env.STRIPE_PRICE_PRO,
    BUSINESS: process.env.STRIPE_PRICE_BUSINESS
  };
  const priceId = priceByPlan[planCode]?.trim();
  if (!priceId) throw new Error("Plano sem priceId da Stripe configurado.");
  return priceId;
}

export function getAbacatePayProductId(planCode: PlanCode) {
  const productByPlan: Record<PlanCode, string | undefined> = {
    STARTER: process.env.ABACATEPAY_PRODUCT_STARTER,
    PRO: process.env.ABACATEPAY_PRODUCT_PRO,
    BUSINESS: process.env.ABACATEPAY_PRODUCT_BUSINESS
  };
  const productId = productByPlan[planCode]?.trim();
  if (!productId) throw new Error("Plano sem productId da AbacatePay configurado.");
  return productId;
}

export function getAllowedStripePaymentMethods() {
  const configured = process.env.STRIPE_PAYMENT_METHODS ?? "card";
  return configured
    .split(",")
    .map((method) => method.trim().toLowerCase())
    .filter(Boolean) as CheckoutPaymentMethod[];
}

export function getAllowedAbacatePayPaymentMethods() {
  const configured = process.env.ABACATEPAY_PAYMENT_METHODS ?? "card";
  return configured
    .split(",")
    .map((method) => method.trim().toLowerCase())
    .filter(Boolean) as CheckoutPaymentMethod[];
}

export function requirePaymentMethod(method: CheckoutPaymentMethod | undefined, allowed: CheckoutPaymentMethod[]) {
  const selected = method ?? allowed[0] ?? "card";
  if (!allowed.includes(selected)) {
    throw new Error("Forma de pagamento nao habilitada para este provedor.");
  }
  return selected;
}
