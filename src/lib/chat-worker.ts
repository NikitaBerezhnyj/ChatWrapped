import type { Period } from "../core/period";
import {
  LocalPresentationFormatterFactory,
  type PreparedPresentation,
  type PresentationData
} from "../core/presentation";
import type { ChatWorkerRequest, ChatWorkerResponse, ImportedChat } from "../workers/chat.worker";

export type { ImportedChat };

const formatterFactory = new LocalPresentationFormatterFactory();

let worker: Worker | null = null;

function send<T extends ImportedChat | PresentationData>(request: ChatWorkerRequest): Promise<T> {
  const active = worker;

  if (!active) {
    return Promise.reject(new Error("Import a chat first."));
  }

  return new Promise((resolve, reject) => {
    active.onmessage = (event: MessageEvent<ChatWorkerResponse>) => {
      const response = event.data;

      if (response.type === "error") {
        reject(new Error(response.message));
        return;
      }

      resolve(response.result as T);
    };

    active.onerror = () => {
      discardChat();
      reject(new Error("Unable to process this file."));
    };

    active.postMessage(request);
  });
}

export function discardChat() {
  worker?.terminate();
  worker = null;
}

export function importChat(file: File): Promise<ImportedChat> {
  discardChat();
  worker = new Worker(new URL("../workers/chat.worker.ts", import.meta.url), { type: "module" });

  return send<ImportedChat>({ type: "import", file });
}

export async function buildPresentation(period: Period): Promise<PreparedPresentation> {
  const data = await send<PresentationData>({ type: "build", period });

  return { data, formatters: formatterFactory.create() };
}
