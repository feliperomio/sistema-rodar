import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTenantContext } from "@/lib/tenant";
import { Sidebar } from "@/components/layout/sidebar";
import { LogoutButton } from "@/components/layout/logout-button";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [ctx, session] = await Promise.all([getTenantContext(), getServerSession(authOptions)]);
  const subscriptionOk = ctx.subscription?.status === "ACTIVE" || ctx.subscription?.status === "TRIALING";
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar companyName={ctx.company.name} userEmail={session?.user?.email} />
      <main className="lg:pl-64">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-3 border-b bg-white px-4 py-3 lg:px-8">
          <div className="min-w-0">
            <p className="text-sm text-slate-500">Empresa atual</p>
            <p className="truncate font-medium">{ctx.company.name}</p>
          </div>
          <LogoutButton />
        </header>
        {!subscriptionOk && (
          <div className="border-b border-orange-200 bg-orange-50 px-4 py-2 text-sm text-orange-900 lg:px-8">
            Assinatura sem liberacao completa. Acesse <a className="font-medium underline" href="/billing">Assinatura</a> para regularizar e liberar cadastros.
          </div>
        )}
        <div className="px-4 py-5 pb-24 sm:px-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
