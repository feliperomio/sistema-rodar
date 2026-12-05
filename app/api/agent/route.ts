import { NextResponse } from "next/server";
import { auditLog } from "@/lib/audit";
import { askOllama } from "@/lib/ollama";
import { prisma } from "@/lib/prisma";
import { assertRateLimit } from "@/lib/rate-limit";
import { requireApiTenant } from "@/lib/tenant";

export async function POST(request: Request) {
  const limited = assertRateLimit(request, "agent", 20, 60_000);
  if (limited) return limited;

  const ctx = await requireApiTenant();
  const { question } = (await request.json()) as { question?: string };
  if (!question) return new Response("Pergunta obrigatoria.", { status: 400 });
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "agent.ask", entity: "Agent", metadata: { question } });
  const q = question.toLowerCase();
  let data: unknown;
  if (q.includes("maior quilometragem")) {
    data = await prisma.vehicleUsage.groupBy({ by: ["vehicleId"], where: { companyId: ctx.companyId }, _max: { finalKm: true }, orderBy: { _max: { finalKm: "desc" } }, take: 1 });
  } else if (q.includes("manutencao") && q.includes("mes")) {
    data = await prisma.maintenance.aggregate({ where: { companyId: ctx.companyId, date: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } }, _sum: { amount: true } });
  } else if (q.includes("em manutencao")) {
    data = await prisma.vehicle.findMany({ where: { companyId: ctx.companyId, status: "EM_MANUTENCAO", deletedAt: null }, select: { plate: true, brand: true, model: true } });
  } else if (q.includes("cnh")) {
    data = await prisma.driver.findMany({ where: { companyId: ctx.companyId, deletedAt: null, cnhExpiresAt: { lte: new Date(Date.now() + 30 * 86400000) } }, select: { fullName: true, cnhExpiresAt: true } });
  } else if (q.includes("motorista mais")) {
    data = await prisma.vehicleUsage.groupBy({ by: ["driverId"], where: { companyId: ctx.companyId }, _sum: { distanceKm: true }, orderBy: { _sum: { distanceKm: "desc" } }, take: 1 });
  } else if (q.includes("revis")) {
    data = await prisma.maintenance.findMany({ where: { companyId: ctx.companyId, nextReviewAt: { gte: new Date(), lte: new Date(Date.now() + 30 * 86400000) } }, include: { vehicle: true }, take: 10 });
  } else {
    data = await prisma.vehicleUsage.findMany({ where: { companyId: ctx.companyId }, include: { vehicle: true, driver: true }, orderBy: { date: "desc" }, take: 10 });
  }
  const answer = await askOllama([
    { role: "system", content: "Responda em portugues do Brasil, de forma objetiva. Use apenas os dados fornecidos. Nao invente." },
    { role: "user", content: `Pergunta: ${question}\nDados: ${JSON.stringify(data)}` }
  ]);
  return NextResponse.json({ answer });
}
