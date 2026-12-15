import { Component } from '@angular/core';
import { LOCAL_MODELS, WAKE_WORD, type AppSettings } from '../davoice/config';
import { END_OF_SPEECH_CHOICES, FOLLOW_UP_CHOICES } from '../davoice/conversation/settings';
import { LANGUAGES } from '../davoice/languages';
import { isAndroid } from '../davoice/plugins';
import { Voice2VoiceService } from '../davoice/voice2voice.service';

@Component({ selector: 'app-settings', templateUrl: 'settings.page.html', standalone: false })
export class SettingsPage {
  readonly languages = LANGUAGES;
  readonly models = LOCAL_MODELS;
  readonly endOfSpeech = END_OF_SPEECH_CHOICES;
  readonly followUp = FOLLOW_UP_CHOICES;
  readonly wakeWordLabel = WAKE_WORD.label;
  readonly isAndroid = isAndroid;

  constructor(public voice: Voice2VoiceService) {}

  get settings(): AppSettings { return this.voice.settings; }

  /** The language and the language model are loaded at start: changing them stops the conversation. */
  async restart(change: Partial<AppSettings>): Promise<void> {
    if (this.voice.state$.value.running !== 'off') await this.voice.stop();
    await this.voice.save(change);
  }

  conversation(change: { interrupt?: boolean; wakeWord?: boolean }): void {
    void this.voice.save({ conversation: { ...this.settings.conversation, ...change } });
  }

  stopWord(on: boolean): void {
    const c = this.settings.conversation;
    void this.voice.save({ conversation: { ...c, wakeWordMode: { ...c.wakeWordMode, stopWord: on } } });
  }

  endOfSpeechMs(ms: number): void {
    const c = this.settings.conversation;
    void this.voice.save({ conversation: { ...c, wakeWordMode: { ...c.wakeWordMode, endOfSpeechMs: ms }, freeMode: { ...c.freeMode, endOfSpeechMs: ms } } });
  }

  followUpMs(ms: number): void {
    const c = this.settings.conversation;
    void this.voice.save({ conversation: { ...c, wakeWordMode: { ...c.wakeWordMode, followUpMs: ms } } });
  }
}
