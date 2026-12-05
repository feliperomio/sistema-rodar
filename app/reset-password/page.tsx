"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const params = useSearchParams();
  const [message, setMessage] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("token", params.get("token") ?? "");
    const response = await fetch("/api/password/reset", { method: "POST", body: form });
    setMessage(response.ok ? "Senha atualizada. Voce ja pode entrar." : await response.text());
  }
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Nova senha</h1>
        <label className="mt-6 block text-sm font-medium">Senha<Input name="password" type="password" minLength={8} required className="mt-1" /></label>
        <Button className="mt-5 w-full">Salvar senha</Button>
        {message && <p className="mt-3 text-sm text-slate-600">{message}</p>}
      </form>
    </main>
  );
}
