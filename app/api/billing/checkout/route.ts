import { PlanCode } from "@prisma/client";
import { NextResponse } from "next/server";
import { createCheckoutWithConfiguredProvider } from "@/lib/payments";
import type { CheckoutPaymentMethod } from "@/lib/payments/types";
import { assertRateLimit } from "@/lib/rate-limit";
import { requireApiTenant, requireRole } from "@/lib/tenant";

const validPlanCodes = new Set<string>(Object.values(PlanCode));
const validPaymentMethods = new Set<string>(["card"]);

export async function POST(request: Request) {
  try {
    const limited = assertRateLimit(request, "billing-checkout", 10, 60_000);
    if (limited) return limited;

    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);

    const body = (await request.json()) as { planCode?: string; paymentMethod?: string };
    if (!body.planCode || !validPlanCodes.has(body.planCode)) {
      return NextResponse.json({ error: "Plano invalido." }, { status: 400 });
    }

    const paymentMethod = body.paymentMethod?.trim().toLowerCase();
    if (paymentMethod && !validPaymentMethods.has(paymentMethod)) {
      return NextResponse.json({ error: "Forma de pagamento invalida." }, { status: 400 });
    }

    const checkout = await createCheckoutWithConfiguredProvider({
      ctx,
      planCode: body.planCode as PlanCode,
      paymentMethod: paymentMethod as CheckoutPaymentMethod | undefined
    });

    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao criar checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
