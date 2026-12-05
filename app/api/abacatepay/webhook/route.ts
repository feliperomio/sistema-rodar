import crypto from "node:crypto";
import { addDays, addMonths, addWeeks, addYears } from "date-fns";
import { NextResponse } from "next/server";
import type { PlanCode, SubscriptionStatus } from "@prisma/client";
import { getAbacatePayProductId } from "@/lib/payments/config";
import { recordPayment } from "@/lib/payments/history";
import { planFromProviderProduct, syncNormalizedSubscription } from "@/lib/payments/sync";
import { prisma } from "@/lib/prisma";

type AbacatePayWebhookPayload = {
  id?: string;
  event?: string;
  data?: {
    subscription?: {
      id?: string;
      status?: string;
      frequency?: string;
      updatedAt?: string;
      createdAt?: string;
      canceledAt?: string | null;
    };
    customer?: {
      id?: string;
    } | null;
    payment?: {
      id?: string;
      status?: string;
      amount?: number;
      value?: number;
      currency?: string;
      createdAt?: string;
      updatedAt?: string;
    };
    checkout?: {
      id?: string;
      externalId?: string | null;
      customerId?: string;
      items?: Array<{ id?: string; quantity?: number }>;
      metadata?: Record<string, unknown>;
    };
  };
};

function getWebhookSecret() {
  const secret = process.env.ABACATEPAY_WEBHOOK_SECRET?.trim();
  if (!secret) throw new Error("ABACATEPAY_WEBHOOK_SECRET precisa estar configurado.");
  return secret;
}

function verifySignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = crypto
    .createHmac("sha256", getWebhookSecret())
    .update(Buffer.from(rawBody, "utf8"))
    .digest("base64");
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(signature);
  return expectedBuffer.length === receivedBuffer.length && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

function parsePlanFromExternalId(externalId?: string | null): PlanCode | null {
  const match = externalId?.match(/^company_.+_(STARTER|PRO|BUSINESS)_\d+$/);
  return (match?.[1] as PlanCode | undefined) ?? null;
}

function planFromConfiguredProduct(productId?: string | null): PlanCode | null {
  if (!productId) return null;
  const codes: PlanCode[] = ["STARTER", "PRO", "BUSINESS"];
  return codes.find((code) => {
    try {
      return getAbacatePayProductId(code) === productId;
    } catch {
      return false;
    }
  }) ?? null;
}

function parseCompanyId(payload: AbacatePayWebhookPayload) {
  const metadataCompanyId = payload.data?.checkout?.metadata?.companyId;
  if (typeof metadataCompanyId === "string") return metadataCompanyId;
  const externalId = payload.data?.checkout?.externalId;
  const match = externalId?.match(/^company_(.+)_(STARTER|PRO|BUSINESS)_\d+$/);
  return match?.[1];
}

function mapStatus(event: string, providerStatus?: string): SubscriptionStatus {
  const normalizedStatus = providerStatus?.toUpperCase();
  if (event === "subscription.cancelled" || event === "subscription.canceled") return "CANCELED";
  if (event === "subscription.trial_started") return "TRIALING";
  if (event === "subscription.completed" || event === "subscription.renewed" || event === "subscription.paid") return "ACTIVE";
  if (event === "subscription.payment_failed") return "PAST_DUE";
  if (normalizedStatus === "CANCELLED" || normalizedStatus === "CANCELED") return "CANCELED";
  if (normalizedStatus === "ACTIVE" || normalizedStatus === "PAID") return "ACTIVE";
  if (normalizedStatus === "PENDING" || normalizedStatus === "WAITING_PAYMENT") return "INCOMPLETE";
  if (normalizedStatus === "EXPIRED") return "INCOMPLETE_EXPIRED";
  if (normalizedStatus === "REFUNDED") return "CANCELED";
  if (normalizedStatus === "FAILED" || normalizedStatus === "OVERDUE") return "PAST_DUE";
  return "INCOMPLETE";
}

