/**
 * Standalone print-optimized report viewer rendered at /report/:id.
 *
 * - No PrismLayout chrome.
 * - LIGHT theme for printability (cream background, dark text).
 * - Marathon branding header (red + corporate blue), DRAFT/INTERNAL watermark,
 *   page-break utilities, and an @media print stylesheet block.
 * - Floating toolbar in the top-right with Print / Close / Copy link.
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Copy, Printer, X } from 'lucide-react';
import prismLogo from '@/assets/brand/logoHeaderPrism.jpg';
import { LENS_META, REPORTS } from '../pages/Reports.data';
import {
  buildReportSynth,
  type DonutSlice,
  type ReportSynth,
} from './reportSynth';

const MARATHON_RED = '#cf2127';
const MARATHON_BLUE = '#003c71';
const PAGE_BG = '#fafafa';
const INK = '#101828';
const INK_SOFT = '#475467';
const BORDER = '#d0d5dd';

// ---------------------------------------------------------------------------
// Print stylesheet — injected once on mount.
// ---------------------------------------------------------------------------
const PRINT_STYLES = `
@page { size: letter; margin: 0.5in; }
@media print {
  body { background: #ffffff !important; }
  .report-toolbar { display: none !important; }
  .report-page { box-shadow: none !important; margin: 0 !important; }
  .page-break-before { page-break-before: always; break-before: page; }
  .page-break-inside-avoid { page-break-inside: avoid; break-inside: avoid; }
}
.report-body { font-family: Georgia, "Times New Roman", serif; }
.report-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; }
.report-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif; }
`;

export function ReportViewer() {
  const { id } = useParams<{ id: string }>();
  const report = useMemo(() => REPORTS.find((r) => r.id === id), [id]);
  const synth = useMemo<ReportSynth | null>(
    () => (report ? buildReportSynth(report) : null),
    [report],
  );
  const [copied, setCopied] = useState(false);

  // Inject the print stylesheet once.
  useEffect(() => {
    const el = document.createElement('style');
    el.setAttribute('data-marathon-print', '1');
    el.textContent = PRINT_STYLES;
    document.head.appendChild(el);
    // Light theme on the body for the duration of this page.
    const prevBg = document.body.style.background;
    const prevColor = document.body.style.color;
    document.body.style.background = PAGE_BG;
    document.body.style.color = INK;
    document.title = synth ? `${synth.title} · PRISM Report` : 'PRISM Report';
    return () => {
      el.remove();
      document.body.style.background = prevBg;
      document.body.style.color = prevColor;
    };
  }, [synth]);

  if (!report || !synth) {
    return (
      <div
        className="report-sans"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: PAGE_BG,
          color: INK,
          padding: 32,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, letterSpacing: '0.18em', color: MARATHON_RED }}>
            MARATHON PETROLEUM
          </div>
          <div style={{ marginTop: 8, fontSize: 22, fontWeight: 600 }}>
            Report not found
          </div>
          <div style={{ marginTop: 6, color: INK_SOFT, fontSize: 13 }}>
            The requested report id is not in the catalog.
          </div>
        </div>
      </div>
    );
  }

  const handlePrint = () => window.print();
  const handleClose = () => window.close();
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div style={{ background: PAGE_BG, minHeight: '100vh', color: INK, padding: '24px 0' }}>
      <FloatingToolbar
        onPrint={handlePrint}
        onClose={handleClose}
        onCopy={handleCopy}
        copied={copied}
      />
      <ReportPage synth={synth} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Floating toolbar
// ---------------------------------------------------------------------------
function FloatingToolbar({
  onPrint,
  onClose,
  onCopy,
  copied,
}: {
  onPrint: () => void;
  onClose: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const pillBase: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 12px',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 500,
    background: 'rgba(15, 23, 42, 0.92)',
    color: '#f8fafc',
    border: '1px solid rgba(148, 163, 184, 0.25)',
    cursor: 'pointer',
    boxShadow: '0 6px 20px rgba(15, 23, 42, 0.18)',
  };
  return (
    <div
      className="report-toolbar report-sans"
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 50,
        display: 'flex',
        gap: 8,
      }}
    >
      <button type="button" onClick={onPrint} style={pillBase} aria-label="Print report">
        <Printer size={13} />
        Print
      </button>
      <button type="button" onClick={onCopy} style={pillBase} aria-label="Copy link">
        <Copy size={13} />
        {copied ? 'Copied' : 'Copy link'}
      </button>
      <button type="button" onClick={onClose} style={pillBase} aria-label="Close window">
        <X size={13} />
        Close
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page shell with Marathon branding
// ---------------------------------------------------------------------------
function ReportPage({ synth }: { synth: ReportSynth }) {
  const generatedDisplay = formatDisplayTime(synth.isoTimestamp);
  return (
    <div
      className="report-page report-body"
      style={{
        position: 'relative',
        margin: '0 auto',
        background: '#ffffff',
        color: INK,
        boxShadow: '0 1px 2px rgba(16, 24, 40, 0.06), 0 8px 28px rgba(16, 24, 40, 0.08)',
        border: `1px solid ${BORDER}`,
        padding: '0',
        overflow: 'hidden',
      }}
    >
      {/* Top accent strip */}
      <div style={{ height: 6, background: MARATHON_RED }} />
      {/* Watermark */}
      <Watermark text={synth.watermark} />

      <div style={{ position: 'relative', padding: '28px 56px 56px 56px', maxWidth: '8.5in' }}>
        <Header generated={generatedDisplay} synth={synth} />
        <CoverBand synth={synth} />
        <SectionExecSummary synth={synth} />
        <SectionKpis synth={synth} />
        <SectionCharts synth={synth} />
        <SectionDonutAndHeatmap synth={synth} />
        <SectionTable synth={synth} />
        <SectionSignOff synth={synth} />
        <Footnote synth={synth} />
        <Footer pageNumber={1} synth={synth} />
      </div>
    </div>
  );
}

