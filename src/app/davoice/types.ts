export interface ModelFile { url: string; file: string; bytes: number; sha256: string; }

export interface LocalModel extends ModelFile {
  id: string;
  label: string;
  /** How many tokens of conversation the model sees. More needs more memory. */
  contextSize: number;
  /** The prompt format the model was trained with. */
  chatTemplate: 'chatml' | 'qwen3';
}

/** One request and its answer. tools: the tool calls in between, kept so the model remembers what really ran. */
export interface Turn { user: string; assistant: string; tools: PromptMessage[]; }

export interface PromptMessage { role: 'system' | 'user' | 'assistant'; content: string; }
