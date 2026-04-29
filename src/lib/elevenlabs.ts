/**
 * Browser-side ElevenLabs TTS client.
 *
 * Same dev-mode caveat as claude.ts — the key is bundled into the page.
 * Calls hit api.elevenlabs.io directly from the browser.
 *
 * Default voice: `EXAVITQu4vr4xnSDxMaL` (Bella).
 * Default model: `eleven_turbo_v2_5` — low-latency, good for short readbacks.
 */

import { ELEVENLABS_API_KEY } from './env';

const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

export const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Bella
export const DEFAULT_MODEL_ID = 'eleven_turbo_v2_5';

export interface SpeakOptions {
  voiceId?: string;
  modelId?: string;
  /** Pre-existing AbortSignal for cancellation. */
  signal?: AbortSignal;
}

/**
 * Low-level: synthesizes `text` and returns the raw audio Blob (mp3).
 */
export async function synthesize(
  text: string,
  voiceId: string = DEFAULT_VOICE_ID,
  modelId: string = DEFAULT_MODEL_ID,
  signal?: AbortSignal,
): Promise<Blob> {
  if (!ELEVENLABS_API_KEY) {
    throw new Error(
      'ElevenLabs API key is not configured. Set VITE_ELEVENLABS_API_KEY in .env.',
    );
  }
  if (!text || text.trim().length === 0) {
    throw new Error('Cannot synthesize empty text.');
  }

  const url = `${ELEVENLABS_BASE}/text-to-speech/${encodeURIComponent(
    voiceId,
  )}/stream?output_format=mp3_44100_128`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': ELEVENLABS_API_KEY,
      'content-type': 'application/json',
      accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
    }),
    signal,
  });

  if (!resp.ok) {
    let detail = '';
    try {
      detail = await resp.text();
    } catch {
      /* swallow */
    }
    throw new Error(
      `ElevenLabs error ${resp.status}${detail ? `: ${detail.slice(0, 300)}` : ''}`,
    );
  }

  return await resp.blob();
}

/**
 * High-level: synthesize, then play in an `Audio` element. Resolves on
 * `ended`, rejects on error or abort.
 *
 * Returns a function that can be called to stop playback early — useful for
 * a "stop speaking" button in the UI.
 */
export interface SpeakHandle {
  /** Resolves when playback finishes (or is cancelled cleanly). */
  done: Promise<void>;
  /** Stop playback immediately. Resolves `done`. */
  stop(): void;
}

export function speak(text: string, opts: SpeakOptions = {}): SpeakHandle {
  // No ElevenLabs key → fall back to the browser Web Speech API so the
  // voice-tour and copilot still narrate (rather than silently waiting on the
  // 10s safety timer per step).
  if (!ELEVENLABS_API_KEY) {
    return speakWebSpeech(text, opts.signal);
  }

  let cleanup: () => void = () => {};
  let resolved = false;

  const done = new Promise<void>((resolve, reject) => {
    let blobUrl: string | null = null;
    let audio: HTMLAudioElement | null = null;

    const finish = (err?: unknown) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      if (audio) {
        try {
          audio.pause();
        } catch {
          /* noop */
        }
        audio = null;
      }
      if (blobUrl) {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch {
          /* noop */
        }
        blobUrl = null;
      }
      if (err) reject(err);
      else resolve();
    };

    cleanup = () => finish();

    synthesize(text, opts.voiceId, opts.modelId, opts.signal)
      .then((blob) => {
        if (resolved) return;
        blobUrl = URL.createObjectURL(blob);
        audio = new Audio(blobUrl);
        audio.addEventListener('ended', () => finish());
        audio.addEventListener('error', () =>
          finish(new Error('Audio playback failed.')),
        );
        if (opts.signal) {
          opts.signal.addEventListener('abort', () => finish(), { once: true });
        }
        audio.play().catch((err) => finish(err));
      })
      .catch((err) => finish(err));
  });

  return {
    done,
    stop: () => cleanup(),
  };
}

function speakWebSpeech(text: string, signal?: AbortSignal): SpeakHandle {
  let resolved = false;
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  const finish = () => {
    if (resolved) return;
    resolved = true;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* noop */
    }
    resolveDone();
  };

  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    !text ||
    text.trim().length === 0
  ) {
    // No synth available — resolve immediately so the caller falls through
    // to its own fallback timer.
    Promise.resolve().then(finish);
    return { done, stop: finish };
  }

  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05;
    u.pitch = 1.0;
    u.onend = finish;
    u.onerror = finish;
    if (signal) {
      signal.addEventListener('abort', finish, { once: true });
    }
    window.speechSynthesis.speak(u);
  } catch {
    Promise.resolve().then(finish);
  }

  return { done, stop: finish };
}
