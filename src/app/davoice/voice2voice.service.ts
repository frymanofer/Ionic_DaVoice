import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DAVOICE_LICENSE } from '../local.config';
import { AUDIO_ROUTING } from './audio-routing';
import { LocalChat, ServerChat, type Chat } from './chat';
import { LOCAL_MODELS, WAKE_WORD, loadSettings, saveSettings, type AppSettings } from './config';
import { noteSentSpeech, withoutCarriedOver } from './conversation/carryOver';
import { ConversationController, type ConversationPhase } from './conversation/controller';
import { silenceFor } from './conversation/endOfSpeech';
import { endOfSpeechMs, routingConfigForConversation } from './conversation/settings';
import { joinHeard, speakable, takeSentences } from './conversation/transcript';
import { dropWakePhrase } from './conversation/wakePhrase';
import { ensureModel } from './downloads';
import { languageOf, packOf } from './languages';
import { errorText, isAndroid, plugins } from './plugins';
import type { Turn } from './types';

export interface VoiceState {
  /** off: not started; loading: preparing the models; on: the conversation is running. */
  running: 'off' | 'loading' | 'on';
  /** asleep: waiting for the wake word or a tap; listening; busy: answering. */
  phase: ConversationPhase;
  /** What is being prepared, or why it stopped. */
  status: string;
  /** The user's words while they speak. */
  heard: string;
  turns: Turn[];
}

const INSTANCE = 'main';
const KEEP_TURNS = 6;

/**
 * Voice to voice: wake word -> speech recognition -> language model -> voice.
 *
 * Who has the microphone is decided by ConversationController (conversation/controller.ts); this service runs its
 * commands, sends each request to the chat engine (chat.ts) and speaks the answer sentence by sentence.
 */
@Injectable({ providedIn: 'root' })
export class Voice2VoiceService {
  readonly state$ = new BehaviorSubject<VoiceState>({ running: 'off', phase: 'off', status: '', heard: '', turns: [] });
  settings: AppSettings = loadSettings();

  /** Asked before a tool with requiresConfirmation runs. The talk page shows a dialog. */
  confirmTool: (toolName: string, args: any) => Promise<boolean> = async () => false;

  private speech: any;
  private wakeWord: any;
  private chat: Chat | null = null;
  private wakeWordListener: any = null;
  private session = 0;            // changes on start and stop: an old start gives up
  private answerId = 0;           // changes when an answer is interrupted: its sentences are dropped
  private busy = false;
  private heard = '';
  private spoken = '';            // what the assistant said in this answer (to tell its echo from the user)
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly conversation = new ConversationController({
    openMic: async (preFetchMs) => { this.clearHeard(); await this.speech.unPauseSpeechRecognition(-1, preFetchMs); },
    closeMic: async () => { this.clearHeard(); await this.speech.pauseSpeechRecognition(); },
    armWakeWord: () => this.wakeWord.resume({ instanceId: INSTANCE }),
    disarmWakeWord: () => this.wakeWord.pause({ instanceId: INSTANCE, stopMicrophone: false }),
    stopReply: async () => { this.answerId += 1; this.chat?.cancel(); await this.speech.stopSpeaking(); },
    onPhase: (phase) => this.update({ phase }),
    log: (message) => console.log(message),
  }, this.settings.conversation);

  constructor(private zone: NgZone) {}

  // ---------------------------------------------------------------- start and stop

  async start(): Promise<void> {
    if (this.state$.value.running !== 'off') return;
    const session = ++this.session;
    const status = (text: string) => { if (session === this.session) this.update({ status: text }); };
    const stillOn = () => { if (session !== this.session) throw new Error('Stopped.'); };
    this.update({ running: 'loading', status: 'Starting…', turns: [] });
    try {
      const s = this.settings;
      const pack = packOf(s.locale);
      await this.prepare();

      const voices = await ensureModel(pack.voices, (percent) => status(`Downloading the voices: ${percent}%`));
      stillOn();
      this.chat = s.llm === 'local'
        ? new LocalChat(LOCAL_MODELS.find((m) => m.id === s.localModel)!, pack.systemPrompt, s.locale, DAVOICE_LICENSE, (name, args) => this.confirmTool(name, args))
        : new ServerChat(s.serverUrl, pack.systemPrompt);
      await this.chat.load(status);
      stillOn();

      status('Opening the microphone…');
      await this.applyAudioRouting();
      await this.startWakeWord();
      stillOn();

      this.speech.onSpeechPartialResults = (e: any) => this.onHeard(e);
      this.speech.onSpeechResults = (e: any) => this.onHeard(e);
      this.speech.onSpeechError = (e: any) => console.log('[DaVoice] speech recognition', JSON.stringify(e?.error ?? e));
      await this.speech.initAll({ locale: s.locale, model: voices });
      this.saveVoices(await this.speech.getAllVoices());
      await this.useSavedVoice();
      await this.speech.pauseSpeechRecognition();
      stillOn();

      this.conversation.update(s.conversation);
      this.update({ running: 'on', status: '' });
      if (!s.conversation.wakeWord) {
        await this.say(pack.greeting);
        stillOn();
        await this.speech.unPauseSpeechRecognition(-1, 0);
      }
      this.conversation.enter();
    } catch (error) {
      if (session !== this.session) return;      // stop() was called
      await this.stop();
      this.update({ status: errorText(error) });
    }
  }

