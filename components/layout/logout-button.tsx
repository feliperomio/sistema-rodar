"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  return <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })} className="inline-flex shrink-0 items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900">
    <LogOut className="h-4 w-4" />
    <span className="hidden sm:inline">Sair</span>
  </button>;
}
