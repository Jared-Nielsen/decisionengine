import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Captions,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MessageSquare,
  Volume2,
  X,
} from 'lucide-react';
import { speak, type SpeakHandle } from '@/lib/elevenlabs';
import prismLogoLarge from '@/assets/brand/logoPrismTransparent.png';

// =============================================================================
// Slide definitions  (8 slides · target 4m 15s)
// =============================================================================

interface Slide {
  shortTitle: string;   // carousel card label
  title: string;        // HUD label
  lens: string;         // lens / category badge
  subtitle: string;
  url: string | null;
  accent: string;
  estSecs: number;      // estimated narration seconds (for countdown)
  narration: string;
}

const SLIDES: Slide[] = [
  {
    shortTitle: 'PRISM',
    title: 'PRISM — Enterprise Value Optimizer',
    lens: 'Platform Overview',
    subtitle: 'Every Decision. Many Lenses.',
    url: null,
    accent: '#fbbf24',
    estSecs: 30,
    narration:
      "PRISM is Marathon Petroleum's Enterprise Value Optimizer — bringing together stochastic optimization, real-time margin intelligence, and multi-site scheduling into a single, unified decision platform. Every planner, operator, and executive sees the same synthesized data, runs against the same models, and receives the same ranked recommendations at the same moment. That coherence is what turns potential margin into realized margin, at every site, every shift.",
  },
  {
    shortTitle: 'Mission Control',
    title: 'Mission Control',
    lens: 'Command Surface',
    subtitle: 'One screen. Every lens. Wall-ready.',
    url: '/prism/mission-control',
    accent: '#22d3ee',
    estSecs: 28,
    narration:
      "Mission Control is PRISM's wall-ready operating room. Satellite imagery, synthesized margin signals, and stochastic optimizer outputs fuse into one integrated picture — built for the control room and the boardroom alike. Every KPI, every active alert, every prescriptive action is visible at a glance, fully traceable to source. This is the view that starts every morning briefing at every site.",
  },
  {
    shortTitle: 'Margin Intelligence',
    title: 'Margin Intelligence',
    lens: 'Margin Layer',
    subtitle: 'Live attribution — ranked actions — dollar values.',
    url: '/prism/margin-intelligence?popout=1',
    accent: '#34d399',
    estSecs: 28,
    narration:
      "Margin Intelligence shows exactly where value is being left on the table — attributed down to the individual unit, quantified in dollars, and paired with a specific prescription. Each recommendation carries a confidence band and an expected dollar value. Operators see precisely where margin is leaking, how much it costs per hour, and what action closes the gap — with no manual attribution required.",
  },
  {
    shortTitle: 'Stochastic Optimizer',
    title: 'Stochastic Optimizer',
    lens: 'Optimization Engine',
    subtitle: '2-Stage crude purchase · CVaR-aware · 50 scenarios.',
    url: '/prism/stochastic-optimizer/crude-stochastic?popout=1',
    accent: '#a78bfa',
    estSecs: 32,
    narration:
      "The Stochastic Optimizer is PRISM's mathematical core: ten production-grade implementations spanning MILP, MINLP, Monte Carlo simulation, and reinforcement learning. The Two-Stage Crude Purchase engine shown here optimizes cargo nominations across fifty simultaneous scenarios — varying price, assay quality, and unit outage — with Conditional Value at Risk built in. What you are seeing are live optimization runs against synthesized, representative refinery data — purpose-built to reflect real-world conditions without using proprietary production figures.",
  },
  {
    shortTitle: 'Digital Twin',
    title: 'Digital Twin & Closed-Loop Execution',
    lens: 'Execution Layer',
    subtitle: 'From optimizer target to APC setpoint — automatically.',
    url: '/prism/intelligence/digital-twin?popout=1',
    accent: '#fb923c',
    estSecs: 28,
    narration:
      "The Digital Twin closes the loop. A continuously-calibrated model of every processing unit translates optimizer targets directly into Advanced Process Control setpoint moves — automatically and safely. PRISM doesn't stop at the recommendation; it executes. Operators focus on exceptions while the system handles routine optimization cycles. This is where the traditional gap between planning and operations finally closes.",
  },
  {
    shortTitle: 'Data Foundation',
    title: 'Data Foundation',
    lens: 'Data Fabric',
    subtitle: 'Synthesized data fabric · PI · SAP · DRA · Logistics.',
    url: '/prism/data-foundation?popout=1',
    accent: '#60a5fa',
    estSecs: 30,
    narration:
      "Every PRISM decision traces directly to its source — through a unified data fabric connecting PI historian, SAP, DRA, and logistics and trading systems. The data shown here is synthesized to represent real-world refinery conditions without using proprietary figures. The integration architecture, lineage tracking, and source traceability are fully production-ready — in a live deployment this fabric would connect directly to your systems, with freshness indicators and full audit trails on every value.",
  },
  {
    shortTitle: 'Analytics & Reference',
    title: 'Analytics, KPIs & Reference Library',
    lens: 'Reference & Audit',
    subtitle: 'Every formula is published, auditable, and live.',
    url: '/prism/analytics?popout=1',
    accent: '#f472b6',
    estSecs: 28,
    narration:
      "Every KPI in PRISM has a published formula, a defined methodology, and a complete calculation path — accessible from the Reference panel on any page in the application. An analyst can trace any recommendation from raw source data, through the model, to the dollar value on screen. The formulas, data source definitions, and scoring logic are all first-class, auditable content — not documentation that lives outside the tool.",
  },
  {
    shortTitle: 'Intelligence Lenses',
    title: 'Intelligence Lenses',
    lens: 'Full Coverage',
    subtitle: '14+ lenses · 6 domains · one platform.',
    url: '/prism/stochastic-optimizer?popout=1',
    accent: '#4ade80',
    estSecs: 28,
    narration:
      "PRISM deploys fourteen specialized intelligence lenses across six domains — feedstock and crude, production optimization, asset performance, logistics, sustainability, and governance. Every lens runs on the same data fabric, the same optimization engine, and the same audit infrastructure. Scale one lens or scale all fourteen. The platform maintains coherence across sites, domains, and user roles without compromising depth or performance in any individual lens.",
  },
];

