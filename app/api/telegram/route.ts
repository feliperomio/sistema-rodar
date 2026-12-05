import { NextResponse } from "next/server";
import { assertRateLimit } from "@/lib/rate-limit";
import { registerTelegramUsage } from "@/lib/telegram";

function verifyTelegramSecret(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!expected) return process.env.APP_ENV !== "production";
  return request.headers.get("x-telegram-secret") === expected;
}

export async function POST(request: Request) {
  const limited = assertRateLimit(request, "telegram", 30, 60_000);
  if (limited) return limited;
  if (!verifyTelegramSecret(request)) return new Response("Nao autorizado.", { status: 401 });

  try {
    const input = (await request.json()) as { chatId?: string; text?: string; messageId?: string };
    if (!input.chatId || !input.text) return new Response("chatId e text sao obrigatorios.", { status: 400 });
    const result = await registerTelegramUsage({ chatId: input.chatId, text: input.text, messageId: input.messageId });
    return NextResponse.json({ usageId: result.usage.id, distanceKm: result.usage.distanceKm });
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Erro ao registrar uso via Telegram.", { status: 400 });
  }
}
