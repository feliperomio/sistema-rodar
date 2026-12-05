import { CheckCircle2, CreditCard, ShieldAlert } from "lucide-react";
import { BillingActions } from "@/components/billing/billing-actions";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";

const plans = [
  { code: "STARTER", name: "Starter", limit: "5 veiculos", features: ["Controle de KM", "Motoristas", "Telegram", "Alertas basicos"] },
  { code: "PRO", name: "Pro", limit: "20 veiculos", features: ["Tudo do Starter", "Relatorios", "Agente IA", "Alertas de manutencao"] },
  { code: "BUSINESS", name: "Business", limit: "100 veiculos", features: ["Tudo do Pro", "Operacao multiunidade", "Prioridade comercial", "Escala para frota maior"] }
];

function formatDate(date?: Date | null) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function formatMoney(amountCents?: number | null, currency = "BRL") {
  if (amountCents == null) return "-";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amountCents / 100);
}

export default async function BillingPage({ searchParams }: { searchParams?: Promise<{ success?: string; canceled?: string; method?: string }> }) {
  const ctx = await getTenantContext();
  const params = searchParams ? await searchParams : {};
  const [payments, vehicleCount] = await Promise.all([
    prisma.payment.findMany({
      where: { companyId: ctx.companyId },
      orderBy: { createdAt: "desc" },
      take: 10
    }),
    prisma.vehicle.count({ where: { companyId: ctx.companyId, deletedAt: null } })
  ]);
  const subscriptionOk = ctx.subscription?.status === "ACTIVE" || ctx.subscription?.status === "TRIALING";
  const vehicleLimit = ctx.subscription?.plan?.vehicleLimit ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Assinatura</h1>
          <p className="text-sm text-slate-500">Gerencie plano, pagamento e liberacao dos recursos da frota.</p>
        </div>
      </div>

      {params.success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Checkout iniciado com sucesso. A liberacao final depende da confirmacao do provedor de pagamento.
        </div>
      )}
      {params.canceled && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
          Checkout cancelado. Nenhuma alteracao foi aplicada ao plano.
        </div>
      )}

      <Card className={subscriptionOk ? "border-emerald-200 bg-emerald-50" : "border-orange-200 bg-orange-50"}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-600">Situacao atual</p>
            <h2 className="mt-1 text-2xl font-semibold">{ctx.subscription?.status ?? "NONE"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Plano {ctx.subscription?.plan?.name ?? "nao selecionado"} com {vehicleCount} de {vehicleLimit || "ilimitado"} veiculos cadastrados.
            </p>
          </div>
          {subscriptionOk ? <CheckCircle2 className="h-8 w-8 text-emerald-700" /> : <ShieldAlert className="h-8 w-8 text-orange-700" />}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Plano</p><p className="mt-2 text-xl font-semibold">{ctx.subscription?.plan?.name ?? "Sem plano"}</p></Card>
        <Card><p className="text-sm text-slate-500">Provedor</p><p className="mt-2 text-xl font-semibold">{ctx.subscription?.provider ?? "Pendente"}</p></Card>
        <Card><p className="text-sm text-slate-500">Renovacao</p><p className="mt-2 text-xl font-semibold">{formatDate(ctx.subscription?.currentPeriodEnd)}</p></Card>
        <Card><p className="text-sm text-slate-500">Limite</p><p className="mt-2 text-xl font-semibold">{vehicleLimit || "Ilimitado"}</p></Card>
      </div>

      <Card>
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-semibold">Escolha ou altere o plano</h2>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.code} className={`rounded-lg border p-4 ${ctx.subscription?.plan?.code === plan.code ? "border-emerald-500 bg-emerald-50" : "bg-white"}`}>
              <p className="text-sm font-medium text-emerald-700">{plan.code}</p>
              <h3 className="mt-1 text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{plan.limit}</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {plan.features.map((feature) => <li key={feature} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700" />{feature}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <BillingActions />
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Historico de pagamentos</h2>
        <p className="mt-1 text-sm text-slate-500">Ultimos eventos financeiros confirmados pelos provedores.</p>
        {payments.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed p-4 text-sm text-slate-500">Nenhum pagamento confirmado ainda.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-slate-500">
                <tr><th className="py-2 pr-4 font-medium">Data</th><th className="py-2 pr-4 font-medium">Provedor</th><th className="py-2 pr-4 font-medium">Status</th><th className="py-2 pr-4 font-medium">Valor</th><th className="py-2 pr-4 font-medium">Descricao</th><th className="py-2 font-medium">Recibo</th></tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="py-3 pr-4">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                    <td className="py-3 pr-4">{payment.provider}</td>
                    <td className="py-3 pr-4">{payment.status}</td>
                    <td className="py-3 pr-4">{formatMoney(payment.amountCents, payment.currency ?? "BRL")}</td>
                    <td className="py-3 pr-4">{payment.description ?? "-"}</td>
                    <td className="py-3">{payment.receiptUrl ? <a className="font-medium text-emerald-700 hover:underline" href={payment.receiptUrl} target="_blank" rel="noreferrer">Abrir</a> : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
