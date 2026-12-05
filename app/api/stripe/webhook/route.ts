import { headers } from "next/headers";
import { addDays } from "date-fns";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { recordPayment } from "@/lib/payments/history";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { planFromPriceId } from "@/lib/subscription";
import { syncNormalizedSubscription } from "@/lib/payments/sync";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("stripe-signature");
  if (!signature) return new Response("Sem assinatura.", { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET ?? "");
  } catch {
    return new Response("Webhook invalido.", { status: 400 });
  }
  const exists = await prisma.stripeEvent.findUnique({ where: { eventId: event.id } });
  if (exists) return NextResponse.json({ received: true });
  await prisma.stripeEvent.create({ data: { eventId: event.id, type: event.type, payload: event as never } });
  await prisma.paymentEvent.upsert({
    where: { provider_eventId: { provider: "STRIPE", eventId: event.id } },
    create: { provider: "STRIPE", eventId: event.id, type: event.type, payload: event as never },
    update: {}
  });

  if (event.type.startsWith("customer.subscription.")) {
    await syncSubscription(event.data.object as Stripe.Subscription);
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(String(session.subscription));
      await syncSubscription(subscription, session.metadata?.companyId);
    } else if (session.mode === "payment") {
      await syncOneTimePlanPayment(session);
    }
  }
  if (event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(String(session.subscription));
      await syncSubscription(subscription, session.metadata?.companyId);
    } else {
      await syncOneTimePlanPayment(session);
    }
  }
  if (["invoice.paid", "invoice.payment_failed", "invoice.payment_action_required"].includes(event.type)) {
    const invoice = event.data.object as Stripe.Invoice;
    await recordStripeInvoice(invoice);
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(String(invoice.subscription));
      await syncSubscription(subscription);
    }
  }
  return NextResponse.json({ received: true });
}

async function syncOneTimePlanPayment(session: Stripe.Checkout.Session) {
  const companyId = session.metadata?.companyId;
  const planCode = session.metadata?.planCode;
  const priceId = session.metadata?.priceId;
  if (!companyId || !planCode || session.metadata?.paymentMode !== "one_time_monthly") return;
  if (session.payment_status !== "paid") return;
  const plan = await prisma.plan.findUnique({ where: { code: planCode as never } });
  await prisma.subscription.upsert({
    where: { companyId },
    create: {
      companyId,
      planId: plan?.id,
      status: "ACTIVE",
      provider: "STRIPE",
      providerCustomerId: typeof session.customer === "string" ? session.customer : undefined,
      providerCheckoutId: session.id,
      providerProductId: priceId,
      providerStatus: session.payment_status,
      stripePriceId: priceId,
      currentPeriodEnd: addDays(new Date(), 30)
    },
    update: {
      planId: plan?.id,
      status: "ACTIVE",
      provider: "STRIPE",
      providerCustomerId: typeof session.customer === "string" ? session.customer : undefined,
      providerCheckoutId: session.id,
      providerProductId: priceId,
      providerStatus: session.payment_status,
      stripePriceId: priceId,
      currentPeriodEnd: addDays(new Date(), 30)
    }
  });
  await recordPayment({
    companyId,
    provider: "STRIPE",
    providerPaymentId: session.payment_intent ? String(session.payment_intent) : session.id,
    providerEventId: session.id,
    status: "PAID",
    amountCents: session.amount_total,
    currency: session.currency,
    description: `Plano ${planCode}`,
    paidAt: new Date()
  });
}

async function syncSubscription(subscription: Stripe.Subscription, fallbackCompanyId?: string) {
  const customerId = String(subscription.customer);
  const company = fallbackCompanyId
    ? await prisma.company.findUnique({ where: { id: fallbackCompanyId } })
    : await prisma.company.findUnique({ where: { stripeCustomerId: customerId } });
  if (!company) return;
  const item = subscription.items.data[0];
  const priceId = item?.price.id;
  const planCode = planFromPriceId(priceId);
  await syncNormalizedSubscription({
    provider: "STRIPE",
    companyId: company.id,
    customerId,
    subscriptionId: subscription.id,
    productId: priceId,
    planCode,
    status: subscription.status.toUpperCase() as never,
    providerStatus: subscription.status,
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end
  });
}

async function recordStripeInvoice(invoice: Stripe.Invoice) {
  const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
  if (!customerId) return;
  const company = await prisma.company.findUnique({ where: { stripeCustomerId: customerId } });
  if (!company) return;
  const status = invoice.status === "paid" ? "PAID" : invoice.status === "void" ? "CANCELED" : invoice.status === "uncollectible" ? "FAILED" : "PENDING";
  await recordPayment({
    companyId: company.id,
    provider: "STRIPE",
    providerPaymentId: invoice.id,
    providerEventId: invoice.id,
    status,
    amountCents: invoice.amount_paid || invoice.amount_due || invoice.total,
    currency: invoice.currency,
    description: invoice.description ?? "Fatura Stripe",
    receiptUrl: invoice.hosted_invoice_url,
    paidAt: invoice.status === "paid" ? new Date((invoice.status_transitions.paid_at ?? Math.floor(Date.now() / 1000)) * 1000) : null
  });
}
