import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { driverSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  return NextResponse.json(await prisma.driver.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { fullName: "asc" } }));
}

export async function POST(request: Request) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const input = driverSchema.parse(await request.json());
    const driver = await prisma.driver.create({ data: { ...input, companyId: ctx.companyId } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "driver.create", entity: "Driver", entityId: driver.id });
    return NextResponse.json(driver);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao criar motorista.", { status: 400 });
  }
}
