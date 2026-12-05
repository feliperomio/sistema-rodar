import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { requireApiTenant, requireRole } from "@/lib/tenant";

export async function POST() {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    if (!ctx.company.stripeCustomerId) return NextResponse.json({ error: "Empresa sem customer na Stripe." }, { status: 400 });
    const session = await stripe.billingPortal.sessions.create({
      customer: ctx.company.stripeCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao abrir portal Stripe.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
