import type { ModelFile } from './types';

// The languages of this example. Each one downloads its voices the first time it is used.

const BASE = 'https://pub-27f94b1602c647ab95a601086cf52820.r2.dev/language-packs';

export interface LanguagePack {
  /** The voices. */
  voices: ModelFile;
  /** The instructions the language model gets. Change them for your app. */
  systemPrompt: string;
  greeting: string;
}

export interface Language {
  /** The speech recognition language. */
  locale: string;
  label: string;
  pack: string;
}

export const LANGUAGES: Language[] = [
  { locale: 'en-US', label: 'English', pack: 'en' },
  { locale: 'es-CL', label: 'Español (Chile)', pack: 'es' },
  { locale: 'es-MX', label: 'Español (México)', pack: 'es' },
  { locale: 'es-ES', label: 'Español (España)', pack: 'es' },
  { locale: 'es-US', label: 'Español (Estados Unidos)', pack: 'es' },
  { locale: 'pt-BR', label: 'Português (Brasil)', pack: 'pt-BR' },
  { locale: 'pt-PT', label: 'Português (Portugal)', pack: 'pt-PT' },
  { locale: 'fr-FR', label: 'Français', pack: 'fr' },
  { locale: 'it-IT', label: 'Italiano', pack: 'it' },
  { locale: 'de-DE', label: 'Deutsch', pack: 'de' },
  { locale: 'nl-NL', label: 'Nederlands', pack: 'nl' },
  { locale: 'sv-SE', label: 'Svenska', pack: 'sv' },
  { locale: 'da-DK', label: 'Dansk', pack: 'da' },
  { locale: 'el-GR', label: 'Ελληνικά', pack: 'el' },
];

