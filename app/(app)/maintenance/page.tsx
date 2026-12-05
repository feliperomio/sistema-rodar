import { ResourceManager } from "@/components/forms/resource-manager";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { formatCurrency } from "@/lib/utils";

export default async function MaintenancePage() {
  const ctx = await getTenantContext();
  const [vehicles, maintenances] = await Promise.all([
    prisma.vehicle.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { plate: "asc" } }),
    prisma.maintenance.findMany({ where: { companyId: ctx.companyId }, include: { vehicle: true }, orderBy: { date: "desc" }, take: 100 })
  ]);
  const records = maintenances.map(({ vehicle, ...m }) => ({
    ...m,
    date: m.date.toISOString().slice(0, 10),
    nextReviewAt: m.nextReviewAt?.toISOString().slice(0, 10) ?? "",
    nextReviewDisplay: m.nextReviewAt?.toISOString().slice(0, 10) ?? "-",
    amount: Number(m.amount),
    vehiclePlate: vehicle.plate,
    amountDisplay: formatCurrency(Number(m.amount)),
    createdAt: undefined,
    updatedAt: undefined
  }));
  return <div className="space-y-6">
    <h1 className="text-2xl font-semibold">Manutenção</h1>
    <ResourceManager endpoint="/api/maintenance" records={records} fields={[
      { name: "vehicleId", label: "Veículo", required: true, options: vehicles.map((v) => ({ label: v.plate, value: v.id })) },
      { name: "date", label: "Data", type: "date", required: true },
      { name: "type", label: "Tipo", required: true, options: ["PREVENTIVA", "CORRETIVA", "TROCA_DE_OLEO", "PNEUS", "FREIOS", "MOTOR", "ELETRICA", "OUTROS"].map((value) => ({ label: value, value })) },
      { name: "workshop", label: "Oficina" }, { name: "description", label: "Descrição", required: true },
      { name: "amount", label: "Valor", type: "number", required: true }, { name: "vehicleKm", label: "KM", type: "number", required: true },
      { name: "nextReviewAt", label: "Próxima revisão", type: "date" }
    ]} canEdit={ctx.role === "OWNER" || ctx.role === "ADMIN"} canDelete={ctx.role === "OWNER" || ctx.role === "ADMIN"} columns={[
      { label: "Data", key: "date" }, { label: "Placa", key: "vehiclePlate" },
      { label: "Tipo", key: "type" }, { label: "Valor", key: "amountDisplay" },
      { label: "Próxima revisão", key: "nextReviewDisplay" }
    ]} emptyMessage="Nenhuma manutenção registrada." />
  </div>;
}
