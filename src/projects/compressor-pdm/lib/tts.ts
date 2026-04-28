/**
 * Voice alerts/reports.
 *
 * Default backend: browser Web Speech API (no key required, fully offline-friendly).
 * If `VITE_ELEVENLABS_API_KEY` and `VITE_ELEVENLABS_VOICE_ID` are set at build time,
 * the ElevenLabs backend is used instead.
 */

const elevenKey = import.meta.env.VITE_ELEVENLABS_API_KEY as string | undefined;
const elevenVoice = import.meta.env.VITE_ELEVENLABS_VOICE_ID as string | undefined;

export type TtsBackend = 'web-speech' | 'elevenlabs' | 'unavailable';

export function activeBackend(): TtsBackend {
  if (elevenKey && elevenVoice) return 'elevenlabs';
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) return 'web-speech';
  return 'unavailable';
}

export async function speak(text: string): Promise<void> {
  const backend = activeBackend();
  if (backend === 'elevenlabs') {
    await speakElevenLabs(text);
    return;
  }
  if (backend === 'web-speech') {
    speakWebSpeech(text);
    return;
  }
  // No-op when neither is available (e.g., SSR / tests).
}

function speakWebSpeech(text: string) {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.pitch = 1.0;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore
  }
}

async function speakElevenLabs(text: string) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${elevenVoice}`, {
    method: 'POST',
    headers: {
      'xi-api-key': elevenKey!,
      'content-type': 'application/json',
      accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: { stability: 0.5, similarity_boost: 0.7 },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs TTS failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onended = () => URL.revokeObjectURL(url);
  await audio.play();
}
