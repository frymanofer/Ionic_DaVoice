// What the assistant can do in your app. The language model on the phone picks a tool from the user's words and fills in
// its arguments; `handler` runs your code (context.locale: the app's language). Replace these with your own (check a balance, open a page, book a table...).
// `requiresConfirmation: true` asks the user on the screen first: use it for everything that changes or sends something.

export interface Tool {
  name: string;
  /** Written for the model: when to use it. */
  description: string;
  /** JSON Schema of the arguments. */
  inputSchema: any;
  requiresConfirmation?: boolean;
  /**
   * Words that mean the user wants this tool. With a match, the model must call it; without a match it is not told about the
   * tool. Small models need this: they often answer with words instead of calling a tool, and a list of tools makes their
   * other answers worse. Without `words` the model always sees the tool and decides.
   */
  words?: RegExp;
  handler: (args: any, context: any) => any;
}

export const TOOLS: Tool[] = [
  {
    name: 'get_time',
    description: 'Gets the current time and date. Use it when the user asks what time or what day it is.',
    inputSchema: { type: 'object', properties: {} },
    words: /\b(what time|what day|what'?s the date|qué hora|qué día es|que horas|que dia é)\b|(?:qué fecha|a data de hoje)/i,
    handler: (_args, { locale }) => ({ now: new Date().toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short' }) }),
  },
  {
    name: 'set_dark_mode',
    description: 'Turns the dark screen of the app on or off.',
    inputSchema: {
      type: 'object',
      properties: { on: { type: 'boolean', description: 'true = dark, false = light' } },
      required: ['on'],
    },
    words: /\b(dark|light) (mode|screen|theme)|(modo|pantalla|tema|tela) (oscur|clar|escur)/i,
    handler: ({ on }) => {
      document.documentElement.classList.toggle('ion-palette-dark', !!on);
      return { ok: true, dark_mode: !!on };
    },
  },
];
