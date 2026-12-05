import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendPasswordResetEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { assertRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = assertRateLimit(request, "password-forgot", 5, 15 * 60_000);
  if (limited) return limited;

  const form = await request.formData();
  const email = String(form.get("email") ?? "").toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60 * 1000) }
    });
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL;
    if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL ou NEXTAUTH_URL precisa estar configurado.");
    await sendPasswordResetEmail(user.email, `${appUrl.replace(/\/$/, "")}/reset-password?token=${token}`);
  }
  return NextResponse.json({ ok: true });
}
