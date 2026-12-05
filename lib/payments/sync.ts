import type { PlanCode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { NormalizedSubscriptionUpdate } from "@/lib/payments/types";

export async function syncNormalizedSubscription(update: NormalizedSubscriptionUpdate) {
  const company = update.companyId
    ? await prisma.company.findUnique({ where: { id: update.companyId } })
    : update.customerId
      ? update.provider === "STRIPE"
        ? await prisma.company.findUnique({ where: { stripeCustomerId: update.customerId } })
        : await prisma.company.findUnique({ where: { abacatepayCustomerId: update.customerId } })
      : null;

  if (!company) return;

  const plan = update.planCode ? await prisma.plan.findUnique({ where: { code: update.planCode } }) : null;

  if (update.customerId) {
    await prisma.company.update({
      where: { id: company.id },
      data:
        update.provider === "STRIPE"
          ? { stripeCustomerId: update.customerId }
          : { abacatepayCustomerId: update.customerId }
    });
  }

  await prisma.subscription.upsert({
    where: { companyId: company.id },
    create: {
      companyId: company.id,
      planId: plan?.id,
      status: update.status,
      provider: update.provider,
      providerCustomerId: update.customerId,
      providerSubscriptionId: update.subscriptionId,
      providerCheckoutId: update.checkoutId,
      providerProductId: update.productId,
      providerStatus: update.providerStatus,
      stripeSubscriptionId: update.provider === "STRIPE" ? update.subscriptionId : undefined,
      stripePriceId: update.provider === "STRIPE" ? update.productId : undefined,
      abacatepaySubscriptionId: update.provider === "ABACATEPAY" ? update.subscriptionId : undefined,
      abacatepayCheckoutId: update.provider === "ABACATEPAY" ? update.checkoutId : undefined,
      abacatepayProductId: update.provider === "ABACATEPAY" ? update.productId : undefined,
      currentPeriodEnd: update.currentPeriodEnd,
      cancelAtPeriodEnd: update.cancelAtPeriodEnd ?? false,
      lastPaymentAt: update.lastPaymentAt,
      lastWebhookAt: new Date()
    },
    update: {
      planId: plan?.id,
      status: update.status,
      provider: update.provider,
      providerCustomerId: update.customerId,
      providerSubscriptionId: update.subscriptionId,
      providerCheckoutId: update.checkoutId,
      providerProductId: update.productId,
      providerStatus: update.providerStatus,
      stripeSubscriptionId: update.provider === "STRIPE" ? update.subscriptionId : undefined,
      stripePriceId: update.provider === "STRIPE" ? update.productId : undefined,
      abacatepaySubscriptionId: update.provider === "ABACATEPAY" ? update.subscriptionId : undefined,
      abacatepayCheckoutId: update.provider === "ABACATEPAY" ? update.checkoutId : undefined,
      abacatepayProductId: update.provider === "ABACATEPAY" ? update.productId : undefined,
      currentPeriodEnd: update.currentPeriodEnd,
      cancelAtPeriodEnd: update.cancelAtPeriodEnd ?? false,
      lastPaymentAt: update.lastPaymentAt,
      lastWebhookAt: new Date()
    }
  });
}

export async function planFromProviderProduct(provider: "STRIPE" | "ABACATEPAY", productId?: string | null): Promise<PlanCode | null> {
  if (!productId) return null;
  const plan = await prisma.plan.findFirst({
    where:
      provider === "STRIPE"
        ? { stripePriceId: productId }
        : { abacatepayProductId: productId }
  });
  return plan?.code ?? null;
}
