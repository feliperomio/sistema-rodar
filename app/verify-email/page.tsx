import crypto from "node:crypto";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

async function verifyEmail(token?: string) {
  if (!token) return { ok: false, message: "Link de confirmacao ausente." };

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const item = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });
  if (!item || item.usedAt || item.expiresAt < new Date()) {
    return { ok: false, message: "Link expirado ou invalido." };
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: item.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.update({ where: { id: item.id }, data: { usedAt: new Date() } })
  ]);

  return { ok: true, message: "Email confirmado com sucesso." };
}

export default async function VerifyEmailPage({ searchParams }: { searchParams?: Promise<{ token?: string }> }) {
  const params = searchParams ? await searchParams : {};
  const result = await verifyEmail(params.token);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-lg border bg-white p-6 text-center shadow-sm">
        <p className={`text-sm font-medium ${result.ok ? "text-emerald-700" : "text-red-600"}`}>
          {result.ok ? "Conta pronta" : "Nao foi possivel confirmar"}
        </p>
        <h1 className="mt-2 text-2xl font-semibold">{result.message}</h1>
        <p className="mt-3 text-sm text-slate-500">
          {result.ok ? "Agora voce ja pode entrar no painel." : "Solicite um novo link ou fale com o suporte."}
        </p>
        <Link href="/login" className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800">
          Ir para login
        </Link>
      </section>
    </main>
  );
}
