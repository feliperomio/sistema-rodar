import { NextResponse } from "next/server";
import { auditLog } from "@/lib/audit";
import { exportCompanyData } from "@/lib/lgpd";
import { prisma } from "@/lib/prisma";
import { requireApiTenant } from "@/lib/tenant";
import { privacyRequestSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  const data = await exportCompanyData(ctx.companyId);
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "privacy.export", entity: "Company", entityId: ctx.companyId });

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sistema-rodar-dados-${ctx.companyId}.json"`
    }
  });
}

export async function POST(request: Request) {
  const ctx = await requireApiTenant();
  const input = privacyRequestSchema.parse(await request.json());
  const item = await prisma.dataPrivacyRequest.create({ data: { ...input, companyId: ctx.companyId, requesterId: ctx.userId } });
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "privacy.request", entity: "DataPrivacyRequest", entityId: item.id });
  return NextResponse.json(item);
}
