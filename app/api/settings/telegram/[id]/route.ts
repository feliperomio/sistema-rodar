import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole } from "@/lib/tenant";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireApiTenant();
  requireRole(ctx.role, ["OWNER", "ADMIN"]);
  const { id } = await params;
  const current = await prisma.telegramChat.findFirst({ where: { id, companyId: ctx.companyId } });
  if (!current) return new Response("Chat nao encontrado.", { status: 404 });
  const chat = await prisma.telegramChat.update({ where: { id }, data: { active: !current.active } });
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "telegram_chat.toggle", entity: "TelegramChat", entityId: id });
  return NextResponse.json(chat);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireApiTenant();
  requireRole(ctx.role, ["OWNER", "ADMIN"]);
  const { id } = await params;
  await prisma.telegramChat.delete({ where: { id, companyId: ctx.companyId } });
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "telegram_chat.delete", entity: "TelegramChat", entityId: id });
  return NextResponse.json({ ok: true });
}
