import type { PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type RecordPaymentInput = {
  companyId: string;
  provider: PaymentProvider;
  providerPaymentId?: string | null;
  providerEventId?: string | null;
  status: PaymentStatus;
  amountCents?: number | null;
  currency?: string | null;
  description?: string | null;
  receiptUrl?: string | null;
  paidAt?: Date | null;
};

export async function recordPayment(input: RecordPaymentInput) {
  const subscription = await prisma.subscription.findUnique({ where: { companyId: input.companyId } });
  const data = {
    companyId: input.companyId,
    subscriptionId: subscription?.id,
    provider: input.provider,
    providerPaymentId: input.providerPaymentId ?? input.providerEventId ?? undefined,
    providerEventId: input.providerEventId ?? undefined,
    status: input.status,
    amountCents: input.amountCents ?? undefined,
    currency: input.currency?.toUpperCase() ?? undefined,
    description: input.description ?? undefined,
    receiptUrl: input.receiptUrl ?? undefined,
    paidAt: input.paidAt ?? undefined
  };

  if (!data.providerPaymentId) {
    return prisma.payment.create({ data });
  }

  return prisma.payment.upsert({
    where: {
      provider_providerPaymentId: {
        provider: input.provider,
        providerPaymentId: data.providerPaymentId
      }
    },
    create: data,
    update: {
      subscriptionId: data.subscriptionId,
      providerEventId: data.providerEventId,
      status: data.status,
      amountCents: data.amountCents,
      currency: data.currency,
      description: data.description,
      receiptUrl: data.receiptUrl,
      paidAt: data.paidAt
    }
  });
}
