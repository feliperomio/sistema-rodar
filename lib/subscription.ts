import { PlanCode, Role, SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const writableSubscriptionStatuses: SubscriptionStatus[] = ["ACTIVE", "TRIALING"];
export const inactiveSubscriptionStatuses: SubscriptionStatus[] = [
  "PAST_DUE",
  "UNPAID",
  "CANCELED",
  "INCOMPLETE",
  "INCOMPLETE_EXPIRED",
  "PAUSED",
  "NONE"
];

export function canWriteWithSubscription(status?: SubscriptionStatus | null) {
  return Boolean(status && writableSubscriptionStatuses.includes(status));
}

export function canReadWithSubscription(status?: SubscriptionStatus | null) {
  if (canWriteWithSubscription(status)) return true;
  return process.env.ALLOW_PAST_DUE_READONLY === "true" && status === "PAST_DUE";
}

export function assertRole(role: Role, allowed: Role[]) {
  if (!allowed.includes(role)) {
    throw new Error("Permissao insuficiente.");
  }
}

export async function assertVehicleLimit(companyId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { companyId },
    include: { plan: true }
  });
  const limit = subscription?.plan?.vehicleLimit ?? 0;
  const count = await prisma.vehicle.count({ where: { companyId, deletedAt: null } });
  if (limit > 0 && count >= limit) {
    throw new Error(`Limite de ${limit} veiculos do plano atingido.`);
  }
}

export function planFromPriceId(priceId?: string | null): PlanCode | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER) return "STARTER";
  if (priceId === process.env.STRIPE_PRICE_PRO) return "PRO";
  if (priceId === process.env.STRIPE_PRICE_BUSINESS) return "BUSINESS";
  return null;
}
