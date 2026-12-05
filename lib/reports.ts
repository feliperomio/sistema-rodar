import { prisma } from "@/lib/prisma";

export async function getReportRows(companyId: string, type: string, from?: Date, to?: Date) {
  const dateFilter = from || to ? { gte: from, lte: to } : undefined;
  if (type === "vehicles") {
    return prisma.vehicle.findMany({ where: { companyId, deletedAt: null }, orderBy: { plate: "asc" } });
  }
  if (type === "drivers") {
    return prisma.driver.findMany({ where: { companyId, deletedAt: null }, orderBy: { fullName: "asc" } });
  }
  if (type === "maintenance") {
    return prisma.maintenance.findMany({
      where: { companyId, date: dateFilter },
      include: { vehicle: true },
      orderBy: { date: "desc" }
    });
  }
  return prisma.vehicleUsage.findMany({
    where: { companyId, date: dateFilter },
    include: { vehicle: true, driver: true },
    orderBy: { date: "desc" }
  });
}

export function toCsv(rows: unknown[]) {
  const items = rows.map((row) => JSON.parse(JSON.stringify(row))) as Record<string, unknown>[];
  if (items.length === 0) return "";
  const keys = Array.from(new Set(items.flatMap((row) => Object.keys(row))));
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [keys.join(","), ...items.map((row) => keys.map((key) => escape(row[key])).join(","))].join("\n");
}
