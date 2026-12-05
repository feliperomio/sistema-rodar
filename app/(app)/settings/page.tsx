import { ResourceForm } from "@/components/forms/resource-form";
import { PrivacyExportButton } from "@/components/privacy/privacy-export-button";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";

export default async function SettingsPage() {
  const ctx = await getTenantContext();
  const chats = await prisma.telegramChat.findMany({ where: { companyId: ctx.companyId }, orderBy: { createdAt: "desc" } });
  const privacy = await prisma.dataPrivacyRequest.findMany({ where: { companyId: ctx.companyId }, orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Ajustes</h1>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Telegram</h2>
        <ResourceForm endpoint="/api/settings/telegram" fields={[
          { name: "chatId", label: "Chat ID", required: true },
          { name: "label", label: "Descrição" },
          { name: "active", label: "Ativo", options: [{ label: "Sim", value: "true" }, { label: "Não", value: "false" }] }
        ]} />
        <div className="rounded-lg border bg-white p-4 text-sm">{chats.map((c) => <p key={c.id}>{c.chatId} - {c.label ?? "-"} - {c.active ? "ativo" : "inativo"}</p>)}</div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">LGPD</h2>
        <div className="rounded-lg border bg-white p-4 text-sm text-slate-600">
          <p className="font-medium text-slate-950">Solicitacoes de privacidade</p>
          <p className="mt-1">Registre pedidos de exportacao, exclusao, anonimizacao ou correcao de dados. A exportacao abaixo baixa os dados da empresa autenticada.</p>
          <div className="mt-3">
            <PrivacyExportButton />
          </div>
        </div>
        <ResourceForm endpoint="/api/privacy" fields={[
          { name: "subjectType", label: "Titular/entidade", required: true },
          { name: "subjectId", label: "ID opcional" },
          { name: "type", label: "Tipo", options: ["EXPORT", "DELETE", "ANONYMIZE", "RECTIFY"].map((v) => ({ label: v, value: v })) },
          { name: "details", label: "Detalhes" }
        ]} />
        <div className="rounded-lg border bg-white p-4 text-sm">
          {privacy.length === 0 ? (
            <p className="text-slate-500">Nenhuma solicitacao registrada.</p>
          ) : (
            privacy.map((p) => <p key={p.id}>{p.type} - {p.status} - {p.createdAt.toISOString().slice(0, 10)} - {p.details ?? "sem detalhes"}</p>)
          )}
        </div>
      </section>
    </div>
  );
}
