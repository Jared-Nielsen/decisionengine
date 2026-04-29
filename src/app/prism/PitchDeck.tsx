import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, X } from 'lucide-react';
import { speak, type SpeakHandle } from '@/lib/elevenlabs';
import prismLogoLarge from '@/assets/brand/logoPrismTransparent.png';

// =============================================================================
// Slide definitions
// =============================================================================

interface Slide {
  title: string;
  subtitle: string;
  /** null = rendered hero component; string = iframe src */
  url: string | null;
  narration: string;
  accent: string;
}

const SLIDES: Slide[] = [
  {
    title: 'PRISM — Enterprise Value Optimizer',
    subtitle: 'Every Decision. Many Lenses.',
    url: null,
    accent: '#fbbf24',
    narration:
      "PRISM is Marathon Petroleum's Enterprise Value Optimizer — a unified decision platform that brings together stochastic optimization, real-time margin intelligence, and multi-site scheduling into a single source of truth. Every planner, operator, and executive acts on the same data, the same models, and the same recommendations. The result: fewer missed opportunities, faster decisions, and measurable margin capture at every level of the enterprise.",
  },
  {
    title: 'Mission Control',
    subtitle: 'One screen. Every lens. Wall-ready.',
    url: '/prism/mission-control',
    accent: '#22d3ee',
    narration:
      "Mission Control is PRISM's wall-ready command center, designed for the control room and the executive suite alike. It fuses satellite imagery, live margin signals, stochastic engine output, and digital twin telemetry into a single operating picture. Every KPI, every active alert, every ranked recommendation — visible at a glance, updated in real time. This is the view that starts every morning briefing.",
  },
  {
    title: 'Margin Intelligence',
    subtitle: 'Live attribution — ranked actions — dollar values.',
    url: '/prism/margin-intelligence?popout=1',
    accent: '#34d399',
    narration:
      "The Margin Intelligence lens delivers real-time margin attribution down to the unit level. Every gap between actual and optimal performance is quantified, ranked, and paired with a prescriptive action that carries both a dollar value and a confidence band. Operators no longer guess where value is leaking — PRISM shows exactly where, by how much, and what to do before the window closes.",
  },
  {
    title: 'Stochastic Optimizer',
    subtitle: '2-Stage crude purchase · CVaR-aware · 50 scenarios.',
    url: '/prism/stochastic-optimizer/crude-stochastic?popout=1',
    accent: '#a78bfa',
    narration:
      "At the core of PRISM is the Stochastic Optimizer — a suite of ten production-grade implementations spanning MILP, MINLP, Monte Carlo simulation, and reinforcement learning. The Two-Stage Stochastic Crude Purchase engine shown here optimizes first-stage cargo nominations simultaneously across fifty price, assay, and outage scenarios, with Conditional Value at Risk management built in. This is the mathematical engine that separates reactive planning from truly optimized decision-making.",
  },
  {
    title: 'Digital Twin & Closed-Loop Execution',
    subtitle: 'From optimizer target to APC setpoint — automatically.',
    url: '/prism/intelligence/digital-twin?popout=1',
    accent: '#fb923c',
    narration:
      "The Digital Twin closes the loop from prediction to action. A live, continuously-calibrated model of every processing unit drives closed-loop execution — translating optimizer targets into safe, validated setpoint moves through the Advanced Process Control layer. PRISM doesn't just recommend better decisions; it executes them. This is where the platform's full value is realized, and where the industry's traditional gap between planning and operations finally closes.",
  },
];

// =============================================================================
// PitchDeck
// =============================================================================

