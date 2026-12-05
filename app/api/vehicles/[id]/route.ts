import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { vehicleSchema } from "@/lib/validations";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    const input = vehicleSchema.parse(await request.json());
    const vehicle = await prisma.vehicle.update({ where: { id, companyId: ctx.companyId }, data: input });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "vehicle.update", entity: "Vehicle", entityId: id });
    return NextResponse.json(vehicle);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao atualizar veiculo.", { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    await prisma.vehicle.update({ where: { id, companyId: ctx.companyId }, data: { deletedAt: new Date() } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "vehicle.delete", entity: "Vehicle", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response("Erro ao remover veiculo.", { status: 400 });
  }
}
