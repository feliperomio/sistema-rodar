import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getAllowedStripePaymentMethods, getAppUrl, getStripePriceId, requirePaymentMethod } from "@/lib/payments/config";
import type { CreateCheckoutParams, PaymentProvider, PortalResult } from "@/lib/payments/types";

async function createPixPaymentSession(params: {
  customerId: string;
  priceId: string;
  planCode: string;
  companyId: string;
}) {
  const price = await stripe.prices.retrieve(params.priceId, { expand: ["product"] });
  if (!price.unit_amount || !price.currency) {
    throw new Error("O priceId selecionado precisa ter valor e moeda definidos para Pix.");
  }
  const product = price.product as Stripe.Product;
  const appUrl = getAppUrl();
  return stripe.checkout.sessions.create({
    mode: "payment",
    customer: params.customerId,
    payment_method_types: ["pix"],
    billing_address_collection: "required",
    customer_update: { name: "auto", address: "auto" },
    line_items: [
      {
        price_data: {
          currency: price.currency,
          unit_amount: price.unit_amount,
          product_data: {
            name: product.name ?? `Plano ${params.planCode}`
          }
        },
        quantity: 1
      }
    ],
    success_url: `${appUrl}/billing?success=1&method=pix`,
    cancel_url: `${appUrl}/billing?canceled=1&method=pix`,
    metadata: {
      companyId: params.companyId,
      planCode: params.planCode,
      priceId: params.priceId,
      paymentMethod: "pix",
      paymentMode: "one_time_monthly"
    }
  });
}

export const stripeProvider: PaymentProvider = {
  code: "STRIPE",
  async createCheckout({ ctx, planCode, paymentMethod }: CreateCheckoutParams) {
    const price = getStripePriceId(planCode);
    const selectedPaymentMethod = requirePaymentMethod(paymentMethod, getAllowedStripePaymentMethods());
    let customerId = ctx.company.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        name: ctx.company.name,
        metadata: { companyId: ctx.companyId }
      });
      customerId = customer.id;
      await prisma.company.update({ where: { id: ctx.companyId }, data: { stripeCustomerId: customerId } });
    }

    if (selectedPaymentMethod === "pix") {
      const session = await createPixPaymentSession({
        customerId,
        priceId: price,
        planCode,
        companyId: ctx.companyId
      });
      return { provider: "STRIPE", url: session.url ?? "", checkoutId: session.id };
    }

    const appUrl = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      payment_method_types: [selectedPaymentMethod],
      billing_address_collection: "required",
      customer_update: { name: "auto", address: "auto" },
      tax_id_collection: { enabled: true },
      line_items: [{ price, quantity: 1 }],
      success_url: `${appUrl}/billing?success=1`,
      cancel_url: `${appUrl}/billing?canceled=1`,
      metadata: { companyId: ctx.companyId, planCode, paymentMethod: selectedPaymentMethod }
    });

    return { provider: "STRIPE", url: session.url ?? "", checkoutId: session.id };
  },

  async createPortal(ctx): Promise<PortalResult> {
    if (!ctx.company.stripeCustomerId) throw new Error("Empresa sem customer na Stripe.");
    const session = await stripe.billingPortal.sessions.create({
      customer: ctx.company.stripeCustomerId,
      return_url: `${getAppUrl()}/billing`
    });
    return { provider: "STRIPE", url: session.url };
  }
};
