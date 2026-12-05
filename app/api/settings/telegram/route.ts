import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiTenant, requireRole } from "@/lib/tenant";
import { telegramChatSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await requireApiTenant();
  return NextResponse.json(await prisma.telegramChat.findMany({ where: { companyId: ctx.companyId }, orderBy: { createdAt: "desc" } }));
}

export async function POST(request: Request) {
  const ctx = await requireApiTenant();
  requireRole(ctx.role, ["OWNER", "ADMIN"]);
  const input = telegramChatSchema.parse(await request.json());
  const chat = await prisma.telegramChat.create({ data: { ...input, companyId: ctx.companyId } });
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "telegram_chat.create", entity: "TelegramChat", entityId: chat.id });
  return NextResponse.json(chat);
}