export function PitchDeck() {
  const [slide, setSlide] = useState(0);
  const speakRef = useRef<SpeakHandle | null>(null);

  const stopNarration = useCallback(() => {
    if (speakRef.current) {
      try {
        speakRef.current.stop();
      } catch {
        /* noop */
      }
      speakRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopNarration();
    try {
      document.exitFullscreen();
    } catch {
      /* noop */
    }
    window.close();
  }, [stopNarration]);

  // Request fullscreen on mount
  useEffect(() => {
    document.documentElement.requestFullscreen().catch(() => {
      /* user may deny */
    });
  }, []);

  // Narrate on slide change
  useEffect(() => {
    stopNarration();
    const handle = speak(SLIDES[slide].narration);
    speakRef.current = handle;
    return stopNarration;
  }, [slide, stopNarration]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(s + 1, SLIDES.length - 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(s - 1, 0));
      } else if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose]);

  const goTo = (i: number) => setSlide(i);
  const current = SLIDES[slide];

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-ink-950 text-slate-100">
      {/* Slide content */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {current.url === null ? (
          <HeroSlide />
        ) : (
          <iframe
            key={slide}
            src={current.url}
            title={current.title}
            className="h-full w-full border-0"
          />
        )}
      </div>

      {/* HUD bar */}
      <div className="relative z-50 flex flex-none items-center gap-4 border-t border-ink-800/80 bg-ink-950/95 px-6 py-3 backdrop-blur-sm">
        {/* Slide identity */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg border font-mono text-[11px] font-bold"
            style={{
              borderColor: `${current.accent}50`,
              background: `${current.accent}15`,
              color: current.accent,
            }}
          >
            {slide + 1}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold leading-tight text-white">
              {current.title}
            </div>
            <div className="truncate text-[11px] text-slate-400">{current.subtitle}</div>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === slide ? 28 : 8,
                background: i === slide ? current.accent : '#334155',
                opacity: i < slide ? 0.55 : 1,
              }}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-none items-center gap-2">
          <span
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border"
            style={{
              borderColor: `${current.accent}40`,
              background: `${current.accent}10`,
              color: current.accent,
            }}
            title="Voice narration active"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </span>

          <button
            type="button"
            onClick={() => goTo(Math.max(slide - 1, 0))}
            disabled={slide === 0}
            aria-label="Previous slide"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink-700 bg-ink-900/60 text-slate-300 transition enabled:hover:border-ink-600 enabled:hover:text-white disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goTo(Math.min(slide + 1, SLIDES.length - 1))}
            disabled={slide === SLIDES.length - 1}
            aria-label="Next slide"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink-700 bg-ink-900/60 text-slate-300 transition enabled:hover:border-ink-600 enabled:hover:text-white disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="End presentation"
            title="End presentation (Esc)"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-rose-400/40 bg-rose-400/10 text-rose-300 transition hover:bg-rose-400/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Hero slide (slide 1 — no iframe)
// =============================================================================

function HeroSlide() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-ink-950">
      {/* Radial amber glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 55%, rgba(251,191,36,0.14) 0%, transparent 70%)',
        }}
      />
      {/* Subtle grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(251,191,36,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.8) 1px, transparent 1px)',
          backgroundSize: '100px 100px',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-8 text-center">
        <img
          src={prismLogoLarge}
          alt="PRISM"
          className="mb-12 h-44 w-auto select-none lg:h-56"
          style={{ filter: 'drop-shadow(0 0 80px rgba(251,191,36,0.45))' }}
        />

        <span className="mb-6 inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
          Enterprise Value Optimizer
        </span>

        <h1 className="text-6xl font-semibold leading-tight tracking-tight text-white sm:text-7xl lg:text-8xl">
          Every <span className="text-amber-400">Decision</span>.
          <br />
          Many Lenses.
        </h1>

        <p className="mx-auto mt-8 max-w-3xl text-xl leading-relaxed text-slate-300 lg:text-2xl">
          Unified stochastic optimization, real-time margin intelligence, and multi-site
          scheduling — one platform, one source of truth.
        </p>

        <div className="mt-14 grid grid-cols-3 gap-8">
          {[
            { value: '$450M+', label: 'Value at stake', sub: 'annual margin opportunity' },
            { value: '14+', label: 'Intelligence lenses', sub: 'across 6 domains' },
            { value: '10', label: 'Optimization models', sub: 'MILP · MINLP · RL · MC' },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-amber-400/20 bg-amber-400/5 px-8 py-6 text-center"
            >
              <div className="font-mono text-5xl font-semibold text-amber-300">{s.value}</div>
              <div className="mt-2 text-sm font-semibold uppercase tracking-wider text-white">
                {s.label}
              </div>
              <div className="mt-1 text-xs text-slate-500">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
