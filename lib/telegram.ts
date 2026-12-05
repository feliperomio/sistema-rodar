import { prisma } from "@/lib/prisma";
import { normalizePlate } from "@/lib/utils";
import { canWriteWithSubscription } from "@/lib/subscription";

export type TelegramUsageInput = {
  chatId: string;
  messageId?: string;
  text: string;
};

function field(text: string, label: string) {
  const match = text.match(new RegExp(`^${label}\\s*:\\s*(.+)$`, "im"));
  return match?.[1]?.trim();
}

export function parseUsageMessage(text: string) {
  const driverName = field(text, "Motorista");
  const plate = field(text, "Placa");
  const finalKmRaw = field(text, "KM final");
  const destination = field(text, "Destino");
  const notes = field(text, "Obs");
  const finalKm = finalKmRaw ? Number(finalKmRaw.replace(/\D/g, "")) : NaN;
  return {
    driverName,
    plate: plate ? normalizePlate(plate) : undefined,
    finalKm,
    destination,
    notes
  };
}

export async function getTelegramChatDriverStatus(chatId: string) {
  const chat = await prisma.telegramChat.findUnique({
    where: { chatId },
    include: { company: { include: { subscription: { include: { plan: true } } } } }
  });
  if (!chat?.active) {
    return { ok: false, message: "Chat nao autorizado ou inativo. Cadastre/ative este chat_id em Ajustes > Telegram." };
  }
  if (!canWriteWithSubscription(chat.company.subscription?.status)) {
    return { ok: false, message: "Assinatura da empresa inativa para novos registros." };
  }
  const driver = await prisma.driver.findFirst({
    where: { companyId: chat.companyId, deletedAt: null, telegramChatId: chatId },
    select: { id: true, fullName: true }
  });
  if (!driver) {
    return { ok: false, message: "Nenhum motorista esta vinculado a este chat_id. Preencha o Chat ID Telegram no cadastro do motorista." };
  }
  return { ok: true, message: `Motorista identificado: ${driver.fullName}`, driver };
}

export async function registerTelegramUsage(input: TelegramUsageInput) {
  const chat = await prisma.telegramChat.findUnique({
    where: { chatId: input.chatId },
    include: { company: { include: { subscription: { include: { plan: true } } } } }
  });
  if (!chat?.active) throw new Error("Chat nao autorizado. Envie /start e cadastre o chat no painel.");
  if (!canWriteWithSubscription(chat.company.subscription?.status)) {
    throw new Error("Assinatura da empresa inativa para novos registros.");
  }
  const parsed = parseUsageMessage(input.text);
  if (!parsed.plate || !Number.isFinite(parsed.finalKm) || !parsed.destination) {
    throw new Error("Dados incompletos. Informe Placa, KM final e Destino.");
  }
  const [driver, vehicle] = await Promise.all([
    prisma.driver.findFirst({
      where: parsed.driverName
        ? { companyId: chat.companyId, deletedAt: null, fullName: { equals: parsed.driverName, mode: "insensitive" } }
        : { companyId: chat.companyId, deletedAt: null, telegramChatId: input.chatId }
    }),
    prisma.vehicle.findUnique({ where: { companyId_plate: { companyId: chat.companyId, plate: parsed.plate } } })
  ]);
  if (!driver) throw new Error("Motorista nao encontrado para este chat. Vincule o chat_id no cadastro do motorista.");
  if (!vehicle || vehicle.deletedAt) throw new Error("Veiculo nao encontrado nesta empresa.");
  const lastUsage = await prisma.vehicleUsage.findFirst({
    where: { companyId: chat.companyId, vehicleId: vehicle.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }]
  });
  const initialKm = lastUsage?.finalKm ?? parsed.finalKm;
  if (parsed.finalKm < initialKm) throw new Error(`KM final menor que o ultimo KM registrado (${initialKm}).`);
  const usage = await prisma.vehicleUsage.create({
    data: {
      companyId: chat.companyId,
      vehicleId: vehicle.id,
      driverId: driver.id,
      date: new Date(),
      initialKm,
      finalKm: parsed.finalKm,
      distanceKm: parsed.finalKm - initialKm,
      destination: parsed.destination,
      notes: parsed.notes,
      origin: "TELEGRAM",
      telegramMessageId: input.messageId
    }
  });
  return { usage, vehicle, driver };
}
