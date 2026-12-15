# DaVoice voice to voice for Ionic

An Ionic (Angular + Cordova) example for Android and iOS: say the wake word, ask something, and hear the answer.

- **Wake word** ("Hey DaVoice"): [`cordova-wake-word`](https://www.npmjs.com/package/cordova-wake-word)
- **Speech to text and text to speech**: [`cordova-speech`](https://www.npmjs.com/package/cordova-speech)
- **The answer**, a setting: your own server, or a language model on the phone:
  [`cordova-voice2voice`](https://www.npmjs.com/package/cordova-voice2voice)

## Run it

You need Node.js 22.22.3 or newer, and Android Studio with JDK 17 and Gradle (Android) or Xcode and CocoaPods (iOS). Use a
real phone: Android 8 or newer (arm64), or iOS 15.1 or newer. The plugins do not run in a browser.

```bash
npm install
npm run build          # creates src/app/local.config.ts the first time

npx cordova platform add android
npm run android

npx cordova platform add ios
npm run ios
```

A demo license key for this example is included. It works only with this app id (`io.davoice.ionic.example`), until March 15,
2027. **For your own app:** set your app id in `config.xml` (`<widget id="...">`), ask info@davoice.io for a key for that id, and
put it in `src/app/local.config.ts` (`DAVOICE_LICENSE`; git ignores this file).

The first start downloads the voices (about 144 MB) and, for the model on the phone, the language model.

## Spanish

Choose the language in **Settings → Language**, or set the default in `loadSettings()` in
[src/app/davoice/config.ts](src/app/davoice/config.ts): `locale: saved.locale || 'es-CL'`.

### Speech to text (what the user says)

| `locale` | Spanish of |
|---|---|
| `es-CL` | Chile |
| `es-MX` | Mexico |
| `es-ES` | Spain |
| `es-US` | United States |

Another one, for example `es-AR`, `es-CO` or `es-PE`: add a line to `LANGUAGES` in
[src/app/davoice/languages.ts](src/app/davoice/languages.ts):

```ts
{ locale: 'es-AR', label: 'Español (Argentina)', pack: 'es' },
```

Speech recognition uses the phone's own recognizer. If a language is not installed for offline use, it uses the phone maker's
cloud (Google or Apple), and the audio goes there. To see what works offline on a phone:

```js
await DaVoiceSpeech.getOnDeviceLanguages();   // installed, supportedOnDevice, cloudFallback...
```

If `es-CL` is not offline on a phone, try `es-US`, `es-MX` or `es-ES`. On Android, offline languages are installed in the
settings of the phone's speech recognition app (for example Google → Settings → Voice → Offline speech recognition; the
name changes between phones).

### Text to speech (the voices)

One Spanish package works with every `es-…` locale, always offline: `pack: 'es'` (`model_ex2_spanish.dm`). Its voices are
**Elaine, Hanna, Kate, Matthew, Otto, Rich and Viki**. Choose one in **Settings → Voice** (after the first Start) or in code:

```js
await DaVoiceSpeech.getAllVoices();
await DaVoiceSpeech.changeVoice('Elaine');
await DaVoiceSpeech.speak('¡Hola! ¿En qué puedo ayudarte?');
```

The voices speak general Spanish, not a Chilean accent. To use a voice of your own, clone it from a recording of about 10
seconds (with that person's permission). Download `embedder_es.dm` first, from the same address as the voices:

```js
const { documentDirectory } = await DaVoiceSpeech.files.paths();
await DaVoiceSpeech.files.mkdir(`${documentDirectory}/voices`);
const clone = await DaVoiceSpeech.createVoiceClone('/path/recording.wav', `${documentDirectory}/voices/Maria.emd`,
  `${documentDirectory}/embedder_es.dm`);
await DaVoiceSpeech.setExternalVoicesPath(`${documentDirectory}/voices`);
await DaVoiceSpeech.changeVoice(clone.voice);
```

## Who answers

**Settings → Language model → Runs on**

- **My own server:** the app sends `POST {"messages": [{"role", "content"}]}` to your address and speaks the `{"text": "..."}`
  it gets back. [server/server.mjs](server/server.mjs) is a small example that passes the conversation to a service with an
  OpenAI-compatible API and keeps the API key on the server. Use this when the answers must be right.
- **This phone:** works without internet after the download. The two models offered here are **general demo models, not trained for
  your app**: they can make up facts. For an offline assistant for your own use case, contact info@davoice.io.

The instructions for the model are `systemPrompt` in [src/app/davoice/languages.ts](src/app/davoice/languages.ts). With the
model on the phone, the assistant can also run functions of your app: see [src/app/davoice/tools.ts](src/app/davoice/tools.ts).

## Change it

| What | Where |
|---|---|
| Wake word, models, default settings | `src/app/davoice/config.ts` |
| Languages, voices, instructions, greeting | `src/app/davoice/languages.ts` |
| Functions of your app | `src/app/davoice/tools.ts` |
| The voice pipeline (copy `src/app/davoice` into your own app) | `src/app/davoice/voice2voice.service.ts` |
| Screens | `src/app/pages` |

**Your own wake word:** put the `.dm` file from DaVoice in `src/assets/models` and set `WAKE_WORD` in `config.ts`. The plugin
needs the file's real path: `await DaVoiceSpeech.resolveAsset('assets/models/your_word.dm')`, as the service does.

**Interrupting:** the Interrupt button and, if turned on in the settings, the wake word stop an answer. On iOS the user can
also just talk over it.

## Add it to an existing Ionic Cordova app

```bash
npm uninstall web-wake-word web-wake-word-cpu-gpu-opt @ionic-native/speech-recognition
ionic cordova plugin rm cordova-plugin-speechrecognition

ionic cordova plugin add cordova-wake-word
ionic cordova plugin add cordova-speech
ionic cordova plugin add cordova-voice2voice    # only for the model on the phone
```

Add to `config.xml`:

```xml
<preference name="deployment-target" value="15.1" />
<preference name="android-minSdkVersion" value="26" />
```

Remove the old imports and providers, then copy `src/app/davoice`, `src/app/local.config.example.ts` (as `local.config.ts`) and
`src/assets/models` into your app. `src/app/pages/talk.page.ts` shows how to use the service. `src/index.html` must load
`cordova.js`; `ionic cordova run` adds it for you.

## Tested

2026-12-15, Samsung Galaxy S20 FE (Android 13): the whole conversation in English with real sound (wake word, speech to text,
the model on the phone, voice). In Spanish: the model on the phone and the voice; spoken Spanish was not confirmed on this phone,
which has no offline Spanish. iOS and the server mode have not been tested yet.

## License

The source code is MIT-licensed ([LICENSE](LICENSE)). The models and voices are covered by [MODEL_NOTICES.md](MODEL_NOTICES.md).
The demo language models have their own licenses (Qwen, Apache 2.0). Commercial use of the DaVoice plugins needs a DaVoice license.