function Watermark({ text }: { text: string }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <svg
        width="80%"
        height="80%"
        viewBox="0 0 800 800"
        preserveAspectRatio="xMidYMid meet"
        style={{ opacity: 0.04 }}
      >
        <text
          x="400"
          y="420"
          textAnchor="middle"
          transform="rotate(-30 400 420)"
          fontFamily="Georgia, serif"
          fontWeight="700"
          fontSize="180"
          letterSpacing="20"
          fill={MARATHON_BLUE}
        >
          {text}
        </text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Header band
// ---------------------------------------------------------------------------
function MarathonWordmark() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 22 22"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <polygon points="11,2 20,19 2,19" fill={MARATHON_RED} />
        <polygon points="11,6 16.5,17 5.5,17" fill="#ffffff" />
        <polygon points="11,9.5 14,16 8,16" fill={MARATHON_BLUE} />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
        <span
          className="report-sans"
          style={{
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: '0.22em',
            color: MARATHON_RED,
          }}
        >
          MARATHON
        </span>
        <span
          className="report-sans"
          style={{
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: '0.32em',
            color: MARATHON_BLUE,
          }}
        >
          PETROLEUM
        </span>
      </div>
    </div>
  );
}

function Header({ generated, synth }: { generated: string; synth: ReportSynth }) {
  return (
    <div
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 18 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <MarathonWordmark />
        <img
          src={prismLogo}
          alt="PRISM"
          style={{
            height: 26,
            opacity: 0.95,
            filter: 'drop-shadow(0 1px 0 rgba(0,0,0,0.04))',
          }}
        />
      </div>
      <div
        style={{
          marginTop: 12,
          height: 1,
          background: `linear-gradient(90deg, ${MARATHON_RED} 0%, ${MARATHON_RED} 50px, ${BORDER} 50px, ${BORDER} 100%)`,
        }}
      />
      <div
        className="report-sans"
        style={{
          marginTop: 10,
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          gap: 12,
          alignItems: 'baseline',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 10,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: MARATHON_BLUE,
              fontWeight: 600,
            }}
          >
            {synth.cadence} · {synth.audience}
          </div>
          <h1
            className="report-body"
            style={{ fontSize: 22, lineHeight: 1.18, margin: '4px 0 0 0', color: INK }}
          >
            {synth.title}
          </h1>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="report-mono" style={{ fontSize: 10, color: INK_SOFT }}>
            {synth.reportNumber}
          </div>
          <div className="report-mono" style={{ fontSize: 10, color: INK_SOFT, marginTop: 2 }}>
            generated {generated}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {synth.lenses.map((slug) => {
          const meta = LENS_META[slug];
          return (
            <span
              key={slug}
              className="report-sans"
              style={{
                fontSize: 9.5,
                letterSpacing: '0.04em',
                padding: '2px 8px',
                borderRadius: 999,
                border: `1px solid ${meta.color}66`,
                background: `${meta.color}14`,
                color: '#1f2937',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 6,
                  borderRadius: 99,
                  background: meta.color,
                  marginRight: 5,
                  verticalAlign: 'middle',
                }}
              />
              {meta.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cover band (the descriptive subtitle + audience pill)
// ---------------------------------------------------------------------------
function CoverBand({ synth }: { synth: ReportSynth }) {
  return (
    <div
      className="page-break-inside-avoid"
      style={{
        position: 'relative',
        zIndex: 1,
        marginBottom: 18,
        padding: '14px 16px',
        background: '#f7f8fb',
        border: `1px solid ${BORDER}`,
        borderLeft: `4px solid ${MARATHON_BLUE}`,
        borderRadius: 4,
      }}
    >
      <div
        className="report-sans"
        style={{
          fontSize: 9.5,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: MARATHON_BLUE,
        }}
      >
        Subtitle
      </div>
      <p style={{ fontSize: 13.5, lineHeight: 1.55, margin: '6px 0 0 0', color: '#1f2937' }}>
        {synth.description}
      </p>
      <div style={{ marginTop: 10, display: 'flex', gap: 12, alignItems: 'center' }}>
        <span
          className="report-sans"
          style={{
            fontSize: 10,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            padding: '3px 10px',
            borderRadius: 999,
            background: MARATHON_RED,
            color: '#fff',
            fontWeight: 600,
          }}
        >
          {synth.audience}
        </span>
        <span className="report-mono" style={{ fontSize: 10, color: INK_SOFT }}>
          ID {synth.reportNumber}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Executive Summary
// ---------------------------------------------------------------------------
function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div
        className="report-sans"
        style={{
          fontSize: 9.5,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: MARATHON_RED,
          fontWeight: 600,
        }}
      >
        {kicker}
      </div>
      <div
        className="report-body"
        style={{
          fontSize: 16,
          fontWeight: 600,
          color: INK,
          marginTop: 2,
          borderBottom: `1px solid ${BORDER}`,
          paddingBottom: 6,
        }}
      >
        {title}
      </div>
    </div>
  );
}

function SectionExecSummary({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="01 / Executive Summary" title="Period summary & narrative" />
      {synth.executiveSummary.map((p, i) => (
        <p
          key={i}
          style={{
            fontSize: 12.5,
            lineHeight: 1.65,
            margin: i === 0 ? '0 0 10px 0' : '0',
            color: '#1f2937',
            textAlign: 'justify',
          }}
        >
          {p}
        </p>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: KPI tiles
// ---------------------------------------------------------------------------
function SectionKpis({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="02 / KPI Summary" title="Lens-attested indicators" />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
        }}
      >
        {synth.kpiPanels.map((k, i) => (
          <KpiPanelView key={i} k={k} />
        ))}
      </div>
    </section>
  );
}

function KpiPanelView({ k }: { k: ReportSynth['kpiPanels'][number] }) {
  const statusColor =
    k.status === 'ok' ? '#15803d' : k.status === 'warn' ? '#b45309' : '#b91c1c';
  return (
    <div
      style={{
        border: `1px solid ${BORDER}`,
        borderTop: `3px solid ${MARATHON_BLUE}`,
        background: '#ffffff',
        padding: '10px 12px',
        borderRadius: 3,
      }}
    >
      <div
        className="report-sans"
        style={{
          fontSize: 9,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: INK_SOFT,
        }}
      >
        {k.label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
        <span className="report-mono" style={{ fontSize: 22, fontWeight: 600, color: INK }}>
          {k.value}
        </span>
        <span style={{ fontSize: 11, color: INK_SOFT }}>{k.unit}</span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 6,
        }}
      >
        <span className="report-sans" style={{ fontSize: 10, color: INK_SOFT }}>
          {k.target}
        </span>
        <span
          aria-label={k.status}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 9,
            color: statusColor,
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            fontWeight: 600,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: 99,
              background: statusColor,
            }}
          />
          {k.status}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Sparkline + Bar chart
// ---------------------------------------------------------------------------
function SectionCharts({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="03 / Trend & Distribution" title="30-day trajectory and site distribution" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <ChartFrame
          title="30-day trend"
          xLabel="day"
          yLabel="indexed"
        >
          <SparklineSvg points={synth.sparkPoints} />
        </ChartFrame>
        <ChartFrame title="By site" xLabel="site" yLabel="value">
          <BarChartSvg points={synth.barPoints} />
        </ChartFrame>
      </div>
    </section>
  );
}

function ChartFrame({
  title,
  xLabel,
  yLabel,
  children,
}: {
  title: string;
  xLabel: string;
  yLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        border: `1px solid ${BORDER}`,
        background: '#ffffff',
        padding: '8px 10px 12px 10px',
        borderRadius: 3,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 6,
        }}
      >
        <div className="report-sans" style={{ fontSize: 11, fontWeight: 600, color: INK }}>
          {title}
        </div>
        <div
          className="report-sans"
          style={{
            fontSize: 9,
            color: INK_SOFT,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          y: {yLabel} · x: {xLabel}
        </div>
      </div>
      {children}
    </div>
  );
}

function SparklineSvg({ points }: { points: { x: number; y: number }[] }) {
  const W = 380;
  const H = 130;
  const pad = { l: 28, r: 8, t: 8, b: 22 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const ys = points.map((p) => p.y);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const span = max - min || 1;
  const path = points
    .map((p, i) => {
      const x = pad.l + (i / (points.length - 1)) * innerW;
      const y = pad.t + innerH - ((p.y - min) / span) * innerH;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `${path} L${pad.l + innerW} ${pad.t + innerH} L${pad.l} ${pad.t + innerH} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
      {[0.25, 0.5, 0.75].map((g) => {
        const y = pad.t + innerH - g * innerH;
        return (
          <line
            key={g}
            x1={pad.l}
            x2={pad.l + innerW}
            y1={y}
            y2={y}
            stroke={BORDER}
            strokeDasharray="2 3"
          />
        );
      })}
      <path d={area} fill={MARATHON_RED} fillOpacity="0.08" />
      <path d={path} fill="none" stroke={MARATHON_RED} strokeWidth="1.5" />
      <text x={pad.l - 4} y={pad.t + 6} textAnchor="end" fontSize="9" fill={INK_SOFT}>
        {max.toFixed(0)}
      </text>
      <text x={pad.l - 4} y={pad.t + innerH} textAnchor="end" fontSize="9" fill={INK_SOFT}>
        {min.toFixed(0)}
      </text>
      <text x={pad.l} y={H - 6} fontSize="9" fill={INK_SOFT}>
        T-30
      </text>
      <text x={pad.l + innerW} y={H - 6} textAnchor="end" fontSize="9" fill={INK_SOFT}>
        T-0
      </text>
    </svg>
  );
}

function BarChartSvg({ points }: { points: { label: string; value: number }[] }) {
  const W = 380;
  const H = 130;
  const pad = { l: 28, r: 8, t: 8, b: 30 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = Math.max(...points.map((p) => p.value));
  const colStep = innerW / points.length;
  const barW = colStep * 0.65;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
      {[0.25, 0.5, 0.75, 1].map((g) => {
        const y = pad.t + innerH - g * innerH;
        return (
          <line
            key={g}
            x1={pad.l}
            x2={pad.l + innerW}
            y1={y}
            y2={y}
            stroke={BORDER}
            strokeDasharray="2 3"
          />
        );
      })}
      {points.map((p, i) => {
        const xCenter = pad.l + colStep * i + colStep / 2;
        const h = (p.value / max) * innerH;
        const y = pad.t + innerH - h;
        return (
          <g key={i}>
            <rect
              x={xCenter - barW / 2}
              y={y}
              width={barW}
              height={h}
              fill={MARATHON_BLUE}
              fillOpacity={0.85}
            />
            <text
              x={xCenter}
              y={H - 16}
              textAnchor="middle"
              fontSize="8.5"
              fill={INK_SOFT}
              transform={`rotate(0 ${xCenter} ${H - 16})`}
            >
              {p.label.length > 9 ? `${p.label.slice(0, 8)}…` : p.label}
            </text>
            <text x={xCenter} y={y - 3} textAnchor="middle" fontSize="8" fill={INK}>
              {p.value.toFixed(0)}
            </text>
          </g>
        );
      })}
      <text x={pad.l - 4} y={pad.t + 6} textAnchor="end" fontSize="9" fill={INK_SOFT}>
        {max.toFixed(0)}
      </text>
      <text x={pad.l - 4} y={pad.t + innerH} textAnchor="end" fontSize="9" fill={INK_SOFT}>
        0
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Section: Donut + heatmap
// ---------------------------------------------------------------------------
function SectionDonutAndHeatmap({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="04 / Composition & Heatmap" title="Lens composition and weekly heatmap" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 14 }}>
        <ChartFrame title="Lens composition" xLabel="share" yLabel="lens">
          <DonutSvg slices={synth.donutSlices} />
        </ChartFrame>
        <ChartFrame title="Site x weekday heatmap" xLabel="day" yLabel="site">
          <HeatmapSvg rows={synth.heatmap} />
        </ChartFrame>
      </div>
    </section>
  );
}

function DonutSvg({ slices }: { slices: DonutSlice[] }) {
  const W = 200;
  const H = 130;
  const cx = W / 2 - 6;
  const cy = H / 2;
  const rO = 50;
  const rI = 28;
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  let acc = 0;
  return (
    <svg viewBox={`0 0 ${W * 1.6} ${H}`} width="100%" height={H}>
      {slices.map((s, i) => {
        const start = (acc / total) * Math.PI * 2 - Math.PI / 2;
        acc += s.value;
        const end = (acc / total) * Math.PI * 2 - Math.PI / 2;
        const large = end - start > Math.PI ? 1 : 0;
        const p1 = polar(cx, cy, rO, start);
        const p2 = polar(cx, cy, rO, end);
        const p3 = polar(cx, cy, rI, end);
        const p4 = polar(cx, cy, rI, start);
        const d = [
          `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
          `A ${rO} ${rO} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
          `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
          `A ${rI} ${rI} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
          'Z',
        ].join(' ');
        return <path key={i} d={d} fill={s.color} fillOpacity={0.85} stroke="#fff" strokeWidth="0.8" />;
      })}
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize="11"
        fill={INK}
        fontFamily="Georgia, serif"
        fontWeight={600}
      >
        {slices.length}
      </text>
      {slices.map((s, i) => (
        <g key={`legend-${i}`} transform={`translate(${cx + rO + 18} ${22 + i * 16})`}>
          <rect width={9} height={9} fill={s.color} />
          <text x={14} y={8} fontSize="9" fill={INK_SOFT}>
            {s.label.length > 22 ? `${s.label.slice(0, 21)}…` : s.label} ({((s.value / total) * 100).toFixed(0)}%)
          </text>
        </g>
      ))}
    </svg>
  );
}

function polar(cx: number, cy: number, r: number, theta: number) {
  return { x: cx + r * Math.cos(theta), y: cy + r * Math.sin(theta) };
}

function HeatmapSvg({ rows }: { rows: { row: string; cells: number[] }[] }) {
  const W = 380;
  const H = 130;
  const padL = 90;
  const padT = 18;
  const cols = 7;
  const cellW = (W - padL - 8) / cols;
  const cellH = (H - padT - 18) / Math.max(rows.length, 1);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
      {days.map((d, i) => (
        <text
          key={d}
          x={padL + cellW * i + cellW / 2}
          y={padT - 4}
          textAnchor="middle"
          fontSize="8.5"
          fill={INK_SOFT}
        >
          {d}
        </text>
      ))}
      {rows.map((r, rIdx) => (
        <g key={rIdx}>
          <text x={padL - 4} y={padT + cellH * rIdx + cellH / 2 + 3} textAnchor="end" fontSize="9" fill={INK}>
            {r.row.length > 14 ? `${r.row.slice(0, 13)}…` : r.row}
          </text>
          {r.cells.map((v, cIdx) => {
            const intensity = v;
            const fill = `rgba(207, 33, 39, ${0.12 + intensity * 0.7})`;
            return (
              <rect
                key={cIdx}
                x={padL + cellW * cIdx + 1}
                y={padT + cellH * rIdx + 1}
                width={cellW - 2}
                height={cellH - 2}
                fill={fill}
                stroke="#fff"
                strokeWidth="0.5"
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Section: Tabular detail
// ---------------------------------------------------------------------------
function SectionTable({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="05 / Detail" title="Site x KPI detail" />
      <table
        className="report-mono"
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: 10.5,
        }}
      >
        <thead>
          <tr style={{ background: '#f3f4f7' }}>
            <Th>Site</Th>
            <Th>KPI</Th>
            <Th align="right">Value</Th>
            <Th align="right">Target</Th>
            <Th align="right">Variance</Th>
            <Th>Owner</Th>
          </tr>
        </thead>
        <tbody>
          {synth.tableRows.map((r, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? '#ffffff' : '#fafbfc' }}>
              <Td>{r.site}</Td>
              <Td>{r.kpi}</Td>
              <Td align="right">{r.value}</Td>
              <Td align="right">{r.target}</Td>
              <Td align="right" tone={r.variance.startsWith('-') ? 'down' : 'up'}>
                {r.variance}
              </Td>
              <Td className="report-sans">{r.owner}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: 'right' }) {
  return (
    <th
      className="report-sans"
      style={{
        textAlign: align ?? 'left',
        padding: '6px 8px',
        borderBottom: `1.5px solid ${MARATHON_BLUE}`,
        fontSize: 9.5,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: MARATHON_BLUE,
      }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align,
  tone,
  className,
}: {
  children: React.ReactNode;
  align?: 'right';
  tone?: 'up' | 'down';
  className?: string;
}) {
  const color = tone === 'down' ? '#b91c1c' : tone === 'up' ? '#15803d' : INK;
  return (
    <td
      className={className}
      style={{
        textAlign: align ?? 'left',
        padding: '5px 8px',
        borderBottom: `1px solid ${BORDER}`,
        color,
      }}
    >
      {children}
    </td>
  );
}

// ---------------------------------------------------------------------------
// Section: Sign-off
// ---------------------------------------------------------------------------
function SectionSignOff({ synth }: { synth: ReportSynth }) {
  return (
    <section
      className="page-break-inside-avoid"
      style={{ position: 'relative', zIndex: 1, marginBottom: 22 }}
    >
      <SectionTitle kicker="06 / Approvals" title="Sign-off block" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        {synth.signOff.map((s, i) => (
          <div
            key={i}
            style={{
              border: `1px solid ${BORDER}`,
              padding: '10px 12px',
              borderRadius: 3,
              background: '#fff',
            }}
          >
            <div
              className="report-sans"
              style={{
                fontSize: 9,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: MARATHON_BLUE,
                fontWeight: 600,
              }}
            >
              {s.role}
            </div>
            <div
              style={{
                marginTop: 18,
                borderBottom: `1px solid ${INK}`,
                height: 18,
              }}
            />
            <div
              className="report-sans"
              style={{ fontSize: 11, color: INK, marginTop: 4 }}
            >
              {s.name}
            </div>
            <div
              className="report-mono"
              style={{ fontSize: 9.5, color: INK_SOFT, marginTop: 2 }}
            >
              date: {s.date}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Footnote
// ---------------------------------------------------------------------------
function Footnote({ synth }: { synth: ReportSynth }) {
  return (
    <p
      className="report-sans"
      style={{
        fontSize: 9.5,
        lineHeight: 1.55,
        color: INK_SOFT,
        marginTop: 4,
        marginBottom: 24,
        borderTop: `1px solid ${BORDER}`,
        paddingTop: 8,
        fontStyle: 'italic',
      }}
    >
      {synth.footnote}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Footer band
// ---------------------------------------------------------------------------
function Footer({ pageNumber, synth }: { pageNumber: number; synth: ReportSynth }) {
  return (
    <div
      className="report-sans page-break-inside-avoid"
      style={{
        position: 'relative',
        zIndex: 1,
        borderTop: `2px solid ${MARATHON_RED}`,
        marginTop: 4,
        paddingTop: 8,
        display: 'grid',
        gridTemplateColumns: '1fr 1.4fr 1fr',
        alignItems: 'center',
        fontSize: 9,
        color: INK_SOFT,
        letterSpacing: '0.06em',
      }}
    >
      <div className="report-mono">page {pageNumber} · {synth.reportNumber}</div>
      <div style={{ textAlign: 'center', fontWeight: 600, color: MARATHON_BLUE }}>
        MARATHON PETROLEUM CORPORATION · CONFIDENTIAL · INTERNAL USE ONLY
      </div>
      <div style={{ textAlign: 'right' }}>signed: {synth.signOff[0]?.name ?? '—'}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Display helpers
// ---------------------------------------------------------------------------
function formatDisplayTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}Z`;
}

export default ReportViewer;
