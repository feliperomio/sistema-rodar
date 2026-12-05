import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { requireApiTenant, requireRole } from "@/lib/tenant";

const priceByPlan: Record<string, string | undefined> = {
  STARTER: process.env.STRIPE_PRICE_STARTER,
  PRO: process.env.STRIPE_PRICE_PRO,
  BUSINESS: process.env.STRIPE_PRICE_BUSINESS
};

type StripePaymentMethod = "card";

function getAllowedStripePaymentMethods() {
  const configured = process.env.STRIPE_PAYMENT_METHODS ?? "card";
  return configured
    .split(",")
    .map((method) => method.trim())
    .filter((method) => method === "card")
    .filter(Boolean) as StripePaymentMethod[];
}

function getSelectedPaymentMethod(paymentMethod: unknown) {
  const allowed = getAllowedStripePaymentMethods();
  if (typeof paymentMethod !== "string") return allowed[0] ?? "card";
  const normalized = paymentMethod.trim().toLowerCase() as StripePaymentMethod;
  if (!allowed.includes(normalized)) {
    throw new Error("Forma de pagamento nao habilitada para esta conta.");
  }
  return normalized;
}

export async function POST(request: Request) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    const { planCode, paymentMethod } = (await request.json()) as { planCode: string; paymentMethod?: string };
    const price = priceByPlan[planCode]?.trim();
    if (!price) return NextResponse.json({ error: "Plano sem priceId configurado." }, { status: 400 });
    const selectedPaymentMethod = getSelectedPaymentMethod(paymentMethod);
    let customerId = ctx.company.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ name: ctx.company.name, metadata: { companyId: ctx.companyId } });
      customerId = customer.id;
      await prisma.company.update({ where: { id: ctx.companyId }, data: { stripeCustomerId: customerId } });
    }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      payment_method_types: [selectedPaymentMethod],
      billing_address_collection: "required",
      customer_update: { name: "auto", address: "auto" },
      tax_id_collection: { enabled: true },
      line_items: [{ price, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=1`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?canceled=1`,
      metadata: { companyId: ctx.companyId, planCode, paymentMethod: selectedPaymentMethod }
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao criar checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
