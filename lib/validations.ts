import { MaintenanceType, PrivacyRequestType, VehicleStatus } from "@prisma/client";
import { z } from "zod";
import { normalizePlate } from "@/lib/utils";

const optionalDate = z.preprocess((value) => value === "" ? null : value, z.coerce.date().nullable().optional());

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  companyName: z.string().min(2),
  acceptTerms: z.coerce.boolean().refine(Boolean)
});

export const vehicleSchema = z.object({
  plate: z.string().trim().min(6).max(12).transform(normalizePlate).refine((value) => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(value), "Informe uma placa válida."),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(100),
  year: z.coerce.number().int().finite().min(1950).max(new Date().getFullYear() + 1),
  color: z.string().trim().max(40).optional().nullable(),
  status: z.nativeEnum(VehicleStatus).default("ATIVO")
});

export const driverSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  roleTitle: z.string().trim().max(80).optional().nullable(),
  cnh: z.string().trim().min(3).max(20),
  cnhExpiresAt: optionalDate,
  telegramChatId: z.string().optional().nullable()
});

export const usageSchema = z
  .object({
    vehicleId: z.string().min(1),
    driverId: z.string().min(1),
    date: z.coerce.date(),
    departureTime: optionalDate,
    returnTime: optionalDate,
    initialKm: z.coerce.number().int().finite().min(0).max(100_000_000),
    finalKm: z.coerce.number().int().finite().min(0).max(100_000_000),
    destination: z.string().trim().min(1).max(200),
    notes: z.string().trim().max(2000).optional().nullable()
  })
  .refine((data) => data.finalKm >= data.initialKm, {
    path: ["finalKm"],
    message: "KM final nao pode ser menor que KM inicial."
  });

export const maintenanceSchema = z.object({
  vehicleId: z.string().min(1),
  date: z.coerce.date(),
  type: z.nativeEnum(MaintenanceType),
  workshop: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().min(1).max(1000),
  amount: z.coerce.number().finite().min(0).max(100_000_000),
  vehicleKm: z.coerce.number().int().finite().min(0).max(100_000_000),
  nextReviewAt: optionalDate,
  setVehicleMaintenance: z.coerce.boolean().optional()
});

export const telegramChatSchema = z.object({
  chatId: z.string().min(1),
  label: z.string().optional().nullable(),
  active: z.coerce.boolean().default(true)
});

export const privacyRequestSchema = z.object({
  subjectType: z.string().min(2),
  subjectId: z.string().optional().nullable(),
  type: z.nativeEnum(PrivacyRequestType),
  details: z.string().optional().nullable()
});