const TOTAL_EST_SECS = SLIDES.reduce((a, s) => a + s.estSecs, 0);

const QA_NARRATION =
  "Thank you for your time. PRISM represents a genuine step-change in how Marathon Petroleum's refining enterprise makes decisions — unified data, live optimization, and closed-loop execution at scale. We'd love to hear your questions.";

// Pages not featured in the deck — rotate live in the Q&A background.
interface BgPage { title: string; url: string; lens: string; }
const BG_PAGES: BgPage[] = [
  { title: 'Command Center',                   url: '/prism?popout=1',                                              lens: 'Command Surface' },
  { title: 'Satellite View Analyzer',          url: '/prism/satellite-view?popout=1',                              lens: 'Geospatial' },
  { title: 'Turnaround & Capex Scheduler',     url: '/prism/turnaround-capex?popout=1',                            lens: 'CapEx Planning' },
  { title: 'What-If Simulator',                url: '/prism/what-if?popout=1',                                     lens: 'Scenario Engine' },
  { title: 'Feedstock Intelligence',           url: '/prism/intelligence/feedstock-intelligence?popout=1',         lens: 'Supply & Feedstock' },
  { title: 'Crude Scheduling & Trading',       url: '/prism/intelligence/crude-scheduling?popout=1',               lens: 'Supply & Feedstock' },
  { title: 'Yield & Product Slate Maximizer',  url: '/prism/intelligence/yield-slate?popout=1',                    lens: 'Production Optimization' },
  { title: 'Energy & Carbon Intelligence',     url: '/prism/intelligence/energy-carbon?popout=1',                  lens: 'Production Optimization' },
  { title: 'Blending & Offsites',              url: '/prism/intelligence/blending-offsites?popout=1',              lens: 'Production Optimization' },
  { title: 'Asset Reliability & Maintenance',  url: '/prism/intelligence/asset-reliability?popout=1',              lens: 'Asset Performance' },
  { title: 'Process Safety & Operational Risk',url: '/prism/intelligence/process-safety?popout=1',                 lens: 'Asset Performance' },
  { title: 'Integrated Logistics & MPLX',      url: '/prism/intelligence/logistics-mplx?popout=1',                 lens: 'Logistics Network' },
  { title: 'Inventory & Working Capital',       url: '/prism/intelligence/inventory-capital?popout=1',             lens: 'Logistics Network' },
  { title: 'Decarbonization Simulator',        url: '/prism/intelligence/decarbonization?popout=1',                lens: 'Sustainability' },
  { title: 'Model Explainability & Audit',     url: '/prism/intelligence/model-explainability?popout=1',           lens: 'Governance & Trust' },
  { title: 'Cybersecurity & OT Resilience',    url: '/prism/intelligence/cybersecurity-ot?popout=1',               lens: 'Governance & Trust' },
  { title: 'Production Accounting',            url: '/prism/intelligence/production-accounting?popout=1',          lens: 'Governance & Trust' },
  { title: 'Reports & Exports',                url: '/prism/reports?popout=1',                                     lens: 'Workspace' },
  { title: 'Refinery LP Optimizer',            url: '/prism/stochastic-optimizer/refinery-lp?popout=1',            lens: 'Stochastic Optimization' },
  { title: 'Multi-Period S&OP Planning',        url: '/prism/stochastic-optimizer/multi-period?popout=1',          lens: 'Stochastic Optimization' },
  { title: 'Nonlinear Yield Optimization',     url: '/prism/stochastic-optimizer/yield-minlp?popout=1',            lens: 'Stochastic Optimization' },
  { title: 'Margin Monte Carlo & VaR',         url: '/prism/stochastic-optimizer/margin-montecarlo?popout=1',      lens: 'Stochastic Optimization' },
  { title: 'RL Setpoint Policy',               url: '/prism/stochastic-optimizer/rl-setpoint?popout=1',            lens: 'Stochastic Optimization' },
  { title: 'Multi-Site Lagrangian Decomp.',    url: '/prism/stochastic-optimizer/multi-site-decomp?popout=1',      lens: 'Stochastic Optimization' },
];

