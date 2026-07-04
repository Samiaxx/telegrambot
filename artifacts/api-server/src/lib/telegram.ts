import TelegramBot from "node-telegram-bot-api";
import { logger } from "./logger";

const token = process.env.TELEGRAM_BOT_TOKEN;

let botInstance: TelegramBot | null = null;
let botStartTime: Date | null = null;
let lastActivity: Date | null = null;

export function getBot(): TelegramBot | null {
  return botInstance;
}

export function getBotStatus() {
  return {
    running: botInstance !== null,
    uptime: botStartTime ? Math.floor((Date.now() - botStartTime.getTime()) / 1000) : null,
    lastActivity: lastActivity ? lastActivity.toISOString() : null,
  };
}

export function updateLastActivity() {
  lastActivity = new Date();
}

export function startBot(): TelegramBot | null {
  if (!token) {
    logger.warn("TELEGRAM_BOT_TOKEN not set — bot will not start");
    return null;
  }

  if (botInstance) {
    logger.info("Bot already running");
    return botInstance;
  }

  try {
    botInstance = new TelegramBot(token, { polling: false });
    botStartTime = new Date();
    logger.info("Telegram bot initialized");
    return botInstance;
  } catch (err) {
    logger.error({ err }, "Failed to start Telegram bot");
    return null;
  }
}

export async function sendMessage(
  chatId: string,
  text: string,
  imageUrl?: string | null
): Promise<boolean> {
  if (!botInstance) {
    logger.warn("Bot not initialized, cannot send message");
    return false;
  }

  try {
    if (imageUrl) {
      await botInstance.sendPhoto(chatId, imageUrl, { caption: text.slice(0, 1024) });
    } else {
      await botInstance.sendMessage(chatId, text.slice(0, 4096), { parse_mode: "HTML" });
    }
    updateLastActivity();
    return true;
  } catch (err) {
    logger.error({ err, chatId }, "Failed to send Telegram message");
    return false;
  }
}
