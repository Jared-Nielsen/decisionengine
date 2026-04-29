// =============================================================================
// PRISM Voice Tour
// -----------------------------------------------------------------------------
// Per-lens guided walkthrough. A page registers an ordered list of
// VoiceTourStep entries (selector + title + narration) and the provider walks
// each step in sequence, applying a transient amber spotlight outline to the
// matched element while ElevenLabs narrates. Movement to the next step is
// driven by the audio `ended` promise, with a soft 10s fallback in case the
// API key is missing or the synth call is blocked.
//
// Adoption pattern:
//   const button = useVoiceTourSteps([
//     { selector: '[data-voice-tour="overview"]', title: '...', narration: '...' },
//     ...
//   ]);
//   // render `button` inside the page header
//
// The provider is mounted once at the PrismLayout level and renders a single
// floating <VoiceTourOverlay/> alongside it.
// =============================================================================
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { speak, type SpeakHandle } from '../../../lib/elevenlabs';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VoiceTourStep {
  /** CSS selector resolving to the viz container (eg `[data-voice-tour="margin-gauge"]`). */
  selector: string;
  /** Short label shown in the floating overlay header. */
  title: string;
  /** 2-3 sentences explaining the viz's purpose. Spoken via ElevenLabs. */
  narration: string;
}

interface VoiceTourContextValue {
  isActive: boolean;
  steps: VoiceTourStep[];
  currentStepIndex: number;
  start(steps: VoiceTourStep[]): void;
  stop(): void;
  next(): void;
  previous(): void;
}

const Ctx = createContext<VoiceTourContextValue | null>(null);

// Hard safety net — fires only if both `done.then` and `done.catch` never
// resolve (e.g. the audio element is GC'd before any event fires). Must be
// long enough to never cut off real narration (a 3-sentence ElevenLabs
// readback runs ~12-18s).
const STEP_SAFETY_NET_MS = 60_000;
// Brief pause after a *failed* synth so the user can read the overlay text
// before we advance.
const STEP_FAILED_READ_MS = 5_000;
// Tail-pad after audio ends before advancing — gives a beat between steps.
const POST_AUDIO_PAD_MS = 1_000;

// ─── Provider ─────────────────────────────────────────────────────────────────

export function VoiceTourProvider({ children }: { children: ReactNode }) {
  const [steps, setSteps] = useState<VoiceTourStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);

  // Mutable refs for the active speak() handle and pending advance timer so
  // stop() / next() / previous() can interrupt cleanly.
  const handleRef = useRef<SpeakHandle | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const spotlightRef = useRef<HTMLElement | null>(null);
  // Generation token — every state change to the active step bumps this so
  // any in-flight async tasks belonging to a stale step are ignored.
  const genRef = useRef<number>(0);

  const isActive = currentStepIndex >= 0 && currentStepIndex < steps.length;

  // ----- Spotlight + audio orchestration --------------------------------------

  const clearSpotlight = useCallback(() => {
    if (spotlightRef.current) {
      spotlightRef.current.classList.remove('prism-voice-spotlight');
      spotlightRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (handleRef.current) {
      try {
        handleRef.current.stop();
      } catch {
        /* swallow */
      }
      handleRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  // Run the side-effects for the active step whenever the index changes.
  useEffect(() => {
    if (!isActive) return;

    const myGen = ++genRef.current;
    const step = steps[currentStepIndex];

    // 1. Spotlight resolution
    clearSpotlight();
    const el = document.querySelector<HTMLElement>(step.selector);
    if (el) {
      el.classList.add('prism-voice-spotlight');
      spotlightRef.current = el;
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        /* swallow — happens in legacy environments */
      }
    }

    // 2. Narration
    stopAudio();

    const advanceIfStillActive = () => {
      if (genRef.current !== myGen) return;
      // Use functional update so we always see the freshest steps length.
      setCurrentStepIndex((i) => {
        if (i < 0) return i;
        const nextI = i + 1;
        return nextI;
      });
    };

    let advanced = false;
    const advanceWithPad = () => {
      if (advanced || genRef.current !== myGen) return;
      advanced = true;
      window.setTimeout(advanceIfStillActive, POST_AUDIO_PAD_MS);
    };

    try {
      const handle = speak(step.narration);
      handleRef.current = handle;
      handle.done
        .then(() => {
          if (genRef.current !== myGen) return;
          // Audio finished cleanly — advance on the natural ended event.
          advanceWithPad();
        })
        .catch(() => {
          // Synthesis or playback failed — give the user a few seconds to
          // read the overlay narration before moving on.
          if (genRef.current !== myGen) return;
          // eslint-disable-next-line no-console
          console.warn('[voice-tour] narration failed; advancing after read pause.');
          window.setTimeout(() => {
            if (genRef.current !== myGen) return;
            advanceWithPad();
          }, STEP_FAILED_READ_MS);
        });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('[voice-tour] speak() threw:', err);
      window.setTimeout(() => {
        if (genRef.current !== myGen) return;
        advanceWithPad();
      }, STEP_FAILED_READ_MS);
    }

    // Hard safety net — only fires if neither audio events nor the failure
    // path resolve. Long enough to never truncate real narration.
    fallbackTimerRef.current = window.setTimeout(() => {
      if (genRef.current !== myGen) return;
      advanceWithPad();
    }, STEP_SAFETY_NET_MS);

    return () => {
      // Note: don't bump genRef here — the next render's effect will do that.
      stopAudio();
      clearSpotlight();
    };
  }, [currentStepIndex, isActive, steps, clearSpotlight, stopAudio]);

  // Auto-stop when we walk off the end.
  useEffect(() => {
    if (currentStepIndex >= steps.length && currentStepIndex !== -1) {
      // Walked past the last step — stop cleanly.
      genRef.current += 1;
      stopAudio();
      clearSpotlight();
      setCurrentStepIndex(-1);
      setSteps([]);
    }
  }, [currentStepIndex, steps.length, stopAudio, clearSpotlight]);

  // ----- Public API -----------------------------------------------------------

  const start = useCallback(
    (next: VoiceTourStep[]) => {
      genRef.current += 1;
      stopAudio();
      clearSpotlight();
      setSteps(next);
      setCurrentStepIndex(next.length > 0 ? 0 : -1);
    },
    [stopAudio, clearSpotlight],
  );

  const stop = useCallback(() => {
    genRef.current += 1;
    stopAudio();
    clearSpotlight();
    setCurrentStepIndex(-1);
    setSteps([]);
  }, [stopAudio, clearSpotlight]);

  const next = useCallback(() => {
    setCurrentStepIndex((i) => (i < 0 ? i : i + 1));
  }, []);

  const previous = useCallback(() => {
    setCurrentStepIndex((i) => (i <= 0 ? i : i - 1));
  }, []);

  // Tear-down on unmount.
  useEffect(() => {
    return () => {
      stopAudio();
      clearSpotlight();
    };
  }, [stopAudio, clearSpotlight]);

  const value = useMemo<VoiceTourContextValue>(
    () => ({
      isActive,
      steps,
      currentStepIndex: isActive ? currentStepIndex : -1,
      start,
      stop,
      next,
      previous,
    }),
    [isActive, steps, currentStepIndex, start, stop, next, previous],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useVoiceTour(): VoiceTourContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useVoiceTour must be used inside <VoiceTourProvider>');
  return ctx;
}