const BG_ROTATE_MS = 8_000;
const BG_FADE_MS   = 400;

type Phase = number | 'qa';

// =============================================================================
// PitchDeck
// =============================================================================

export function PitchDeck() {
  const [phase, setPhase] = useState<Phase>(0);
  const [showCC, setShowCC] = useState(false);
  const [showCarousel, setShowCarousel] = useState(false);
  const [elapsedSecs, setElapsedSecs] = useState(0);

  const speakRef = useRef<SpeakHandle | null>(null);
  const startRef = useRef(Date.now());
  const genRef = useRef(0);

  const stopNarration = useCallback(() => {
    if (speakRef.current) {
      try { speakRef.current.stop(); } catch { /* noop */ }
      speakRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopNarration();
    try { document.exitFullscreen(); } catch { /* noop */ }
    window.close();
  }, [stopNarration]);

  // Fullscreen on mount
  useEffect(() => {
    document.documentElement.requestFullscreen().catch(() => { /* may be denied */ });
  }, []);

  // Countdown tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSecs(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Narration + auto-advance
  useEffect(() => {
    const myGen = genRef.current;
    stopNarration();

    const text = typeof phase === 'number' ? SLIDES[phase].narration : QA_NARRATION;
    const handle = speak(text);
    speakRef.current = handle;

    const autoAdvance = () => {
      if (genRef.current !== myGen) return;
      if (typeof phase === 'number') {
        setPhase(phase < SLIDES.length - 1 ? phase + 1 : 'qa');
      }
    };

    handle.done
      .then(autoAdvance)
      .catch(() => window.setTimeout(() => { if (genRef.current === myGen) autoAdvance(); }, 4_000));

    return () => {
      genRef.current++;
      stopNarration();
    };
  }, [phase, stopNarration]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { handleClose(); return; }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setPhase((p) => p === 'qa' ? 'qa' : p < SLIDES.length - 1 ? p + 1 : 'qa');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPhase((p) => p === 'qa' ? SLIDES.length - 1 : Math.max(p - 1, 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose]);

  if (phase === 'qa') {
    return <QASlide onClose={handleClose} />;
  }

  const slideIdx = phase;
  const current = SLIDES[slideIdx];
  const remaining = Math.max(0, TOTAL_EST_SECS - elapsedSecs);
  const timerLabel = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-ink-950 text-slate-100">
      {/* Slide content */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {current.url === null ? <HeroSlide /> : (
          <iframe
            key={slideIdx}
            src={current.url}
            title={current.title}
            className="h-full w-full border-0"
          />
        )}

        {/* Closed captions */}
        {showCC && (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-40 bg-ink-950/80 px-8 py-3 backdrop-blur-sm">
            <p className="mx-auto max-w-4xl text-center text-sm leading-relaxed text-slate-100">
              {current.narration}
            </p>
          </div>
        )}
      </div>

      {/* Carousel strip */}
      {showCarousel && (
        <div className="flex flex-none gap-2 overflow-x-auto border-t border-ink-800 bg-ink-950/95 px-4 py-2 backdrop-blur-sm">
          {SLIDES.map((s, i) => {
            const isActive = i === slideIdx;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setPhase(i)}
                className="group relative flex w-36 flex-none flex-col overflow-hidden rounded-lg border transition"
                style={{
                  borderColor: isActive ? s.accent : 'rgba(51,65,85,0.8)',
                  background: isActive ? `${s.accent}12` : 'rgba(15,23,42,0.7)',
                  boxShadow: isActive ? `0 0 14px ${s.accent}30` : 'none',
                }}
              >
                {/* Accent top bar */}
                <div className="h-1 w-full" style={{ background: s.accent }} />
                <div className="flex flex-1 flex-col p-2">
                  <div
                    className="font-mono text-[9px] font-bold uppercase tracking-[0.15em]"
                    style={{ color: s.accent }}
                  >
                    {String(i + 1).padStart(2, '0')} · {s.lens}
                  </div>
                  <div className="mt-1 line-clamp-2 text-left text-[11px] font-semibold leading-tight text-white">
                    {s.shortTitle}
                  </div>
                </div>
              </button>
            );
          })}
          {/* Q&A card */}
          <button
            type="button"
            onClick={() => setPhase('qa')}
            className="flex w-28 flex-none flex-col overflow-hidden rounded-lg border border-ink-700/80 bg-ink-950/70 transition hover:border-amber-400/40"
          >
            <div className="h-1 w-full bg-amber-400/40" />
            <div className="flex flex-1 flex-col p-2">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-amber-400/70">
                Finale
              </div>
              <div className="mt-1 text-left text-[11px] font-semibold text-slate-300">Q&A</div>
            </div>
          </button>
        </div>
      )}

      {/* HUD bar */}
      <div className="relative z-50 flex flex-none items-center gap-3 border-t border-ink-800/80 bg-ink-950/95 px-5 py-2.5 backdrop-blur-sm">
        {/* Slide identity */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-md border font-mono text-[10px] font-bold"
            style={{ borderColor: `${current.accent}50`, background: `${current.accent}15`, color: current.accent }}
          >
            {slideIdx + 1}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="truncate text-sm font-semibold leading-tight text-white">{current.title}</div>
              <span
                className="flex-none rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.15em]"
                style={{ background: `${current.accent}18`, color: current.accent }}
              >
                {current.lens}
              </span>
            </div>
            <div className="truncate text-[10px] text-slate-500">{current.subtitle}</div>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex flex-none items-center gap-1.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPhase(i)}
              aria-label={`Slide ${i + 1}`}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === slideIdx ? 24 : 6,
                background: i === slideIdx ? current.accent : '#334155',
                opacity: i < slideIdx ? 0.5 : 1,
              }}
            />
          ))}
        </div>

        {/* Right controls */}
        <div className="flex flex-none items-center gap-1.5">
          {/* Countdown */}
          <span
            className="font-mono text-[11px] tabular-nums"
            style={{ color: remaining < 60 ? '#fb923c' : '#64748b' }}
            title="Estimated time remaining"
          >
            {timerLabel}
          </span>

          {/* CC toggle */}
          <button
            type="button"
            onClick={() => setShowCC((v) => !v)}
            title={showCC ? 'Hide captions' : 'Show captions'}
            aria-label="Toggle closed captions"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border transition"
            style={showCC
              ? { borderColor: `${current.accent}50`, background: `${current.accent}18`, color: current.accent }
              : { borderColor: '#334155', background: 'transparent', color: '#64748b' }}
          >
            <Captions className="h-3.5 w-3.5" />
          </button>

          {/* Carousel toggle */}
          <button
            type="button"
            onClick={() => setShowCarousel((v) => !v)}
            title={showCarousel ? 'Hide slide strip' : 'Show slide strip'}
            aria-label="Toggle slide carousel"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border transition"
            style={showCarousel
              ? { borderColor: `${current.accent}50`, background: `${current.accent}18`, color: current.accent }
              : { borderColor: '#334155', background: 'transparent', color: '#64748b' }}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>

          {/* Voice indicator */}
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border"
            style={{ borderColor: `${current.accent}35`, background: `${current.accent}10`, color: current.accent }}
            title="Voice narration active"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </span>

          <button
            type="button"
            onClick={() => setPhase(Math.max(slideIdx - 1, 0))}
            disabled={slideIdx === 0}
            aria-label="Previous slide"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-ink-700 bg-ink-900/60 text-slate-300 transition enabled:hover:border-ink-600 enabled:hover:text-white disabled:opacity-30"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPhase(slideIdx < SLIDES.length - 1 ? slideIdx + 1 : 'qa')}
            aria-label="Next slide"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-ink-700 bg-ink-900/60 text-slate-300 transition hover:border-ink-600 hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="End presentation"
            title="End presentation (Esc)"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-rose-400/40 bg-rose-400/10 text-rose-300 transition hover:bg-rose-400/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Q&A slide
