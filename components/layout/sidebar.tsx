"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Building2, Car, ChartColumn, CreditCard, LayoutDashboard, Settings, ShieldCheck, UserRound, Wrench } from "lucide-react";
import { isPlatformAdmin } from "@/lib/platform-admin";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vehicles", label: "Veiculos", icon: Car },
  { href: "/drivers", label: "Motoristas", icon: UserRound },
  { href: "/usage", label: "Utilizacao", icon: ShieldCheck },
  { href: "/maintenance", label: "Manutencao", icon: Wrench },
  { href: "/reports", label: "Relatorios", icon: ChartColumn },
  { href: "/billing", label: "Assinatura", icon: CreditCard },
  { href: "/settings", label: "Ajustes", icon: Settings },
  { href: "/dashboard#agent", label: "IA", icon: Bot },
  { href: "/admin", label: "Admin", icon: Building2 }
];

export function Sidebar({ companyName, userEmail }: { companyName?: string; userEmail?: string | null }) {
  const pathname = usePathname();
  const visibleItems = items.filter((item) => item.href !== "/admin" || isPlatformAdmin(userEmail));
  const mobileItems = visibleItems.filter((item) => ["/dashboard", "/vehicles", "/usage", "/billing", "/settings"].includes(item.href));
  const isActive = (href: string) => {
    const path = href.split("#")[0];
    if (path === "/dashboard") return pathname === "/dashboard";
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-slate-950 text-white lg:block">
        <div className="border-b border-white/10 p-5">
          <p className="text-lg font-semibold">Sistema Rodar</p>
          <p className="mt-1 truncate text-sm text-slate-300">{companyName ?? "Empresa"}</p>
        </div>
        <nav className="space-y-1 p-3">
          {visibleItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10 hover:text-white",
                  active && "bg-white/10 pl-4 font-medium text-white shadow-sm before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-emerald-400"
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className={cn("h-4 w-4 shrink-0", active && "text-emerald-300")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-3xl grid-cols-5 gap-1">
          {mobileItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-center text-[11px] font-medium leading-tight text-slate-600 transition hover:bg-slate-100 hover:text-slate-950",
                  active && "bg-emerald-50 text-emerald-700"
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className={cn("h-5 w-5 shrink-0", active && "text-emerald-700")} />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
