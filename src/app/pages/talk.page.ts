import { Component, ViewChild } from '@angular/core';
import { AlertController, IonContent } from '@ionic/angular/lazy';
import { WAKE_WORD } from '../davoice/config';
import { Voice2VoiceService, type VoiceState } from '../davoice/voice2voice.service';

@Component({ selector: 'app-talk', templateUrl: 'talk.page.html', standalone: false })
export class TalkPage {
  @ViewChild(IonContent) private content?: IonContent;
  readonly state$ = this.voice.state$;

  constructor(public voice: Voice2VoiceService, private alerts: AlertController) {
    voice.confirmTool = (name, args) => this.confirm(name, args);
    this.state$.subscribe(() => setTimeout(() => void this.content?.scrollToBottom(0)));   // the newest words stay in view
  }

  hint(s: VoiceState): string {
    if (s.status) return s.status;
    if (s.running !== 'on') return 'Tap Start. The models are downloaded the first time.';
    if (s.phase === 'asleep') return `Say “${WAKE_WORD.label}” or tap Talk`;
    if (s.phase === 'busy') return 'Answering… tap to interrupt';
    return 'Listening…';
  }

  private async confirm(name: string, args: any): Promise<boolean> {
    const alert = await this.alerts.create({
      header: 'Allow this?',
      message: `${name} ${JSON.stringify(args)}`,
      buttons: [{ text: 'No', role: 'cancel' }, { text: 'Yes', role: 'confirm' }],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === 'confirm';
  }
}
