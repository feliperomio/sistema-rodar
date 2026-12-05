import { NextResponse } from "next/server";
import { differenceInMinutes } from "date-fns";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { usageSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  return NextResponse.json(
    await prisma.vehicleUsage.findMany({
      where: { companyId: ctx.companyId },
      include: { vehicle: true, driver: true },
      orderBy: { date: "desc" },
      take: 200
    })
  );
}

export async function POST(request: Request) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN", "OPERATOR"]);
    requireWritableSubscription(ctx.subscription?.status);
    const input = usageSchema.parse(await request.json());
    const [vehicle, driver] = await Promise.all([
      prisma.vehicle.findFirst({ where: { id: input.vehicleId, companyId: ctx.companyId, deletedAt: null } }),
      prisma.driver.findFirst({ where: { id: input.driverId, companyId: ctx.companyId, deletedAt: null } })
    ]);
    if (!vehicle || !driver) throw new Error("Veiculo ou motorista invalido para esta empresa.");
    const usage = await prisma.vehicleUsage.create({
      data: {
        ...input,
        companyId: ctx.companyId,
        distanceKm: input.finalKm - input.initialKm,
        totalMinutes: input.departureTime && input.returnTime ? differenceInMinutes(input.returnTime, input.departureTime) : null,
        origin: "MANUAL"
      }
    });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "usage.create", entity: "VehicleUsage", entityId: usage.id });
    return NextResponse.json(usage);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao registrar uso.", { status: 400 });
  }
}
