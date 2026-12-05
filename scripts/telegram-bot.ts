import TelegramBot from "node-telegram-bot-api";
import { loadAppEnv } from "../lib/env";
import { getTelegramChatDriverStatus, registerTelegramUsage } from "../lib/telegram";

loadAppEnv();

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN ausente no .env");
}

const bot = new TelegramBot(token, {
  polling: {
    interval: 300,
    autoStart: false,
    params: {
      timeout: 10,
      allowed_updates: ["message"]
    }
  }
});

function describeError(error: unknown) {
  if (error instanceof AggregateError) {
    return [
      `AggregateError: ${error.message}`,
      ...error.errors.map((item, index) => `  ${index + 1}. ${item instanceof Error ? `${item.name}: ${item.message}` : String(item)}`)
    ].join("\n");
  }
  if (error instanceof Error && "response" in error) {
    const response = (error as { response?: { statusCode?: number; body?: unknown } }).response;
    return `${error.name}: ${error.message} ${response ? JSON.stringify({ statusCode: response.statusCode, body: response.body }) : ""}`;
  }
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

type ConversationStep = "plate" | "finalKm" | "destination" | "notes";

type ConversationState = {
  step: ConversationStep;
  data: {
    plate?: string;
    finalKm?: string;
    destination?: string;
    notes?: string;
  };
};

const conversations = new Map<string, ConversationState>();

const questions: Record<ConversationStep, string> = {
  plate: "Qual e a placa do veiculo?",
  finalKm: "Qual e o KM final?",
  destination: "Qual foi o destino?",
  notes: "Alguma observacao? Se nao houver, responda: nao"
};

const nextStep: Record<ConversationStep, ConversationStep | null> = {
  plate: "finalKm",
  finalKm: "destination",
  destination: "notes",
  notes: null
};

function buildUsageText(data: ConversationState["data"]) {
  return [
    `Placa: ${data.plate}`,
    `KM final: ${data.finalKm}`,
    `Destino: ${data.destination}`,
    `Obs: ${data.notes && data.notes.toLowerCase() !== "nao" ? data.notes : ""}`
  ].join("\n");
}

function assignAnswer(state: ConversationState, text: string) {
  if (state.step === "plate") state.data.plate = text.trim();
  if (state.step === "finalKm") state.data.finalKm = text.replace(/\D/g, "");
  if (state.step === "destination") state.data.destination = text.trim();
  if (state.step === "notes") state.data.notes = text.trim();
}

async function confirmRegistration(chatId: number, messageId: number | undefined, text: string) {
  const result = await registerTelegramUsage({
    chatId: String(chatId),
    messageId: messageId ? String(messageId) : undefined,
    text
  });
  await bot.sendMessage(
    chatId,
    `Registro confirmado.\nPlaca: ${result.vehicle.plate}\nMotorista: ${result.driver.fullName}\nKM percorrido: ${result.usage.distanceKm}`
  );
}

bot.onText(/\/start/, async (message) => {
  conversations.delete(String(message.chat.id));
  await bot.sendMessage(
    message.chat.id,
    `Ola. Seu chat_id e ${message.chat.id}. Envie este numero ao admin para liberar seu acesso e vincular ao seu cadastro de motorista.\n\nQuando quiser registrar uma utilizacao, envie qualquer mensagem e eu vou pedir os dados.`
  );
});

bot.onText(/\/ajuda/, async (message) => {
  await bot.sendMessage(
    message.chat.id,
    "Envie qualquer mensagem para iniciar o passo a passo.\n\nSe preferir, envie neste formato:\nPlaca: ABC1234\nKM final: 125430\nDestino: Cliente Centro\nObs: sem ocorrencias"
  );
});

bot.onText(/\/status/, async (message) => {
  try {
    const status = await getTelegramChatDriverStatus(String(message.chat.id));
    await bot.sendMessage(message.chat.id, status.message);
  } catch (error) {
    await bot.sendMessage(message.chat.id, describeError(error));
  }
});

bot.onText(/\/cancelar/, async (message) => {
  conversations.delete(String(message.chat.id));
  await bot.sendMessage(message.chat.id, "Registro cancelado. Envie qualquer mensagem para iniciar novamente.");
});

bot.on("message", async (message) => {
  if (!message.text || message.text.startsWith("/")) return;
  const chatId = String(message.chat.id);
  try {
    if (/Placa\s*:/i.test(message.text) && /KM final\s*:/i.test(message.text) && /Destino\s*:/i.test(message.text)) {
      await confirmRegistration(message.chat.id, message.message_id, message.text);
      return;
    }
    const current = conversations.get(chatId);
    if (!current) {
      const status = await getTelegramChatDriverStatus(chatId);
      if (!status.ok) {
        await bot.sendMessage(message.chat.id, status.message);
        return;
      }
      conversations.set(chatId, { step: "plate", data: {} });
      await bot.sendMessage(message.chat.id, `${status.message}\n\n${questions.plate}`);
      return;
    }
    assignAnswer(current, message.text);
    const followingStep = nextStep[current.step];
    if (followingStep) {
      conversations.set(chatId, { ...current, step: followingStep });
      await bot.sendMessage(message.chat.id, questions[followingStep]);
      return;
    }
    conversations.delete(chatId);
    await confirmRegistration(message.chat.id, message.message_id, buildUsageText(current.data));
  } catch (error) {
    conversations.delete(chatId);
    await bot.sendMessage(message.chat.id, error instanceof Error ? error.message : "Nao foi possivel registrar a utilizacao.");
    await bot.sendMessage(message.chat.id, "Envie qualquer mensagem para tentar novamente ou /ajuda para ver o formato manual.");
  }
});

bot.on("polling_error", (error) => {
  console.error(`[polling_error] ${describeError(error)}`);
});

process.on("unhandledRejection", (error) => {
  console.error(`[unhandledRejection] ${describeError(error)}`);
});

async function start() {
  const me = await bot.getMe();
  console.log(`Bot Telegram conectado: @${me.username ?? me.first_name}`);
  await bot.startPolling();
  console.log("Bot Telegram rodando.");
}

start().catch((error) => {
  console.error(`[startup_error] ${describeError(error)}`);
  process.exit(1);
});
