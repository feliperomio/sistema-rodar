import { prisma } from "@/lib/prisma";

export async function anonymizeDriver(companyId: string, driverId: string) {
  return prisma.driver.update({
    where: { id: driverId, companyId },
    data: {
      fullName: "Motorista anonimizado",
      phone: null,
      cnh: `ANON-${driverId}`,
      cnhExpiresAt: null,
      telegramChatId: null,
      anonymizedAt: new Date()
    }
  });
}

export async function exportCompanyData(companyId: string) {
  const [company, vehicles, drivers, usages, maintenances] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.vehicle.findMany({ where: { companyId } }),
    prisma.driver.findMany({ where: { companyId } }),
    prisma.vehicleUsage.findMany({ where: { companyId } }),
    prisma.maintenance.findMany({ where: { companyId } })
  ]);
  return { company, vehicles, drivers, usages, maintenances };
}
