import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { assertVehicleLimit } from "@/lib/subscription";
import { requireApiTenant, requireRole, requireWritableSubscription } from "@/lib/tenant";
import { vehicleSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  const vehicles = await prisma.vehicle.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { plate: "asc" } });
  return NextResponse.json(vehicles);
}

export async function POST(request: Request) {
  try {
    const ctx = await requireApiTenant();
    requireRole(ctx.role, ["OWNER", "ADMIN"]);
    requireWritableSubscription(ctx.subscription?.status);
    await assertVehicleLimit(ctx.companyId);
    const input = vehicleSchema.parse(await request.json());
    const vehicle = await prisma.vehicle.create({ data: { ...input, companyId: ctx.companyId } });
    await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "vehicle.create", entity: "Vehicle", entityId: vehicle.id });
    return NextResponse.json(vehicle);
  } catch (error) {
    if (error instanceof Response) return error;
    return new Response(error instanceof Error ? error.message : "Erro ao criar veiculo.", { status: 400 });
  }
}
