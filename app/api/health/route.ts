import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      service: "sistema-rodar",
      env: process.env.APP_ENV ?? process.env.NODE_ENV ?? "development",
      database: "ok",
      checkedAt: new Date().toISOString(),
      latencyMs: Date.now() - startedAt
    });
  } catch (error) {
    logger.error("healthcheck_failed", {
      error: error instanceof Error ? error.message : String(error)
    });
    return NextResponse.json(
      {
        ok: false,
        service: "sistema-rodar",
        env: process.env.APP_ENV ?? process.env.NODE_ENV ?? "development",
        database: "error",
        checkedAt: new Date().toISOString()
      },
      { status: 503 }
    );
  }
}
