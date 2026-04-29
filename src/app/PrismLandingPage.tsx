import { Link } from 'react-router-dom';
import {
  Activity,
  AreaChart,
  ArrowRight,
  CalendarClock,
  Cpu,
  Database,
  FileText,
  Gauge,
  Layers,
  type LucideIcon,
  Monitor,
  Network,
  Play,
  Satellite,
  Sparkles,
} from 'lucide-react';
import prismMesh from '@/assets/brand/PrismMesh.jpg';
import prismLogoLarge from '@/assets/brand/logoPrismTransparent.png';
import refinery from '@/assets/brand/Refinery3.png';

interface AppCard {
  title: string;
  blurb: string;
  icon: LucideIcon;
  to: string;
}

const commandSurface: AppCard[] = [
  {
    title: 'Command Center',
    blurb:
      'Default home and live enterprise pulse. The single pane operators, planners, and execs share each morning.',
    icon: Gauge,
    to: '/prism',
  },
  {
    title: 'Satellite View Analyzer',
    blurb:
      'Geospatial command post across every refinery, terminal, and pipeline — anomalies surfaced in real time.',
    icon: Satellite,
    to: '/prism/satellite-view',
  },
  {
    title: 'Margin Intelligence',
    blurb:
      'Live margin attribution and ranked prescriptive actions, each with a confidence band and a dollar value.',
    icon: Activity,
    to: '/prism/margin-intelligence',
  },
  {
    title: 'Stochastic Optimizer',
    blurb:
      'MILP / MINLP, Monte Carlo, and reinforcement learning — the core engine behind every recommendation.',
    icon: Cpu,
    to: '/prism/stochastic-optimizer',
  },
  {
    title: 'Turnaround & Capex Scheduler',
    blurb:
      'Treats turnarounds and capital projects as optimization variables across sites and years.',
    icon: CalendarClock,
    to: '/prism/turnaround-capex',
  },
  {
    title: 'What-If Simulator',
    blurb:
      'Cross-cutting scenario engine. Stress crude slates, outages, and policy changes before you commit.',
    icon: Sparkles,
    to: '/prism/what-if',
  },
];

const lenses = [
  {
    n: 1,
    title: 'Business Requirements & Success Metrics',
    icon: Layers,
    blurb: 'Use cases, KPIs, and decision flows aligned to enterprise outcomes.',
  },
  {
    n: 2,
    title: 'Data Foundation & Integration',
    icon: Database,
    blurb: 'Unified data fabric across PI, Seeq, DRA, SAP, and logistics.',
  },
  {
    n: 3,
    title: 'Stochastic Optimization Engine',
    icon: Cpu,
    blurb: 'MILP/MINLP, Monte Carlo, and reinforcement learning at the core.',
  },
  {
    n: 4,
    title: 'Real-Time Margin & Prescriptive Layer',
    icon: Activity,
    blurb: 'Live attribution and ranked recommendations with confidence.',
  },
  {
    n: 5,
    title: 'Multi-Site Turnaround & Capex Scheduler',
    icon: CalendarClock,
    blurb: 'Turnarounds and capital projects as optimization variables.',
  },
  {
    n: 6,
    title: 'UI, Dashboards & GenAI Copilot',
    icon: Sparkles,
    blurb: 'Single front end with natural-language decision support.',
  },
];

const workspace: AppCard[] = [
  {
    title: 'Analytics & KPIs',
    blurb: 'Curated KPI library, ad-hoc charts, and saved views across every lens.',
    icon: AreaChart,
    to: '/prism/analytics',
  },
  {
    title: 'Data Foundation',
    blurb: 'The unified fabric — PI, Seeq, DRA, SAP, logistics — with lineage and freshness.',
    icon: Database,
    to: '/prism/data-foundation',
  },
  {
    title: 'Reports & Exports',
    blurb: 'Board-ready reports, scheduled exports, and audit-grade snapshots.',
    icon: FileText,
    to: '/prism/reports',
  },
];

