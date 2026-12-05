"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await fetch("/api/password/forgot", { method: "POST", body: new FormData(event.currentTarget) });
    setMessage("Se o email existir, enviaremos as instrucoes de recuperacao.");
  }
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Recuperar senha</h1>
        <label className="mt-6 block text-sm font-medium">Email<Input name="email" type="email" required className="mt-1" /></label>
        <Button className="mt-5 w-full">Enviar</Button>
        {message && <p className="mt-3 text-sm text-slate-600">{message}</p>}
      </form>
    </main>
  );
}
