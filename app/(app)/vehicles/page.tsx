import { ResourceManager } from "@/components/forms/resource-manager";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";

export default async function VehiclesPage() {
  const ctx = await getTenantContext();
  const vehicles = await prisma.vehicle.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { plate: "asc" } });
  const records = vehicles.map((v) => ({ ...v, displayModel: `${v.brand} ${v.model}`, createdAt: undefined, updatedAt: undefined, deletedAt: undefined }));
  return <div className="space-y-6">
    <h1 className="text-2xl font-semibold">Veículos</h1>
    <ResourceManager endpoint="/api/vehicles" records={records} fields={[
      { name: "plate", label: "Placa", required: true }, { name: "brand", label: "Marca", required: true },
      { name: "model", label: "Modelo", required: true }, { name: "year", label: "Ano", type: "number", required: true },
      { name: "color", label: "Cor" }, { name: "status", label: "Status", options: ["ATIVO", "EM_MANUTENCAO", "INATIVO"].map((value) => ({ label: value, value })) }
    ]} canEdit={ctx.role === "OWNER" || ctx.role === "ADMIN"} canDelete={ctx.role === "OWNER" || ctx.role === "ADMIN"} columns={[
      { label: "Placa", key: "plate" }, { label: "Marca/modelo", key: "displayModel" },
      { label: "Ano", key: "year" }, { label: "Status", key: "status" }
    ]} emptyMessage="Nenhum veículo cadastrado." />
  </div>;
}