export function PrismLandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-950 text-slate-100">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${prismMesh})` }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/90 to-ink-950"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-1/3 h-[600px] w-[600px] rounded-full bg-amber-500/10 blur-3xl"
      />
      <img
        src={refinery}
        alt=""
        aria-hidden
        className="pointer-events-none absolute right-0 z-0 hidden select-none lg:block"
        style={{
          top: '50vh',
          transform: 'translateY(-50%)',
          width: 'min(85vw, 1200px)',
          height: 'auto',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1400px] flex-col px-6 py-6 lg:px-10">
        <header className="flex items-center justify-end">
          <Link
            to="/midstream"
            className="group inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-ink-900/60 px-4 py-2 text-sm font-medium text-amber-200 backdrop-blur transition hover:border-amber-300 hover:bg-amber-400/10 hover:text-amber-100"
          >
            Other Solutions
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </header>

        <section className="flex-1 py-20 lg:py-28">
          <div className="max-w-3xl">
            <img
              src={prismLogoLarge}
              alt="PRISM"
              className="mb-10 h-28 w-auto select-none drop-shadow-[0_0_40px_rgba(251,191,36,0.25)] sm:h-36 lg:h-44"
            />
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
              Enterprise Value Optimizer
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Every <span className="text-amber-400">Decision</span>...
              <br />
              Many Lenses.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
              EVO unifies stochastic optimization, real-time margin capture, and multi-site
              scheduling into a single decision platform — so planners, operators, and
              executives act on the same source of truth.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                to="/prism"
                className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-[0_0_40px_rgba(251,191,36,0.35)] transition hover:bg-amber-300"
              >
                Enter PRISM
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  const w = window.screen.width;
                  const h = window.screen.height;
                  window.open(
                    '/prism/pitch',
                    'prism-pitch-deck',
                    `width=${w},height=${h},left=0,top=0,toolbar=no,menubar=no,location=no,status=no,scrollbars=no`,
                  );
                }}
                className="inline-flex items-center gap-2 rounded-md border border-amber-400/50 bg-amber-400/10 px-5 py-2.5 text-sm font-semibold text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.15)] backdrop-blur transition hover:border-amber-300/70 hover:bg-amber-400/20 hover:text-amber-100"
              >
                <Play className="h-4 w-4 fill-amber-300 text-amber-300" />
                Present PRISM
              </button>
              <a
                href="#command-surface"
                className="inline-flex items-center gap-2 rounded-md border border-ink-600 bg-ink-900/60 px-5 py-2.5 text-sm font-medium text-slate-200 backdrop-blur transition hover:border-ink-500 hover:text-white"
              >
                Explore the Surface
              </a>
            </div>
          </div>
        </section>

        {/* Mission Control banner */}
        <section className="pb-16">
          <Link
            to="/prism/mission-control"
            className="group relative block overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-amber-400/5 to-ink-900/70 p-8 backdrop-blur-sm transition hover:border-amber-300/60 hover:shadow-[0_0_60px_rgba(251,191,36,0.18)] sm:p-10"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl"
            />
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-amber-400/40 bg-amber-400/10 text-amber-300">
                  <Monitor className="h-7 w-7" />
                </span>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
                    Mission Control
                  </div>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    One screen. Every lens. Wall-ready.
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                    A multi-monitor, wall-display mode that fuses Satellite View, Margin
                    Intelligence, the Stochastic Optimizer, and the Digital Twin into one live
                    operating picture for the control room.
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-[0_0_30px_rgba(251,191,36,0.35)] transition group-hover:bg-amber-300">
                Open Mission Control
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </section>

        {/* Command Surface */}
        <section id="command-surface" className="pb-20">
          <div className="mb-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
              Command surface
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Six top-level apps. One enterprise.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
              The cross-cutting workspaces every PRISM user touches every day — from the
              command center to the what-if simulator.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {commandSurface.map(({ title, blurb, icon: Icon, to }) => (
              <Link
                key={to}
                to={to}
                className="group relative flex flex-col rounded-xl border border-ink-700 bg-ink-900/70 p-5 backdrop-blur-sm transition hover:border-amber-400/40 hover:shadow-[0_0_30px_rgba(251,191,36,0.08)]"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg border border-amber-400/30 bg-amber-400/5 text-amber-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500">
                    App
                  </span>
                </div>
                <div className="mt-4 text-base font-semibold text-white">{title}</div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-amber-300/80 transition group-hover:text-amber-200">
                  Open
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Lenses (existing) */}
        <section id="lenses" className="pb-20">
          <div className="mb-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
              Many lenses. One signal.
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Six lenses on the same enterprise.
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lenses.map(({ n, title, icon: Icon, blurb }) => (
              <div
                key={n}
                className="group relative rounded-xl border border-ink-700 bg-ink-900/70 p-5 backdrop-blur-sm transition hover:border-amber-400/40 hover:shadow-[0_0_30px_rgba(251,191,36,0.08)]"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg border border-amber-400/30 bg-amber-400/5 text-amber-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500">
                    Lens {n}
                  </span>
                </div>
                <div className="mt-4 text-base font-semibold text-white">{title}</div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{blurb}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Highlighted lens — Digital Twin */}
        <section className="pb-20">
          <Link
            to="/prism/intelligence/digital-twin"
            className="group relative block overflow-hidden rounded-xl border border-amber-400/30 bg-ink-900/70 p-6 backdrop-blur-sm transition hover:border-amber-300/60 hover:shadow-[0_0_40px_rgba(251,191,36,0.12)]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
                  <Network className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-300">
                    Highlighted lens · highest ROI
                  </div>
                  <div className="mt-1 text-lg font-semibold text-white">
                    Digital Twin & Closed-Loop Execution
                  </div>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                    A live, calibrated twin of every unit — closing the loop from prediction to
                    prescription to action.
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-300/90 transition group-hover:text-amber-200">
                Open lens
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </section>

        {/* Workspace */}
        <section id="workspace" className="pb-20">
          <div className="mb-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
              Workspace
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Analytics, data, and reporting.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
              Utility apps that wrap every lens — KPIs you can pin, the data fabric beneath
              them, and audit-ready exports.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspace.map(({ title, blurb, icon: Icon, to }) => (
              <Link
                key={to}
                to={to}
                className="group relative flex flex-col rounded-xl border border-ink-700 bg-ink-900/70 p-5 backdrop-blur-sm transition hover:border-amber-400/40 hover:shadow-[0_0_30px_rgba(251,191,36,0.08)]"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg border border-amber-400/30 bg-amber-400/5 text-amber-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500">
                    Utility
                  </span>
                </div>
                <div className="mt-4 text-base font-semibold text-white">{title}</div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-amber-300/80 transition group-hover:text-amber-200">
                  Open
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-ink-800 pt-6 text-xs text-slate-500">
          <span>PRISM · MPC Enterprise Value Optimizer</span>
          <span>v0.1.0 · Client preview</span>
        </footer>
      </div>
    </div>
  );
}
