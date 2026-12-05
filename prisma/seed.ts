import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { loadAppEnv } from "../lib/env";
import { prisma } from "../lib/prisma";

loadAppEnv();

async function main() {
  const starter = await prisma.plan.upsert({
    where: { code: "STARTER" },
    update: { stripePriceId: process.env.STRIPE_PRICE_STARTER, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_STARTER },
    create: { code: "STARTER", name: "Starter", vehicleLimit: 5, hasTelegram: true, hasAgent: false, hasReports: false, stripePriceId: process.env.STRIPE_PRICE_STARTER, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_STARTER }
  });
  await prisma.plan.upsert({
    where: { code: "PRO" },
    update: { stripePriceId: process.env.STRIPE_PRICE_PRO, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_PRO },
    create: { code: "PRO", name: "Pro", vehicleLimit: 20, hasTelegram: true, hasAgent: true, hasReports: true, stripePriceId: process.env.STRIPE_PRICE_PRO, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_PRO }
  });
  await prisma.plan.upsert({
    where: { code: "BUSINESS" },
    update: { stripePriceId: process.env.STRIPE_PRICE_BUSINESS, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_BUSINESS },
    create: { code: "BUSINESS", name: "Business", vehicleLimit: 100, hasTelegram: true, hasAgent: true, hasReports: true, stripePriceId: process.env.STRIPE_PRICE_BUSINESS, abacatepayProductId: process.env.ABACATEPAY_PRODUCT_BUSINESS }
  });

  const company = await prisma.company.upsert({
    where: { id: "demo-company" },
    update: {},
    create: { id: "demo-company", name: "Rodar Demo" }
  });
  const passwordHash = await bcrypt.hash("Demo@123456", 12);
  const user = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: { name: "Admin Demo", email: "admin@demo.com", passwordHash, emailVerifiedAt: new Date(), termsAcceptedAt: new Date() }
  });
  await prisma.membership.upsert({
    where: { userId_companyId: { userId: user.id, companyId: company.id } },
    update: { role: "OWNER", active: true },
    create: { userId: user.id, companyId: company.id, role: "OWNER" }
  });
  await prisma.subscription.upsert({
    where: { companyId: company.id },
    update: { planId: starter.id, status: "ACTIVE", currentPeriodEnd: addDays(new Date(), 30) },
    create: { companyId: company.id, planId: starter.id, status: "ACTIVE", currentPeriodEnd: addDays(new Date(), 30) }
  });

  const vehicleA = await prisma.vehicle.upsert({
    where: { companyId_plate: { companyId: company.id, plate: "ABC1234" } },
    update: {},
    create: { companyId: company.id, plate: "ABC1234", brand: "Volkswagen", model: "Delivery", year: 2021, color: "Branco", status: "ATIVO" }
  });
  const vehicleB = await prisma.vehicle.upsert({
    where: { companyId_plate: { companyId: company.id, plate: "XYZ9A88" } },
    update: {},
    create: { companyId: company.id, plate: "XYZ9A88", brand: "Fiat", model: "Strada", year: 2022, color: "Prata", status: "EM_MANUTENCAO" }
  });
  const driverA = await prisma.driver.upsert({
    where: { companyId_cnh: { companyId: company.id, cnh: "12345678900" } },
    update: {},
    create: { companyId: company.id, fullName: "Joao Silva", phone: "+5511999990000", roleTitle: "Motorista", cnh: "12345678900", cnhExpiresAt: addDays(new Date(), 20) }
  });
  const driverB = await prisma.driver.upsert({
    where: { companyId_cnh: { companyId: company.id, cnh: "98765432100" } },
    update: {},
    create: { companyId: company.id, fullName: "Maria Souza", phone: "+5511988880000", roleTitle: "Motorista", cnh: "98765432100", cnhExpiresAt: addDays(new Date(), 120) }
  });
  const demoUsages = [
    { id: "demo-usage-1", companyId: company.id, vehicleId: vehicleA.id, driverId: driverA.id, date: subDays(new Date(), 2), initialKm: 125000, finalKm: 125180, distanceKm: 180, destination: "Cliente Centro", origin: "MANUAL" as const },
    { id: "demo-usage-2", companyId: company.id, vehicleId: vehicleA.id, driverId: driverB.id, date: subDays(new Date(), 1), initialKm: 125180, finalKm: 125430, distanceKm: 250, destination: "CD Norte", origin: "TELEGRAM" as const },
    { id: "demo-usage-3", companyId: company.id, vehicleId: vehicleB.id, driverId: driverA.id, date: subDays(new Date(), 5), initialKm: 44200, finalKm: 44320, distanceKm: 120, destination: "Fornecedor", origin: "MANUAL" as const }
  ];
  for (const usage of demoUsages) {
    await prisma.vehicleUsage.upsert({ where: { id: usage.id }, update: usage, create: usage });
  }
  const maintenance = {
    companyId: company.id,
    vehicleId: vehicleB.id,
    date: subDays(new Date(), 3),
    type: "CORRETIVA" as const,
    workshop: "Oficina Central",
    description: "Reparo nos freios",
    amount: 980,
    vehicleKm: 44320,
    nextReviewAt: addDays(new Date(), 25)
  };
  await prisma.maintenance.upsert({ where: { id: "demo-maintenance-brakes" }, update: maintenance, create: { id: "demo-maintenance-brakes", ...maintenance } });

  console.log("Seed concluido. Login demo: admin@demo.com / Demo@123456");
}

main().finally(async () => prisma.$disconnect());
