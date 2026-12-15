// iOS only: which microphone and speaker to use for each output (car, headphones, Bluetooth, phone).
// Used by speech recognition, the wake word and the voices.

export const AUDIO_ROUTING: any = {
  WakewordAEC: {
    regular: false,
    duringTTS: false,
  },
  // Fallback when no special port matches. Native adds A2DP for the primary
  // Apple HD-mic attempt and switches to ordinary HFP if HD verification fails.
  default: {
    category: 'playAndRecord',
    mode: 'default',
    options: [
      'mixWithOthers',
      'bluetoothHighQualityRecording',
      'allowAirPlay',
      'defaultToSpeaker',
    ],
    preferredInput: 'bluetoothHighQualityMic',
    forceFallback: 'none',
  },
  byOutputPort: {
    // 1. CarPlay: run in CarPlay
    carAudio: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'allowBluetooth',
        'allowBluetoothA2DP',
        'allowAirPlay',
        'overrideMutedMicrophoneInterruption',
      ],
      preferredInput: 'none', // use CarPlay mic
    },

    // 2. Built-in receiver (earpiece): force speaker so user hears responses
    builtInReceiver: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'allowBluetoothA2DP',
        'allowAirPlay',
        'defaultToSpeaker',
      ],
      preferredInput: 'builtInMic',
    },

    // ✅ NEW: when we’re already on built-in speaker, keep SAME config
    builtInSpeaker: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'allowBluetoothA2DP',
        'allowAirPlay',
        'defaultToSpeaker',
      ],
      preferredInput: 'builtInMic',
    },

    // 3. Bluetooth A2DP: try the HD headset mic; fall back to ordinary HFP.
    bluetoothA2DP: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'bluetoothHighQualityRecording',
        'allowAirPlay',
      ],
      preferredInput: 'bluetoothHighQualityMic',
      forceFallback: 'none',
    },

    // 4. Try to upgrade HFP to HD recording; if unavailable, use ordinary HFP.
    bluetoothHFP: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'bluetoothHighQualityRecording',
        'allowAirPlay',
      ],
      preferredInput: 'bluetoothHighQualityMic',
      forceFallback: 'none',
    },

    // 5. Wired headphones – play in ears, mic from phone
    headphones: {
      category: 'playAndRecord',
      mode: 'default',
      options: [
        'mixWithOthers',
        'allowBluetoothA2DP',
        'allowAirPlay',
      ],
      preferredInput: 'builtInMic',
    },
  },
  WhenPlayingAudio: {
    // Native clones the current hardware route and adds only duckOthers.
    onPlay: {
      options: ['duckOthers'],
    },

    // Native code notifies other audio and then restores the regular route.
    onFinishPlaying: {
      notifyOthers: true,
    },
  },
  STTDuckingConfig: {
    // Native clones the current hardware route and adds only duckOthers.
    onUnpause: {
      options: ['duckOthers'],
    },

    // When STT pauses and playback is also idle, notify and restore the route.
    onPause: {
      notifyOthers: true,
    },
  },
  wakeWordDuringTTS: {
    threshold: 0.9,
    buffer_cnt: 1,
  },
};
