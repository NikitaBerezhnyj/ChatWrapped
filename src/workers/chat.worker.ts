import { parseChatExport } from "../core/import/parse-chat-export";
import type { ChatData } from "../core/models";
import {
  filterChatByPeriod,
  getAvailablePeriods,
  type AvailablePeriods,
  type Period
} from "../core/period";
import {
  DEFAULT_PRESENTATION_FORMATTING_OPTIONS,
  LocalPresentationService,
  summarizeChat,
  type ChatSummary,
  type PresentationData
} from "../core/presentation";

export interface ImportedChat extends ChatSummary {
  periods: AvailablePeriods;
}

export type ChatWorkerRequest = { type: "import"; file: File } | { type: "build"; period: Period };

export type ChatWorkerResponse =
  { type: "success"; result: ImportedChat | PresentationData } | { type: "error"; message: string };

const presentationService = new LocalPresentationService();

// The parsed chat stays here so building a story never copies it across threads.
let importedChat: ChatData | null = null;

async function handleRequest(request: ChatWorkerRequest): Promise<ImportedChat | PresentationData> {
  const { timezone } = DEFAULT_PRESENTATION_FORMATTING_OPTIONS;

  if (request.type === "import") {
    importedChat = parseChatExport(await request.file.text());

    return { ...summarizeChat(importedChat), periods: getAvailablePeriods(importedChat, timezone) };
  }

  if (!importedChat) {
    throw new Error("The chat is no longer loaded. Go back and import it again.");
  }

  const chat = filterChatByPeriod(importedChat, request.period, timezone);
  const { data } = await presentationService.prepare(chat, { timezone });

  return data;
}

self.addEventListener("message", async (event: MessageEvent<ChatWorkerRequest>) => {
  let response: ChatWorkerResponse;

  try {
    response = { type: "success", result: await handleRequest(event.data) };
  } catch (error) {
    response = {
      type: "error",
      message: error instanceof Error ? error.message : "Couldn't process this chat. Try again."
    };
  }

  self.postMessage(response);
});