  /** Releases the microphone and the models. */
  async stop(): Promise<void> {
    this.session += 1;
    this.answerId += 1;
    this.conversation.leave(false);
    this.clearHeard();
    this.chat?.cancel();
    await this.conversation.idle();
    const run = async (action: () => any) => { try { await action(); } catch (e) { console.log('[DaVoice] stop:', errorText(e)); } };
    if (this.speech) {
      await run(() => this.speech.stopSpeaking());
      await run(() => this.wakeWordListener?.remove());
      this.wakeWordListener = null;
      await run(() => this.wakeWord.destroyAll());
      await run(() => this.speech.destroyAll());
    }
    await run(() => this.chat?.unload());
    this.chat = null;
    this.update({ running: 'off', phase: 'off', status: '', heard: '' });
  }

  /** The microphone button: starts listening, or stops the answer and listens. */
  tap(): void { this.conversation.tapToTalk(); }

  /** New settings. The conversation settings and the voice apply at once; the rest at the next start. */
  async save(change: Partial<AppSettings>): Promise<void> {
    const before = this.settings;
    this.settings = { ...before, ...change };
    saveSettings(this.settings);
    if (this.state$.value.running !== 'on') return;
    this.conversation.update(this.settings.conversation);
    if (before.conversation.interrupt !== this.settings.conversation.interrupt) await this.applyAudioRouting();
    if (before.voice !== this.settings.voice) await this.useSavedVoice();
  }

  // ---------------------------------------------------------------- one request

  /** Answers `text` as if the user had said it. */
  async ask(text: string): Promise<void> {
    if (this.busy || !this.chat || this.state$.value.running !== 'on') return;
    this.busy = true;
    const id = ++this.answerId;
    const session = this.session;
    const current = () => id === this.answerId && session === this.session;
    this.spoken = '';
    this.conversation.turnStarted();
    this.clearHeard();
    const history = this.state$.value.turns;
    const turn: Turn = { user: text, assistant: '', tools: [] };
    const show = () => this.update({ turns: [...history, { ...turn }] });
    show();

    let speaking: Promise<void> = Promise.resolve();
    let pending = '';
    const speak = (sentence: string) => {
      const clean = speakable(sentence);
      if (!clean) return;
      speaking = speaking.then(async () => {
        if (!current()) return;
        this.conversation.replySpeaking();
        await this.say(clean);
      }).catch((e) => console.log('[DaVoice] speak:', errorText(e)));
    };

    try {
      await this.speech.pauseSpeechRecognition();          // it must not hear the answer
      turn.tools = await this.chat.answer(history.slice(-KEEP_TURNS), text, (delta) => {
        if (!current()) return;
        turn.assistant += delta;
        show();
        const { sentences, rest } = takeSentences(pending + delta);
        pending = rest;
        sentences.forEach(speak);                           // each sentence is spoken as soon as it is complete
      });
      if (current()) speak(pending);
    } catch (error) {
      console.log('[DaVoice] answer:', errorText(error));
      if (current()) this.update({ status: errorText(error) });
    }
    await speaking;
    if (session === this.session) {
      turn.assistant = turn.assistant.trim();
      if (turn.assistant) show(); else this.update({ turns: history });   // nothing answered: not kept
    }
    this.busy = false;
    if (current()) {
      this.conversation.replyFinished(this.spoken);        // listen again, or back to the wake word
      await this.conversation.idle();
    }
  }

