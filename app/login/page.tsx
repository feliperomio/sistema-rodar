"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email: form.get("email"),
        password: form.get("password"),
        callbackUrl: "/dashboard",
        redirect: false
      });

      if (!result?.ok || result.error || !result.url) {
        setError(result?.error === "CredentialsSignin" ? "E-mail ou senha inválidos." : "Não foi possível entrar. Tente novamente.");
        return;
      }

      window.location.assign(result.url);
    } catch {
      setError("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Entrar</h1>
        <p className="mt-1 text-sm text-slate-500">Acesse o painel administrativo da sua frota.</p>
        <label className="mt-6 block text-sm font-medium">E-mail</label>
        <Input name="email" type="email" required autoComplete="username" className="mt-1" disabled={pending} />
        <label className="mt-4 block text-sm font-medium">Senha</label>
        <Input name="password" type="password" required autoComplete="current-password" className="mt-1" disabled={pending} />
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <Button className="mt-6 w-full" disabled={pending}>{pending ? "Entrando..." : "Entrar"}</Button>
        <a href="/onboarding" className="mt-4 block text-center text-sm text-emerald-700">
          Criar conta
        </a>
      </form>
    </main>
  );
}
