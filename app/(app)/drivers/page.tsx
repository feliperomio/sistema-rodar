import { addDays } from "date-fns";
import { ResourceManager } from "@/components/forms/resource-manager";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";

export default async function DriversPage() {
  const ctx = await getTenantContext();
  const drivers = await prisma.driver.findMany({ where: { companyId: ctx.companyId, deletedAt: null }, orderBy: { fullName: "asc" } });
  const soon = addDays(new Date(), 30);
  const records = drivers.map((d) => {
    const expiresAt = d.cnhExpiresAt?.toISOString().slice(0, 10) ?? "";
    return {
      ...d,
      cnhExpiresAt: expiresAt,
      phoneDisplay: d.phone || "-",
      cnhExpirationDisplay: expiresAt ? `${expiresAt}${d.cnhExpiresAt && d.cnhExpiresAt <= soon ? " (vencida ou próxima)" : ""}` : "-",
      createdAt: undefined,
      updatedAt: undefined,
      deletedAt: undefined,
      anonymizedAt: undefined
    };
  });
  return <div className="space-y-6">
    <h1 className="text-2xl font-semibold">Motoristas</h1>
    <ResourceManager endpoint="/api/drivers" records={records} fields={[
      { name: "fullName", label: "Nome completo", required: true }, { name: "phone", label: "Telefone" },
      { name: "roleTitle", label: "Cargo" }, { name: "cnh", label: "CNH", required: true },
      { name: "cnhExpiresAt", label: "Validade CNH", type: "date" }, { name: "telegramChatId", label: "Chat ID Telegram" }
    ]} canEdit={ctx.role === "OWNER" || ctx.role === "ADMIN"} canDelete={ctx.role === "OWNER" || ctx.role === "ADMIN"} columns={[
      { label: "Nome", key: "fullName" }, { label: "Telefone", key: "phoneDisplay" },
      { label: "CNH", key: "cnh" }, { label: "Validade", key: "cnhExpirationDisplay" }
    ]} emptyMessage="Nenhum motorista cadastrado." />
  </div>;
}
