import { ResourceManager } from "@/components/forms/resource-manager";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";

export default async function UsagePage() {
  const ctx = await getTenantContext();
  const [vehicles, drivers, usages] = await Promise.all([
    prisma.vehicle.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { plate: "asc" } }),
    prisma.driver.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { fullName: "asc" } }),
    prisma.vehicleUsage.findMany({ where: { companyId: ctx.companyId }, include: { vehicle: true, driver: true }, orderBy: { date: "desc" }, take: 100 })
  ]);
  const records = usages.map(({ vehicle, driver, departureTime: _departureTime, returnTime: _returnTime, ...u }) => ({
    ...u,
    date: u.date.toISOString().slice(0, 10),
    vehiclePlate: vehicle.plate,
    driverName: driver.fullName,
    distanceDisplay: String(u.distanceKm),
    createdAt: undefined,
    updatedAt: undefined
  }));
  return <div className="space-y-6">
    <h1 className="text-2xl font-semibold">Utilização</h1>
    <ResourceManager endpoint="/api/usage" records={records} fields={[
      { name: "vehicleId", label: "Veículo", required: true, options: vehicles.map((v) => ({ label: v.plate, value: v.id })) },
      { name: "driverId", label: "Motorista", required: true, options: drivers.map((d) => ({ label: d.fullName, value: d.id })) },
      { name: "date", label: "Data", type: "date", required: true }, { name: "initialKm", label: "KM inicial", type: "number", required: true },
      { name: "finalKm", label: "KM final", type: "number", required: true }, { name: "destination", label: "Destino", required: true },
      { name: "notes", label: "Observações" }
    ]} canEdit={ctx.role === "OWNER" || ctx.role === "ADMIN" || ctx.role === "OPERATOR"} canDelete={ctx.role === "OWNER" || ctx.role === "ADMIN"} columns={[
      { label: "Data", key: "date" }, { label: "Placa", key: "vehiclePlate" },
      { label: "Motorista", key: "driverName" }, { label: "Destino", key: "destination" },
      { label: "KM", key: "distanceDisplay" }, { label: "Origem", key: "origin" }
    ]} emptyMessage="Nenhum registro de utilização." />
  </div>;
}
