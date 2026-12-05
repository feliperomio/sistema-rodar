"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function OnboardingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/onboarding", { method: "POST", body: new FormData(event.currentTarget) });
    if (!response.ok) {
      setError(await response.text());
      return;
    }
    setCreated(true);
    setTimeout(() => router.push("/login"), 2500);
  }

  if (created) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
        <section className="w-full max-w-md rounded-lg border bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-emerald-700">Conta criada</p>
          <h1 className="mt-2 text-2xl font-semibold">Confirme seu email</h1>
          <p className="mt-3 text-sm text-slate-500">
            Enviamos um link de confirmacao. Depois disso, voce podera acessar o painel.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-lg rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Criar empresa</h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Nome<Input name="name" required className="mt-1" /></label>
          <label className="block text-sm font-medium">Email<Input name="email" type="email" required className="mt-1" /></label>
          <label className="block text-sm font-medium">Senha<Input name="password" type="password" required className="mt-1" /></label>
          <label className="block text-sm font-medium">Empresa<Input name="companyName" required className="mt-1" /></label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input name="acceptTerms" type="checkbox" value="true" required className="h-4 w-4" />
          Aceito os termos e a politica de privacidade.
        </label>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <Button className="mt-6 w-full">Criar conta</Button>
      </form>
    </main>
  );
}
