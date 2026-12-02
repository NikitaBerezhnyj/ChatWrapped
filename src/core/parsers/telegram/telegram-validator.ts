import type { TelegramExport, TelegramMessage } from "./telegram-types";

const NOT_A_CHAT_EXPORT =
  "This file isn't a Telegram chat export. In Telegram Desktop, choose Export chat history with Machine-readable JSON, then import result.json.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTelegramMessage(value: unknown): value is TelegramMessage {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value.id === "number" && typeof value.type === "string";
}

export function validateTelegramExport(input: unknown): TelegramExport {
  if (!isRecord(input)) {
    throw new Error(NOT_A_CHAT_EXPORT);
  }

  if (isRecord(input.chats)) {
    throw new Error(
      "This is a full Telegram account export. Export a single chat instead: open it in Telegram Desktop, choose ⋮ → Export chat history, and select Machine-readable JSON."
    );
  }

  if (typeof input.type !== "string") {
    throw new Error(NOT_A_CHAT_EXPORT);
  }

  if (typeof input.id !== "number") {
    throw new Error(NOT_A_CHAT_EXPORT);
  }

  if (!Array.isArray(input.messages)) {
    throw new Error(NOT_A_CHAT_EXPORT);
  }

  if (!input.messages.every(isTelegramMessage)) {
    throw new Error(NOT_A_CHAT_EXPORT);
  }

  return input as unknown as TelegramExport;
}