// =============================================================================

function QASlide({ onClose }: { onClose: () => void }) {
  const [bgIdx, setBgIdx] = useState(0);
  const [bgOpacity, setBgOpacity] = useState(1);

  // Auto-rotate background pages with a fade-out → swap → fade-in cycle.
  useEffect(() => {
    const id = window.setInterval(() => {
      setBgOpacity(0);
      window.setTimeout(() => {
        setBgIdx((i) => (i + 1) % BG_PAGES.length);
        setBgOpacity(1);
      }, BG_FADE_MS);
    }, BG_ROTATE_MS);
    return () => window.clearInterval(id);
  }, []);

  const bg = BG_PAGES[bgIdx];

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-ink-950 text-slate-100">

      {/* Rotating live-app background */}
      <iframe
        key={bgIdx}
        src={bg.url}
        title={bg.title}
        className="absolute inset-0 h-full w-full border-0"
        style={{ opacity: bgOpacity, transition: `opacity ${BG_FADE_MS}ms ease-in-out` }}
      />

      {/* Dark overlay — light enough to see the page, dark enough to read the Q&A content */}
      <div className="pointer-events-none absolute inset-0 bg-ink-950/50" />

      {/* "Now showing" label — top-right */}
      <div
        className="absolute right-5 top-5 z-20 flex items-center gap-2 rounded-full border border-ink-700/60 bg-ink-950/80 px-3 py-1.5 backdrop-blur-sm"
        style={{ transition: `opacity ${BG_FADE_MS}ms ease-in-out`, opacity: bgOpacity }}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400/70" />
        <span className="font-mono text-[10px] text-slate-400">{bg.lens}</span>
        <span className="text-[10px] text-slate-500">·</span>
        <span className="text-[10px] text-slate-300">{bg.title}</span>
      </div>

      {/* Page counter — bottom-right */}
      <div className="absolute bottom-5 right-5 z-20 font-mono text-[10px] text-slate-600">
        {bgIdx + 1} / {BG_PAGES.length}
      </div>

      {/* Q&A foreground content */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <img
          src={prismLogoLarge}
          alt="PRISM"
          className="mb-8 h-14 w-auto select-none opacity-70"
          style={{ filter: 'drop-shadow(0 0 24px rgba(251,191,36,0.4))' }}
        />

        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-300">
          <MessageSquare className="h-3 w-3" />
          Open Discussion
        </span>

        <h1 className="text-7xl font-semibold tracking-tight text-white sm:text-8xl lg:text-[96px]">
          Any <span className="text-amber-400">Questions?</span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
          We'd love to discuss how PRISM fits your priorities — from targeted quick wins
          to full enterprise deployment.
        </p>

        <div className="mt-8 grid grid-cols-3 gap-3">
          {[
            { label: 'Pilot scope',  text: 'Data access & quick-win lens' },
            { label: 'ROI model',    text: 'Site-specific margin analysis' },
            { label: 'Timeline',     text: 'Phased rollout planning' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-ink-700/80 bg-ink-900/70 px-5 py-4 text-left backdrop-blur-sm"
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">{item.label}</div>
              <div className="mt-1 text-sm text-slate-200">{item.text}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => { window.location.href = '/prism?openCopilot=1&copilotPrompt=' + encodeURIComponent('Tell me a refining joke'); }}
            className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-[0_0_30px_rgba(251,191,36,0.35)] transition hover:bg-amber-300"
          >
            <MessageSquare className="h-4 w-4" />
            Open AI Discussion
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-md border border-ink-700 bg-ink-900/70 px-5 py-2.5 text-sm font-medium text-slate-300 backdrop-blur transition hover:border-ink-600 hover:text-white"
          >
            <X className="h-4 w-4" />
            Close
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
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 55%, rgba(251,191,36,0.14) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: 'linear-gradient(rgba(251,191,36,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.8) 1px, transparent 1px)',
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
            <div key={s.label} className="rounded-2xl border border-amber-400/20 bg-amber-400/5 px-8 py-6 text-center">
              <div className="font-mono text-5xl font-semibold text-amber-300">{s.value}</div>
              <div className="mt-2 text-sm font-semibold uppercase tracking-wider text-white">{s.label}</div>
              <div className="mt-1 text-xs text-slate-500">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
