import Link from "next/link";
import { Card, StatCard } from "@/components/ui/card";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { prisma } from "@/lib/prisma";

function formatDate(date?: Date | null) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function formatMoney(amountCents?: number | null, currency = "BRL") {
  if (amountCents == null) return "-";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amountCents / 100);
}

export default async function AdminPage() {
  await requirePlatformAdmin();

  const [companies, users, activeSubscriptions, pastDueSubscriptions, payments, recentCompanies, privacyRequests] = await Promise.all([
    prisma.company.count(),
    prisma.user.count(),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.subscription.count({ where: { status: { in: ["PAST_DUE", "UNPAID", "INCOMPLETE", "NONE"] } } }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { company: true }
    }),
    prisma.company.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { subscription: { include: { plan: true } }, memberships: { include: { user: true }, take: 1 } }
    }),
    prisma.dataPrivacyRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { company: true }
    })
  ]);

  const paidTotal = await prisma.payment.aggregate({
    where: { status: "PAID" },
    _sum: { amountCents: true }
  });

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-emerald-700">Admin interno</p>
            <h1 className="text-2xl font-semibold">Sistema Rodar</h1>
          </div>
          <Link href="/dashboard" className="rounded-md border bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">
            Voltar ao painel
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-5">
          <StatCard label="Empresas" value={companies} />
          <StatCard label="Usuarios" value={users} />
          <StatCard label="Assinaturas ativas" value={activeSubscriptions} tone="ok" />
          <StatCard label="Pendencias" value={pastDueSubscriptions} tone={pastDueSubscriptions > 0 ? "warn" : "default"} />
          <StatCard label="Receita confirmada" value={formatMoney(paidTotal._sum.amountCents)} />
        </div>

        <Card>
          <h2 className="text-lg font-semibold">Empresas recentes</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Empresa</th>
                  <th className="py-2 pr-4 font-medium">Usuario</th>
                  <th className="py-2 pr-4 font-medium">Plano</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Criada em</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {recentCompanies.map((company) => (
                  <tr key={company.id}>
                    <td className="py-3 pr-4 font-medium">{company.name}</td>
                    <td className="py-3 pr-4">{company.memberships[0]?.user.email ?? "-"}</td>
                    <td className="py-3 pr-4">{company.subscription?.plan?.name ?? "-"}</td>
                    <td className="py-3 pr-4">{company.subscription?.status ?? "NONE"}</td>
                    <td className="py-3">{formatDate(company.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Pagamentos recentes</h2>
          {payments.length === 0 ? (
            <p className="mt-4 rounded-md border border-dashed p-4 text-sm text-slate-500">Nenhum pagamento registrado ainda.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Data</th>
                    <th className="py-2 pr-4 font-medium">Empresa</th>
                    <th className="py-2 pr-4 font-medium">Provedor</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Valor</th>
                    <th className="py-2 font-medium">Descricao</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="py-3 pr-4">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                      <td className="py-3 pr-4 font-medium">{payment.company.name}</td>
                      <td className="py-3 pr-4">{payment.provider}</td>
                      <td className="py-3 pr-4">{payment.status}</td>
                      <td className="py-3 pr-4">{formatMoney(payment.amountCents, payment.currency ?? "BRL")}</td>
                      <td className="py-3">{payment.description ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Solicitacoes LGPD recentes</h2>
          {privacyRequests.length === 0 ? (
            <p className="mt-4 rounded-md border border-dashed p-4 text-sm text-slate-500">Nenhuma solicitacao LGPD registrada.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Data</th>
                    <th className="py-2 pr-4 font-medium">Empresa</th>
                    <th className="py-2 pr-4 font-medium">Tipo</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 font-medium">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {privacyRequests.map((request) => (
                    <tr key={request.id}>
                      <td className="py-3 pr-4">{formatDate(request.createdAt)}</td>
                      <td className="py-3 pr-4 font-medium">{request.company.name}</td>
                      <td className="py-3 pr-4">{request.type}</td>
                      <td className="py-3 pr-4">{request.status}</td>
                      <td className="py-3">{request.details ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
