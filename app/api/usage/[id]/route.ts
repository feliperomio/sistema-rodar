import { NextResponse } from "next/server";
import { differenceInMinutes } from "date-fns";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { usageSchema } from "@/lib/validations";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN", "OPERATOR"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    const input = usageSchema.parse(await request.json());
    const [vehicle, driver] = await Promise.all([
      prisma.vehicle.findFirst({ where: { id: input.vehicleId, companyId: ctx.companyId, deletedAt: null } }),
      prisma.driver.findFirst({ where: { id: input.driverId, companyId: ctx.companyId, deletedAt: null } })
    ]);
    if (!vehicle || !driver) return NextResponse.json({ error: "Veículo ou motorista inválido para esta empresa." }, { status: 400 });
    const usage = await prisma.vehicleUsage.update({
      where: { id, companyId: ctx.companyId },
      data: { ...input, distanceKm: input.finalKm - input.initialKm, totalMinutes: input.departureTime && input.returnTime ? differenceInMinutes(input.returnTime, input.departureTime) : null }
    });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "usage.update", entity: "VehicleUsage", entityId: id });
    return NextResponse.json(usage);
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erro ao atualizar utilização." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const { id } = await params;
    await prisma.vehicleUsage.delete({ where: { id, companyId: ctx.companyId } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "usage.delete", entity: "VehicleUsage", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: "Erro ao excluir utilização." }, { status: 400 });
  }
}
