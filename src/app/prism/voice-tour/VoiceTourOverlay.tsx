// =============================================================================
// VoiceTourOverlay
// -----------------------------------------------------------------------------
// Mounted once at the layout level. Hidden when no tour is active. When a
// tour is running, displays the current step's title + narration text and
// Previous / Next / Stop controls in a floating card at the bottom-right.
// =============================================================================
import { ChevronLeft, ChevronRight, Square, Volume2 } from 'lucide-react';
import { useVoiceTour } from './VoiceTourContext';

export function VoiceTourOverlay() {
  const { isActive, steps, currentStepIndex, next, previous, stop } = useVoiceTour();

  if (!isActive) return null;

  const step = steps[currentStepIndex];
  const total = steps.length;
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === total - 1;

  return (
    <div
      role="region"
      aria-label="Voice tour controls"
      className="pointer-events-auto fixed bottom-5 right-5 z-[1200] w-[380px] max-w-[calc(100vw-2.5rem)] rounded-xl border border-amber-400/40 bg-ink-900/95 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.55)] backdrop-blur"
    >
      <header className="mb-2 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-md border border-amber-400/40 bg-amber-400/10 text-amber-300">
            <Volume2 className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200">
              Voice tour
            </div>
            <div className="truncate text-sm font-semibold text-white">{step.title}</div>
          </div>
        </div>
        <div className="flex flex-none items-center gap-2">
          <span className="rounded-full border border-ink-700 bg-ink-950/60 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            {currentStepIndex + 1} / {total}
          </span>
          <button
            type="button"
            onClick={stop}
            title="Stop tour"
            aria-label="Stop voice tour"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink-700 bg-ink-950/60 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-200">{step.narration}</p>

      <footer className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={previous}
          disabled={isFirst}
          className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/60 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition enabled:hover:border-amber-400/40 enabled:hover:text-amber-200 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <div className="flex flex-1 items-center justify-center gap-1.5 px-2">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${
                i < currentStepIndex
                  ? 'bg-amber-400/60'
                  : i === currentStepIndex
                  ? 'bg-amber-300'
                  : 'bg-ink-700'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={next}
          className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-200 transition hover:bg-amber-400/20"
        >
          {isLast ? 'Finish' : 'Next'}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </footer>
    </div>
  );
}
