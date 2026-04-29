// =============================================================================
// VoiceTourButton
// -----------------------------------------------------------------------------
// Tiny "▶ Voice tour" button that kicks off the provider with a list of steps.
// Designed to live in the page header (or just below it) on each lens page.
// =============================================================================
import { Headphones, Square } from 'lucide-react';
import { useVoiceTour, type VoiceTourStep } from './VoiceTourContext';

interface VoiceTourButtonProps {
  steps: VoiceTourStep[];
  /** Optional override for the trigger label. */
  label?: string;
  className?: string;
}

export function VoiceTourButton({ steps, label = 'Voice tour', className }: VoiceTourButtonProps) {
  const { start, stop, isActive } = useVoiceTour();

  if (isActive) {
    return (
      <button
        type="button"
        onClick={stop}
        aria-label="Stop voice tour"
        title="Stop voice tour"
        className={[
          'inline-flex flex-shrink-0 items-center gap-1.5 rounded-md border border-rose-400/50 bg-rose-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-rose-200 transition hover:bg-rose-400/20',
          className ?? '',
        ].join(' ')}
      >
        <Square className="h-3.5 w-3.5" />
        Stop tour
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => start(steps)}
      aria-label={label}
      title={`${label} (${steps.length} step${steps.length === 1 ? '' : 's'})`}
      className={[
        'inline-flex flex-shrink-0 items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-amber-200 transition hover:bg-amber-400/20',
        className ?? '',
      ].join(' ')}
    >
      <Headphones className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

/**
 * Convenience hook: returns a ready-to-render button bound to the supplied
 * step list. Lens pages can drop this straight into their header.
 */
export function useVoiceTourSteps(steps: VoiceTourStep[]): JSX.Element {
  return <VoiceTourButton steps={steps} />;
}
