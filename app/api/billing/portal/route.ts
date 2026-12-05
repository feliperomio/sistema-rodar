import { NextResponse } from "next/server";
import { createPortalWithConfiguredProvider } from "@/lib/payments";
import { requireApiTenant, requireRole } from "@/lib/tenant";

export async function POST() {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    const portal = await createPortalWithConfiguredProvider(ctx);
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao abrir portal de pagamento.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