export const PACKS: Record<string, LanguagePack> = {
  'en': {
    voices: { url: `${BASE}/model_ex2_rich_kate.dm`, file: 'model_ex2_rich_kate.dm', bytes: 144414736, sha256: 'b73b088a30cba3475c79c4f5ded82000835e7cf8ec390ceb0c9b5772e82fedb6' },
    systemPrompt: 'You are a helpful voice assistant. Answer in English, in one or two short sentences. Never use lists, markdown or emojis.',
    greeting: 'Hello! How can I help you?',
  },
  'pt-BR': {
    voices: { url: `${BASE}/model_ex2_portuguese_brv3.dm`, file: 'model_ex2_portuguese_brv3.dm', bytes: 144588816, sha256: '02ff046fe08919c0d355f5b493359202bf80ca4288d70dbc6805638cef927625' },
    systemPrompt: 'Você é um assistente de voz prestativo. Responda sempre em português do Brasil, em uma ou duas frases curtas. Não use listas, markdown nem emojis.',
    greeting: 'Olá! Como posso ajudar?',
  },
  'pt-PT': {
    voices: { url: `${BASE}/model_ex2_portuguese_pt1.dm`, file: 'model_ex2_portuguese_pt1.dm', bytes: 143882256, sha256: 'f579aa4f927f981141b1965917cccb04ce50cff7317db432fbb1141db6dd246c' },
    systemPrompt: 'És um assistente de voz prestável. Responde sempre em português de Portugal, numa ou duas frases curtas. Não uses listas, markdown nem emojis.',
    greeting: 'Olá! Em que posso ajudar?',
  },
  'de': {
    voices: { url: `${BASE}/model_ex2_german.dm`, file: 'model_ex2_german.dm', bytes: 143933456, sha256: 'ff6bac2d149b8c57cffa4fec1a10f5cf7a6d462d70616546fbe5f3dcadf59eb5' },
    systemPrompt: 'Du bist ein hilfreicher Sprachassistent. Antworte immer auf Deutsch, in ein oder zwei kurzen Sätzen. Keine Listen, kein Markdown, keine Emojis.',
    greeting: 'Hallo! Wie kann ich helfen?',
  },
  'es': {
    voices: { url: `${BASE}/model_ex2_spanish.dm`, file: 'model_ex2_spanish.dm', bytes: 144209936, sha256: 'ca68c00cf99c236489c582d17ac579156da099b9673ef1fcd5c1d6be7f8fb7f4' },
    systemPrompt: 'Eres un asistente de voz amable. Responde siempre en español, en una o dos frases cortas. No uses listas, markdown ni emojis.',
    greeting: '¡Hola! ¿En qué puedo ayudarte?',
  },
  'fr': {
    voices: { url: `${BASE}/model_ex2_french.dm`, file: 'model_ex2_french.dm', bytes: 144455696, sha256: '7c8044b4e52bb616926581034c670c82f559c97251fd3fc528b98f82df9b5be3' },
    systemPrompt: 'Tu es un assistant vocal serviable. Réponds toujours en français, en une ou deux phrases courtes. Pas de listes, de markdown ni d’emojis.',
    greeting: 'Bonjour ! Comment puis-je vous aider ?',
  },
  'it': {
    voices: { url: `${BASE}/model_ex2_italian.dm`, file: 'model_ex2_italian.dm', bytes: 144640016, sha256: 'd85ad7e70a8cad878551304b3d0030691efd17c84d4ab328c7781b19ba1d5bcf' },
    systemPrompt: 'Sei un assistente vocale disponibile. Rispondi sempre in italiano, in una o due frasi brevi. Niente elenchi, markdown o emoji.',
    greeting: 'Ciao! Come posso aiutarti?',
  },
  'nl': {
    voices: { url: `${BASE}/model_ex2_dutch.dm`, file: 'model_ex2_dutch.dm', bytes: 145162256, sha256: 'f458be7c665f9e4ab0ed85adb633241c558a08f744f0d46fdb81479daca4bf1c' },
    systemPrompt: 'Je bent een behulpzame spraakassistent. Antwoord altijd in het Nederlands, in een of twee korte zinnen. Geen lijsten, markdown of emoji.',
    greeting: 'Hallo! Waarmee kan ik helpen?',
  },
  'da': {
    voices: { url: `${BASE}/model_v1_danish.dm`, file: 'model_v1_danish.dm', bytes: 135536656, sha256: '4e79a232d1659a6349808a9b130e230a5f658b876d311d0510e5de8e6b80ae42' },
    systemPrompt: 'Du er en hjælpsom stemmeassistent. Svar altid på dansk, i en eller to korte sætninger. Ingen lister, markdown eller emojis.',
    greeting: 'Hej! Hvad kan jeg hjælpe med?',
  },
  'sv': {
    voices: { url: `${BASE}/model_v1_swedish.dm`, file: 'model_v1_swedish.dm', bytes: 137052176, sha256: 'e6e6dfcc4b721decf7666d3716e152ecce52ee698e0dc4385b518254e494a58f' },
    systemPrompt: 'Du är en hjälpsam röstassistent. Svara alltid på svenska, i en eller två korta meningar. Inga listor, ingen markdown, inga emojier.',
    greeting: 'Hej! Vad kan jag hjälpa till med?',
  },
  'el': {
    voices: { url: `${BASE}/model_v1_greek.dm`, file: 'model_v1_greek.dm', bytes: 128225296, sha256: 'd00e0769c24609804dc7b2c8215b36270e08b7fd34cfe011a29a35c60269178c' },
    systemPrompt: 'Είσαι ένας εξυπηρετικός φωνητικός βοηθός. Απάντα πάντα στα ελληνικά, με μία ή δύο σύντομες προτάσεις. Χωρίς λίστες, markdown ή emoji.',
    greeting: 'Γεια σας! Πώς μπορώ να βοηθήσω;',
  },
};

export function languageOf(locale: string): Language {
  return LANGUAGES.find((l) => l.locale === locale) || LANGUAGES[0];
}

export function packOf(locale: string): LanguagePack {
  return PACKS[languageOf(locale).pack];
}
