import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type AuditInput = {
  companyId?: string | null;
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

const sensitiveKeys = ["password", "token", "secret", "authorization", "card", "cnh"];

function scrub(value: Record<string, unknown> | undefined): Prisma.InputJsonObject | undefined {
  if (!value) return undefined;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      sensitiveKeys.some((sensitive) => key.toLowerCase().includes(sensitive)) ? "[redacted]" : item
    ])
  ) as Prisma.InputJsonObject;
}

export async function auditLog(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      companyId: input.companyId ?? undefined,
      userId: input.userId ?? undefined,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      metadata: scrub(input.metadata),
      ip: input.ip ?? undefined
    }
  });
}