function nextPeriodEnd(baseDate: Date, frequency?: string) {
  if (frequency === "WEEKLY") return addWeeks(baseDate, 1);
  if (frequency === "SEMIANNUALLY") return addMonths(baseDate, 6);
  if (frequency === "ANNUALLY") return addYears(baseDate, 1);
  return addMonths(baseDate, 1);
}

function mapPaymentStatus(event: string, providerStatus?: string) {
  const normalizedStatus = providerStatus?.toUpperCase();
  if (event === "subscription.cancelled" || event === "subscription.canceled") return "CANCELED";
  if (event === "subscription.payment_failed") return "FAILED";
  if (event === "subscription.completed" || event === "subscription.renewed" || event === "subscription.paid") return "PAID";
  if (normalizedStatus === "PAID" || normalizedStatus === "ACTIVE") return "PAID";
  if (normalizedStatus === "FAILED" || normalizedStatus === "OVERDUE") return "FAILED";
  if (normalizedStatus === "CANCELED" || normalizedStatus === "CANCELLED") return "CANCELED";
  if (normalizedStatus === "REFUNDED") return "REFUNDED";
  return "PENDING";
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature") ?? request.headers.get("x-abacatepay-signature");

  if (!verifySignature(rawBody, signature)) {
    return new Response("Webhook invalido.", { status: 400 });
  }

  let payload: AbacatePayWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as AbacatePayWebhookPayload;
  } catch {
    return new Response("JSON invalido.", { status: 400 });
  }
  const eventId = payload.id;
  const eventType = payload.event;
  if (!eventId || !eventType) return new Response("Payload invalido.", { status: 400 });

  const existing = await prisma.paymentEvent.findUnique({
    where: { provider_eventId: { provider: "ABACATEPAY", eventId } }
  });
  if (existing) return NextResponse.json({ received: true });

  const paymentEvent = await prisma.paymentEvent.create({
    data: {
      provider: "ABACATEPAY",
      eventId,
      type: eventType,
      payload: payload as never
    }
  });

  if (eventType.startsWith("subscription.")) {
    const subscription = payload.data?.subscription;
    const checkout = payload.data?.checkout;
    const payment = payload.data?.payment;
    const companyId = parseCompanyId(payload);
    const productId = checkout?.items?.[0]?.id;
    const planCode =
      (typeof checkout?.metadata?.planCode === "string" ? (checkout.metadata.planCode as PlanCode) : null) ??
      parsePlanFromExternalId(checkout?.externalId) ??
      planFromConfiguredProduct(productId) ??
      await planFromProviderProduct("ABACATEPAY", productId);
    const updatedAt = subscription?.updatedAt ?? payload.data?.payment?.updatedAt ?? payload.data?.payment?.createdAt;
    const baseDate = updatedAt ? new Date(updatedAt) : new Date();

    await syncNormalizedSubscription({
      provider: "ABACATEPAY",
      companyId,
      customerId: payload.data?.customer?.id ?? checkout?.customerId,
      subscriptionId: subscription?.id,
      checkoutId: checkout?.id,
      productId,
      planCode,
      status: mapStatus(eventType, subscription?.status),
      providerStatus: subscription?.status,
      currentPeriodEnd: eventType === "subscription.cancelled" ? null : nextPeriodEnd(baseDate, subscription?.frequency),
      cancelAtPeriodEnd: eventType === "subscription.cancelled",
      lastPaymentAt: eventType === "subscription.completed" || eventType === "subscription.renewed" ? baseDate : null
    });

    if (companyId) {
      await recordPayment({
        companyId,
        provider: "ABACATEPAY",
        providerPaymentId: payment?.id ?? subscription?.id ?? eventId,
        providerEventId: eventId,
        status: mapPaymentStatus(eventType, payment?.status ?? subscription?.status),
        amountCents: payment?.amount ?? payment?.value,
        currency: payment?.currency ?? "BRL",
        description: `AbacatePay ${eventType}`,
        paidAt: eventType === "subscription.completed" || eventType === "subscription.renewed" ? baseDate : null
      });
    }
  }

  await prisma.paymentEvent.update({
    where: { id: paymentEvent.id },
    data: { processedAt: new Date() }
  });

  return NextResponse.json({ received: true });
}
