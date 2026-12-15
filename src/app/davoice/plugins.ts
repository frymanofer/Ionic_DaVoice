// The three DaVoice plugins. Cordova adds them to `window` when the app is ready.

export interface DaVoicePlugins { speech: any; wakeWord: any; llm: any; }

let ready: Promise<DaVoicePlugins> | null = null;

export function plugins(): Promise<DaVoicePlugins> {
  if (!ready) {
    ready = new Promise((resolve, reject) => {
      if (!(window as any).cordova) {
        ready = null;
        reject(new Error('This example runs in the Android or iOS app, not in a browser.'));
        return;
      }
      document.addEventListener('deviceready', () => {
        const w = window as any;
        resolve({ speech: w.DaVoiceSpeech, wakeWord: w.DaVoiceWakeWord, llm: w.DaVoiceLLM });
      }, { once: true });
    });
  }
  return ready;
}

export const isAndroid = /android/i.test(navigator.userAgent);

export function errorText(error: unknown): string {
  return String((error as any)?.message ?? error);
}