  private onHeard(event: any): void {
    const { phase } = this.conversation;
    if (phase === 'off' || phase === 'asleep') return;
    const text = withoutCarriedOver(String(event?.value?.[0] ?? ''));
    if (!text.trim()) return;
    if (this.busy) {
      // interrupt mode: words the assistant is not saying stop it and start the next request
      if (!this.conversation.heardWhileBusy(text, this.spoken)) return;
      this.heard = '';
    }
    this.conversation.userSpeech();
    this.heard = isAndroid ? joinHeard(this.heard, text) : text;   // iOS sends the whole sentence each time
    const request = this.request();
    this.update({ heard: request, status: '' });
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => this.sendHeard(), silenceFor(request, endOfSpeechMs(this.settings.conversation), languageOf(this.settings.locale).pack));
  }

  /** What was heard, without the wake phrase in front of it. */
  private request(): string {
    return this.settings.conversation.wakeWord ? dropWakePhrase(this.heard, WAKE_WORD.label) : this.heard.trim();
  }

  private sendHeard(): void {
    this.silenceTimer = null;
    if (this.busy) { this.silenceTimer = setTimeout(() => this.sendHeard(), 200); return; }   // the interrupted answer is still ending
    const request = this.request();
    if (!request) return;                                  // only the wake phrase so far
    noteSentSpeech(this.heard);
    void this.ask(request);
  }

  private clearHeard(): void {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.silenceTimer = null;
    this.heard = '';
    this.update({ heard: '' });
  }

  private async say(text: string): Promise<void> {
    this.spoken += `${this.spoken ? ' ' : ''}${text}`;
    await this.speech.speak(text);
  }

  // ---------------------------------------------------------------- parts

  /** License and microphone permission. */
  private async prepare(): Promise<void> {
    const p = await plugins();
    this.speech = p.speech;
    this.wakeWord = p.wakeWord;
    if (!(await this.speech.setLicense(DAVOICE_LICENSE))) {
      throw new Error('The DaVoice license is not valid for this app. Set it in src/app/local.config.ts.');
    }
    const permission = await this.speech.requestPermissions();
    if (permission.microphone !== 'granted') throw new Error('Allow the microphone for this app in the phone settings.');
  }

  /** The voices of the selected language. Known after its first start. */
  voices(): string[] {
    try { return JSON.parse(localStorage.getItem(this.voicesKey()) || '[]'); } catch { return []; }
  }

  private voicesKey(): string { return `davoice.voices.${languageOf(this.settings.locale).pack}`; }

  private saveVoices(names: string[]): void { localStorage.setItem(this.voicesKey(), JSON.stringify(names)); }

  private async useSavedVoice(): Promise<void> {
    const voices = this.voices();
    const voice = voices.includes(this.settings.voice) ? this.settings.voice : voices.includes('Rich') ? 'Rich' : voices[0];
    if (voice) await this.speech.changeVoice(voice);
  }

  private async startWakeWord(): Promise<void> {
    const { label, model, threshold, bufferCount } = WAKE_WORD;
    const modelName = await this.speech.resolveAsset(model);      // the file's real path on the phone
    await this.wakeWord.create({ instanceId: INSTANCE, modelName, threshold, bufferCount });
    const { licensed } = await this.wakeWord.setLicense({ instanceId: INSTANCE, license: DAVOICE_LICENSE });
    if (!licensed) throw new Error(`The DaVoice license is not valid for the wake word "${label}".`);
    this.wakeWordListener = await this.wakeWord.addListener('keywordDetected', (e: any) => {
      if (e.instanceId === INSTANCE) this.conversation.wakeWord();
    });
    await this.wakeWord.start({ instanceId: INSTANCE, threshold });
    await this.wakeWord.pause({ instanceId: INSTANCE, stopMicrophone: false });   // the conversation turns it on
  }

  /** iOS: the audio routing. Interrupting by talking needs its echo cancellation, so the recognizer does not hear the assistant. */
  private async applyAudioRouting(): Promise<void> {
    if (isAndroid) return;
    const config = routingConfigForConversation(AUDIO_ROUTING, this.settings.conversation);
    await this.wakeWord.setAudioRoutingConfig({ config });
    await this.speech.setAudioRoutingConfig(config);
  }

  private update(change: Partial<VoiceState>): void {
    this.zone.run(() => this.state$.next({ ...this.state$.value, ...change }));
  }
}
