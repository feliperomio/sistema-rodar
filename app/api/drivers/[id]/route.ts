import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { anonymizeDriver } from "@/lib/lgpd";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { driverSchema } from "@/lib/validations";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    const input = driverSchema.parse(await request.json());
    const driver = await prisma.driver.update({ where: { id, companyId: ctx.companyId }, data: input });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "driver.update", entity: "Driver", entityId: id });
    return NextResponse.json(driver);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao atualizar motorista.", { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    await prisma.driver.update({ where: { id, companyId: ctx.companyId }, data: { deletedAt: new Date() } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "driver.delete", entity: "Driver", entityId: id });
    return NextResponse.json({ ok: true });
  } catch {
    return new Response("Erro ao remover motorista.", { status: 400 });
  }
}

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireApiTenant();
  requireRole(ctx.role, ["OWNER", "ADMIN"]);
  const { id } = await params;
  await anonymizeDriver(ctx.companyId, id);
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "driver.anonymize", entity: "Driver", entityId: id });
  return NextResponse.json({ ok: true });
}
