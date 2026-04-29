/**
 * Environment-variable plumbing for the in-browser Anthropic + ElevenLabs clients.
 *
 * SECURITY NOTE — DEV MODE ONLY
 * -----------------------------
 * This is a Vite + React SPA with no backend. Any `VITE_*` env var is inlined
 * into the production bundle by Vite at build time, which means the API keys
 * declared here are visible to anyone who opens the page (curl + grep on the
 * shipped JS will surface them). That is acceptable for the current
 * "developer/demo workstation" usage of PRISM but MUST be replaced with a
 * proxy/edge function before any external deployment. We surface a console
 * warning at runtime (see `bootEnvWarning`) so the exposure is not silent.
 *
 * Resolution order (first non-empty wins):
 *   Anthropic:   VITE_ANTHROPIC_API_KEY → VITE_CLAUDE_API_KEY
 *   ElevenLabs:  VITE_ELEVENLABS_API_KEY
 */

// Vite injects `import.meta.env` at build time. The cast keeps TS happy even
// in test contexts where the typed `ImportMetaEnv` shape may not declare these
// optional keys.
const env = (import.meta.env ?? {}) as Record<string, string | undefined>;

function firstNonEmpty(...candidates: Array<string | undefined>): string {
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim().length > 0) return c.trim();
  }
  return '';
}

export const ANTHROPIC_API_KEY = firstNonEmpty(
  env.VITE_ANTHROPIC_API_KEY,
  env.VITE_CLAUDE_API_KEY,
);

export const ELEVENLABS_API_KEY = firstNonEmpty(env.VITE_ELEVENLABS_API_KEY);

export function hasAnthropic(): boolean {
  return ANTHROPIC_API_KEY.length > 0;
}

export function hasElevenLabs(): boolean {
  return ELEVENLABS_API_KEY.length > 0;
}

let warned = false;
/**
 * Emits a one-shot console banner at app boot describing key status. Always
 * loud about the dev-mode key exposure when at least one key is present.
 */
export function bootEnvWarning(): void {
  if (warned) return;
  warned = true;
  if (typeof console === 'undefined') return;

  const anth = hasAnthropic();
  const eleven = hasElevenLabs();

  if (!anth && !eleven) {
    console.warn(
      '[PRISM Copilot] No API keys detected. Set VITE_ANTHROPIC_API_KEY ' +
        '(or VITE_CLAUDE_API_KEY) and VITE_ELEVENLABS_API_KEY in .env to ' +
        'enable the GenAI Copilot and voice readback.',
    );
    return;
  }

  if (!anth) {
    console.warn(
      '[PRISM Copilot] Anthropic key missing — chat will be disabled. ' +
        'Set VITE_ANTHROPIC_API_KEY or VITE_CLAUDE_API_KEY in .env.',
    );
  }
  if (!eleven) {
    console.warn(
      '[PRISM Copilot] ElevenLabs key missing — voice readback will be disabled. ' +
        'Set VITE_ELEVENLABS_API_KEY in .env.',
    );
  }
  console.warn(
    '[PRISM Copilot] DEV MODE: API keys are bundled into the client and are ' +
      'visible to anyone who loads this page. Do NOT deploy this build to an ' +
      'untrusted audience — move the keys behind a server proxy first.',
  );
}
