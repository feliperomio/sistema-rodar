import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { sendEmailVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { assertRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const limited = assertRateLimit(request, "onboarding", 5, 10 * 60_000);
    if (limited) return limited;

    const form = await request.formData();
    const input = registerSchema.parse(Object.fromEntries(form));
    const passwordHash = await bcrypt.hash(input.password, 12);
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const email = input.email.toLowerCase();
    await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({ data: { name: input.companyName } });
      const user = await tx.user.create({
        data: {
          name: input.name,
          email,
          passwordHash,
          termsAcceptedAt: new Date()
        }
      });
      await tx.membership.create({ data: { userId: user.id, companyId: company.id, role: "OWNER" } });
      const plan = await tx.plan.findUnique({ where: { code: "STARTER" } });
      await tx.subscription.create({ data: { companyId: company.id, planId: plan?.id, status: "NONE" } });
      await tx.emailVerificationToken.create({
        data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) }
      });
    });
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL;
    if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL ou NEXTAUTH_URL precisa estar configurado.");
    await sendEmailVerificationEmail(email, `${appUrl.replace(/\/$/, "")}/verify-email?token=${token}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Erro ao criar conta.", { status: 400 });
  }
}
