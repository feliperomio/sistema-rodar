import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canReadWithSubscription, canWriteWithSubscription } from "@/lib/subscription";

export async function getTenantContext() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.companyId) redirect("/login");
  const membership = await prisma.membership.findUnique({
    where: {
      userId_companyId: {
        userId: session.user.id,
        companyId: session.user.companyId
      }
    },
    include: {
      company: {
        include: { subscription: { include: { plan: true } } }
      }
    }
  });
  if (!membership?.active) redirect("/login");
  return {
    userId: session.user.id,
    companyId: membership.companyId,
    role: membership.role,
    company: membership.company,
    subscription: membership.company.subscription
  };
}

export async function requireApiTenant() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.companyId) {
    throw new Response("Nao autenticado.", { status: 401 });
  }
  const membership = await prisma.membership.findUnique({
    where: {
      userId_companyId: { userId: session.user.id, companyId: session.user.companyId }
    },
    include: { company: { include: { subscription: { include: { plan: true } } } } }
  });
  if (!membership?.active) throw new Response("Empresa nao encontrada.", { status: 403 });
  return {
    userId: session.user.id,
    companyId: membership.companyId,
    role: membership.role,
    company: membership.company,
    subscription: membership.company.subscription
  };
}

export function requireRole(role: Role, allowed: Role[]) {
  if (!allowed.includes(role)) throw new Response("Permissao insuficiente.", { status: 403 });
}

export function requireWritableSubscription(status?: string | null) {
  if (!canWriteWithSubscription(status as never)) {
    throw new Response("Assinatura inativa para escrita.", { status: 402 });
  }
}

export function requireReadableSubscription(status?: string | null) {
  if (!canReadWithSubscription(status as never)) {
    throw new Response("Assinatura inativa.", { status: 402 });
  }
}
