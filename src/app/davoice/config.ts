import { DEFAULT_CONVERSATION_SETTINGS, normalizeConversationSettings, type ConversationSettings } from './conversation/settings';
import { SERVER_URL } from '../local.config';
import { isAndroid } from './plugins';
import type { LocalModel } from './types';

// Everything you may want to change is here, in languages.ts (languages and instructions) and in tools.ts.

/** The wake word: a .dm model in src/assets/models. DaVoice makes one for your own phrase. */
export const WAKE_WORD = {
  label: 'Hey DaVoice',
  model: 'assets/models/hey_davoice.dm',
  threshold: 0.999,
  bufferCount: 3,
};

/** General language models that run on the phone, for a demo: they are not trained for your app and can make up facts. Any GGUF model with one of these prompt formats works. */
export const LOCAL_MODELS: LocalModel[] = [
  {
    id: 'qwen2.5-1.5b',
    label: 'Demo: Qwen2.5 1.5B (1.07 GB)',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_0.gguf',
    file: 'qwen2.5-1.5b-instruct-q4_0.gguf',
    bytes: 1066227232,
    sha256: 'dcd819ff094852c38faba6873d8ff0c9d51eadb2844539e52042ae5d647bbfdb',
    contextSize: 4096,
    chatTemplate: 'chatml',
  },
  {
    id: 'qwen3-0.6b',
    label: 'Demo: Qwen3 0.6B (469 MB)',
    url: 'https://pub-27f94b1602c647ab95a601086cf52820.r2.dev/agent-llm/qwen3-0.6b-q4_0.gguf',
    file: 'qwen3-0.6b-q4_0.gguf',
    bytes: 469081472,
    sha256: 'f49664ab5eb883046499fc6bdcee54f013b74ea83f455c6a610f532e5981071d',
    contextSize: 4096,
    chatTemplate: 'qwen3',
  },
];

export interface AppSettings {
  locale: string;
  voice: string;
  /** 'local': the language model runs on the phone. 'server': your own server answers. */
  llm: 'local' | 'server';
  localModel: string;
  serverUrl: string;
  /** Take turns or interrupt, wake word or just talk, and the timeouts. */
  conversation: ConversationSettings;
}

const KEY = 'davoice.settings';

export function loadSettings(): AppSettings {
  let saved: any = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* first start */ }
  const conversation = normalizeConversationSettings(saved.conversation || DEFAULT_CONVERSATION_SETTINGS);
  if (isAndroid) conversation.interrupt = false;   // Android's recognizer does not listen while the assistant speaks
  return {
    locale: saved.locale || 'en-US',
    voice: saved.voice || '',
    llm: saved.llm === 'server' ? 'server' : 'local',
    localModel: LOCAL_MODELS.some((m) => m.id === saved.localModel) ? saved.localModel : LOCAL_MODELS[0].id,
    serverUrl: saved.serverUrl || SERVER_URL,
    conversation,
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
