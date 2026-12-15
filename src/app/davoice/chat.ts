import { ensureModel } from './downloads';
import { plugins } from './plugins';
import { TOOLS, type Tool } from './tools';
import type { LocalModel, PromptMessage, Turn } from './types';

/** Who answers: the model on the phone, or your server. */
export interface Chat {
  load(onStatus: (text: string) => void): Promise<void>;
  /** onText gets the answer as it is written. Resolves the tool calls that ran. */
  answer(history: Turn[], user: string, onText: (text: string) => void): Promise<PromptMessage[]>;
  cancel(): void;
  unload(): Promise<void>;
}

export type Confirm = (toolName: string, args: any) => Promise<boolean>;

// ---- on the phone ----

export class LocalChat implements Chat {
  private llm: any;

  constructor(private model: LocalModel, private systemPrompt: string, private locale: string, private license: string, private confirm: Confirm) {}

  async load(onStatus: (text: string) => void): Promise<void> {
    this.llm = (await plugins()).llm;
    if (!(await this.llm.setLicense(this.license))) throw new Error('The DaVoice license is not valid for the language model.');
    const path = await ensureModel(this.model, (percent) => onStatus(`Downloading the language model: ${percent}%`));
    onStatus('Loading the language model…');
    await this.llm.loadModel(path, { contextSize: this.model.contextSize });
    this.llm.prefill(this.render([], []));   // the instructions are processed now, so the first answer starts sooner
  }

  async answer(history: Turn[], user: string, onText: (text: string) => void): Promise<PromptMessage[]> {
    const before: PromptMessage[] = [];
    for (const t of history) before.push({ role: 'user', content: t.user }, ...t.tools, { role: 'assistant', content: t.assistant });
    before.push({ role: 'user', content: user });
    const wanted = TOOLS.filter((tool) => tool.words?.test(user));
    const tools = TOOLS.filter((tool) => !tool.words || wanted.includes(tool));
    const turn = await this.llm.runToolTurn({
      tools,
      toolChoice: wanted.length === 1 ? { name: wanted[0].name } : 'auto',
      context: { userText: user, locale: this.locale },
      confirm: (call: any) => this.confirm(call.name, call.arguments),
      onText,
      generate: (toolMessages: PromptMessage[], onToken: (token: string) => void) =>
        this.llm.generateStream(this.render(tools, [...before, ...toolMessages], true), (token: string, done: boolean) => { if (!done) onToken(token); }),
    });
    return turn.messages;
  }

  cancel(): void { this.llm?.cancel(); }

  async unload(): Promise<void> { if (this.llm) await this.llm.unloadModel(); }

  private render(tools: Tool[], messages: PromptMessage[], open = false): string {
    const system = this.systemPrompt + (tools.length ? `\n\n${this.llm.toolsSystemPrompt(tools)}` : '');
    const all = [{ role: 'system', content: system }, ...messages].map((m) => `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`).join('');
    // Qwen3 answers without "thinking aloud" when its reply starts with an empty think block
    return all + (open ? `<|im_start|>assistant\n${this.model.chatTemplate === 'qwen3' ? '<think>\n\n</think>\n\n' : ''}` : '');
  }
}

// ---- on your server ----

/** Sends POST {messages: [{role, content}]} and expects {text}. server/server.mjs is an example. */
export class ServerChat implements Chat {
  private request: AbortController | null = null;

  constructor(private url: string, private systemPrompt: string) {}

  async load(): Promise<void> {
    if (!/^https?:\/\//.test(this.url)) throw new Error('Set the address of your server in the settings.');
  }

  async answer(history: Turn[], user: string, onText: (text: string) => void): Promise<PromptMessage[]> {
    const messages: PromptMessage[] = [{ role: 'system', content: this.systemPrompt }];
    for (const t of history) messages.push({ role: 'user', content: t.user }, { role: 'assistant', content: t.assistant });
    messages.push({ role: 'user', content: user });
    const request = new AbortController();
    this.request = request;
    const timer = setTimeout(() => request.abort(), 30000);
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
        signal: request.signal,
      });
      if (!response.ok) throw new Error(`The server answered with error ${response.status}.`);
      onText(String((await response.json()).text || ''));
    } finally {
      clearTimeout(timer);
    }
    return [];
  }

  cancel(): void { this.request?.abort(); }

  async unload(): Promise<void> { this.cancel(); }
}
