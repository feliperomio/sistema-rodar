import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { maintenanceSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  return NextResponse.json(
    await prisma.maintenance.findMany({
      where: { companyId: ctx.companyId },
      include: { vehicle: true },
      orderBy: { date: "desc" },
      take: 200
    })
  );
}

export async function POST(request: Request) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    const input = maintenanceSchema.parse(await request.json());
    const vehicle = await prisma.vehicle.findFirst({ where: { id: input.vehicleId, companyId: ctx.companyId, deletedAt: null } });
    if (!vehicle) throw new Error("Veiculo invalido para esta empresa.");
    const maintenance = await prisma.$transaction(async (tx) => {
      const created = await tx.maintenance.create({
        data: {
          companyId: ctx.companyId,
          vehicleId: input.vehicleId,
          date: input.date,
          type: input.type,
          workshop: input.workshop,
          description: input.description,
          amount: input.amount,
          vehicleKm: input.vehicleKm,
          nextReviewAt: input.nextReviewAt
        }
      });
      if (input.setVehicleMaintenance) {
        await tx.vehicle.update({ where: { id: input.vehicleId }, data: { status: "EM_MANUTENCAO" } });
      }
      return created;
    });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "maintenance.create", entity: "Maintenance", entityId: maintenance.id });
    return NextResponse.json(maintenance);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao criar manutencao.", { status: 400 });
  }
}
