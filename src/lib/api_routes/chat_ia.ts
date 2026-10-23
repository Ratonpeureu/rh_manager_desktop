import {
  api,
  buildUrl,
  ApiError,
  getToken,
} from '@/lib/api';

type GeneratedDocument = {
  filename: string;
  mime: string;
  file_b64: string;
};

export type ChatResponse = {
  reply: string;
  document?: GeneratedDocument;
};

export type SourceDisponible = {
  key: string;
  description: string;
  champs_autorises: string[];
  champs_filtrables: string[];
};

export type ConfigChatIAOut = {
  sources_actives: string[];
  sources_disponibles: SourceDisponible[];
  updated_at?: string | null;
  updated_by?: string | null;
};

const CHAT_TASK_PATH = '/api/chat/task-result';

export async function chatWithFiles(
  message: string,
  systemPrompt?: string,
  files?: File[],
  history?: { role: string; content: string }[],
): Promise<ChatResponse> {
  const fd = new FormData();

  fd.append('message', message);

  if (systemPrompt) {
    fd.append('system_prompt', systemPrompt);
  }

  if (history && history.length > 0) {
    fd.append('history', JSON.stringify(history));
  }

  if (files && files.length > 0) {
    for (const file of files) {
      fd.append('files', file);
    }
  }

  return api('/api/chat/with-files', {
    method: 'POST',
    formData: fd,
    taskResultPath: CHAT_TASK_PATH,
  }) as Promise<ChatResponse>;
}

export async function getChatConfigSources(): Promise<ConfigChatIAOut> {
  return api('/api/chat/config-sources', {
    method: 'GET',
  }) as Promise<ConfigChatIAOut>;
}

export async function updateChatConfigSources(
  sourcesActives: string[],
): Promise<ConfigChatIAOut> {
  return api('/api/chat/config-sources', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: {
      sources_actives: sourcesActives,
    },
  }) as Promise<ConfigChatIAOut>;
}