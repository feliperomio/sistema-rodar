import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { maintenanceSchema } from "@/lib/validations";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    const input = maintenanceSchema.parse(await request.json());
    const vehicle = await prisma.vehicle.findFirst({ where: { id: input.vehicleId, companyId: ctx.companyId, deletedAt: null } });
    if (!vehicle) return NextResponse.json({ error: "Veículo inválido para esta empresa." }, { status: 400 });
    const updated = await prisma.maintenance.update({
      where: { id, companyId: ctx.companyId },
      data: { vehicleId: input.vehicleId, date: input.date, type: input.type, workshop: input.workshop, description: input.description, amount: input.amount, vehicleKm: input.vehicleKm, nextReviewAt: input.nextReviewAt }
    });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "maintenance.update", entity: "Maintenance", entityId: id });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erro ao atualizar manutenção." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    await prisma.maintenance.delete({ where: { id, companyId: ctx.companyId } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "maintenance.delete", entity: "Maintenance", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: "Erro ao excluir manutenção." }, { status: 400 });
  }
}
