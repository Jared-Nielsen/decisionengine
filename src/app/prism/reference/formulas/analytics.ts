// =============================================================================
// Analytics & KPIs  (formula catalog)
//
// vizId scheme: `analytics:<viz-slug>`. Seven sections on the Analytics page:
//
//   1. hero-strip      — six bell-cow KPI cards (margin, EII, scope1+2, mech-avail, capture, acceptance)
//   2. kpi-library     — grouped, click-to-expand library with 90-day series, per-site bars, drivers
//   3. site-benchmark  — Z-score heatmap across the 13 active MPC refineries × 8 KPI groups
//   4. pareto          — top-12 gap Pareto ranked by $/d uplift if closed
//   5. trend-explorer  — three pinned KPI overlays with target lines and 90-day sparks
//   6. custom-builder  — formula-language synthetic KPI builder (persisted to localStorage)
//   7. freshness       — data-fabric freshness rail showing per-source feed lag
//
// Math grounded in Solomon benchmarking practice and the standard z-score /
// Pareto / freshness identities used elsewhere in PRISM (multi-site-decomp,
// margin-intelligence).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const analyticsFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Bell-cow KPI hero strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:hero-strip',
    label: 'Bell-cow KPI strip',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      "Six headline KPIs roll up the entire refining system into a single glanceable strip: realised margin per barrel, Solomon energy intensity, Scope 1+2 emissions, mechanical availability, capture rate, and decision acceptance. Each card carries a status pip (ok / warn / danger), a 30-day percent delta, a current value with units, the target line, and a 90-day sparkline normalised inside the card. Clicking any card scrolls the KPI library down to that KPI and pops its drill-down open — the strip is the entry point into the deeper diagnostics. The fleet roll-up is capacity-weighted across the seven active refineries.",
    dataSourceIds: [
      'rest-margin-svc',
      'edw-mpc',
      'mes-mpc',
      'pi-galveston',
      'pi-garyville',
      'pi-robinson',
      'rest-optimizer-svc',
    ],
    formulas: [
      {
        id: 'thirty-day-delta',
        label: '30-day percent delta',
        latex: '\\Delta_{30} = 100 \\cdot \\frac{\\bar{x}_{0..29} - \\bar{x}_{30..59}}{|\\bar{x}_{30..59}|}',
        plain: 'Δ30% = 100 · (mean(last 30d) − mean(prior 30d)) / |mean(prior 30d)|',
        inputs: [
          { symbol: 'x_t', label: 'daily KPI series (90-day buffer)', source: 'EDW kpi_daily fact + margin service' },
        ],
        output: { symbol: 'Δ30', label: 'period-over-period delta', unit: '%' },
        notes: 'Trend arrow flips up/down when |Δ30| ≥ 0.5%; below that it shows a flat dash. Sign is normalised by higherBetter so a green arrow always means "better".',
      },
      {
        id: 'sparkline-normalisation',
        label: 'Sparkline normalisation',
        plain: 'y_norm(i) = H · (1 − (x_i − min(x ∪ {target})) / span)',
        inputs: [
          { symbol: 'x_i', label: '90 daily samples', unit: 'KPI native' },
          { symbol: 'target', label: 'KPI target line', unit: 'KPI native' },
          { symbol: 'span', label: 'max − min over the inclusive range', unit: 'KPI native' },
          { symbol: 'H', label: 'card sparkline pixel height', unit: 'px', source: '28 px on hero, 64 px in trend explorer' },
        ],
        output: { symbol: 'y_norm', label: 'pixel y-coordinate', unit: 'px' },
        notes: 'Each card normalises against its own range so visually-similar sparks are comparable in shape, not magnitude.',
      },
      {
        id: 'status-tone',
        label: 'Status threshold tone',
        plain:
          'tone = ok       if (higherBetter ? value ≥ target  : value ≤ target)\n       warn     if value within ±5% of target\n       danger   otherwise',
        inputs: [
          { symbol: 'value', label: 'current KPI reading' },
          { symbol: 'target', label: 'KPI target' },
          { symbol: 'higherBetter', label: 'direction polarity', source: 'KPI definition' },
        ],
        output: { symbol: 'tone', label: 'ok | warn | danger | neutral' },
        notes: 'Drives the pip glow colour, sparkline stroke, and the trend-arrow tint. Falls back to neutral when target is undefined.',
      },
      {
        id: 'fleet-roll-up',
        label: 'Capacity-weighted fleet roll-up',
        latex: 'x_{fleet} = \\frac{\\sum_s cap_s \\cdot x_s}{\\sum_s cap_s}',
        plain: 'x_fleet = Σ_s (cap_s · x_s) / Σ_s cap_s',
        inputs: [
          { symbol: 'cap_s', label: 'site capacity', unit: 'kbpd', source: 'asset registry (refinery context)' },
          { symbol: 'x_s', label: 'site KPI value', unit: 'KPI native' },
        ],
        output: { symbol: 'x_fleet', label: 'fleet roll-up KPI', unit: 'KPI native' },
        notes: 'Used when "Fleet" is selected in the refinery picker; otherwise the strip shows the single-refinery values straight from RefineryDataContext.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. KPI library
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:kpi-library',
    label: 'KPI library',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'A searchable, four-column responsive grid of every KPI grouped by section: margin, yield, energy, reliability, safety, accounting, inventory, and capture. Each card collapses by default to value, target, sparkline, and a 30-day delta. Clicking a card expands a 90-day chart with target line and gridlines, a per-site horizontal-bar breakdown, and a top-3 driver attribution list. Cross-link badges at the bottom jump to related KPIs — pulling, for example, from realised margin straight to the energy intensity that drove the gap.',
    dataSourceIds: [
      'edw-mpc',
      'rest-margin-svc',
      'mes-mpc',
      'lab-lims-products',
      'sap-s4',
      'pi-galveston',
    ],
    formulas: [
      {
        id: 'group-membership',
        label: 'KPI group membership',
        plain: 'group(k) ∈ {margin, yield, energy, reliability, safety, accounting, inventory, capture}',
        inputs: [
          { symbol: 'k', label: 'KPI definition record', source: 'Analytics.data KPI registry' },
        ],
        output: { symbol: 'group(k)', label: 'group bucket' },
        notes: 'Custom KPIs created in the builder pick their group at creation time and slot into the same grid; only non-empty groups render a header row.',
      },
      {
        id: 'rolling-mean-sd',
        label: '90-day rolling mean and SD',
        latex: '\\mu_{90} = \\frac{1}{N} \\sum_{i=0}^{N-1} x_i, \\; \\sigma_{90} = \\sqrt{\\frac{1}{N} \\sum (x_i - \\mu_{90})^2}',
        plain: 'μ_90 = mean(x_0..x_89);   σ_90 = sqrt( mean((x_i − μ_90)^2) )',
        inputs: [
          { symbol: 'x_i', label: '90-day daily series', source: 'EDW kpi_daily fact' },
          { symbol: 'N', label: 'sample count (90)', unit: 'days' },
        ],
        output: { symbol: 'μ_90, σ_90', label: 'rolling mean / SD', unit: 'KPI native' },
        notes: 'Drives the chart y-axis range so the target line and the spark always sit inside the visible plot.',
      },
      {
        id: 'per-site-spread',
        label: 'Per-site z-score spread',
        plain: 'z_s = (x_s − μ_fleet) / σ_fleet',
        inputs: [
          { symbol: 'x_s', label: 'site KPI value', unit: 'KPI native' },
          { symbol: 'μ_fleet, σ_fleet', label: 'cross-site mean / SD', unit: 'KPI native' },
        ],
        output: { symbol: 'z_s', label: 'per-site z-score', unit: 'σ' },
        notes: 'Per-site bars are ranked left-to-right by absolute value; bar tone inherits from the parent KPI tone so leaders/laggards read at a glance.',
      },
      {
        id: 'top-driver-attribution',
        label: 'Top-3 driver attribution',
        plain: 'top3(k) = argsort_d |contribution_{d,k}| desc[ : 3 ]',
        inputs: [
          { symbol: 'contribution_{d,k}', label: 'driver-d contribution to KPI-k', unit: 'KPI native', source: 'multi-site-decomp resolver' },
        ],
        output: { symbol: 'top3', label: '3 driver labels with magnitudes' },
        notes: 'Driver bars colour amber for positive contribution and cyan for negative — fast read on whether the driver is helping or hurting.',
        references: ['multi-site-decomp formula set §driver-decomposition'],
      },
      {
        id: 'cross-link-graph',
        label: 'Cross-link adjacency',
        plain: 'edges(k) = { k\' : k\' ∈ k.crossLinks }',
        inputs: [
          { symbol: 'k.crossLinks', label: 'curated adjacency list', source: 'Analytics.data KPI registry' },
        ],
        output: { symbol: 'edges(k)', label: 'related KPI ids' },
        notes: 'Manually curated edges — eg. "margin-realized" links to "energy-eii" and "cap-rate" — surface the chains operators actually walk.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Site benchmark heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:site-benchmark',
    label: 'Site benchmark heatmap',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'Thirteen MPC refineries by eight KPI groups. Each cell is the z-score of that site for that group versus the fleet, so emerald cells mark leaders and rose cells mark laggards. The currently-selected refinery row is highlighted amber. Hovering any cell reveals the underlying score; clicking jumps to that KPI in the library. The diverging colour ramp goes rose → slate → emerald with hard clamps at ±3σ so a single outlier cannot wash out the rest of the grid.',
    dataSourceIds: [
      'edw-mpc',
      'mes-mpc',
      'pi-galveston',
      'pi-garyville',
      'pi-robinson',
      'rest-margin-svc',
    ],
    formulas: [
      {
        id: 'group-z-score',
        label: 'Group-level z-score',
        latex: 'z_{s,g} = \\frac{x_{s,g} - \\mu_g}{\\sigma_g}',
        plain: 'z(s,g) = (x_{s,g} − μ_g) / σ_g',
        inputs: [
          { symbol: 'x_{s,g}', label: 'site-s aggregate score in group-g', unit: 'group native', source: 'EDW kpi_daily aggregated by group' },
          { symbol: 'μ_g, σ_g', label: 'cross-site mean / SD over the 13 active refineries', unit: 'group native' },
        ],
        output: { symbol: 'z_{s,g}', label: 'cell z-score', unit: 'σ' },
        notes: 'Each KPI in a group is sign-flipped so higher-is-better; the group score is the equal-weighted mean of those normalised KPIs before the z transform.',
      },
      {
        id: 'diverging-colour',
        label: 'Diverging colour scale',
        plain:
          'rgba(z) = clamp(z, −3, +3) then\n           lerp( deepRose → roseAmber → slate, t = −clamp/3 ) if z < 0\n           lerp( slate → emerald, t = clamp/3 ) if z ≥ 0',
        inputs: [
          { symbol: 'z', label: 'cell z-score', unit: 'σ' },
        ],
        output: { symbol: 'rgba', label: 'cell tint' },
        notes: 'Hard-clamped at ±3σ so a single outlier site does not wash out the rest of the grid.',
      },
      {
        id: 'missing-data-handling',
        label: 'Missing-data handling',
        plain: 'if rows_g(s) < min_samples → cell = "—" (slate / no tint)',
        inputs: [
          { symbol: 'rows_g(s)', label: 'count of non-null daily samples in group g for site s' },
          { symbol: 'min_samples', label: 'minimum coverage threshold', source: '60 of 90 days = 67% default' },
        ],
        output: { symbol: 'cell render', label: 'tinted score | dash placeholder' },
        notes: 'Prevents thinly-instrumented sites (eg. recently acquired) from skewing the cross-fleet σ estimate.',
      },
      {
        id: 'row-sort',
        label: 'Per-row score and sort',
        plain: 'rowScore(s) = mean_g z_{s,g};   rows are rendered top-to-bottom unsorted to preserve the asset-registry order',
        inputs: [
          { symbol: 'z_{s,g}', label: 'cell z-scores', unit: 'σ' },
        ],
        output: { symbol: 'rowScore(s)', label: 'composite site score', unit: 'σ' },
        notes: 'rowScore is reserved for an upcoming sort-toggle — current build keeps registry order so the user can find their site by muscle memory.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Pareto frontier
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:pareto',
    label: 'Pareto frontier (top-12 gaps)',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'The twelve highest-uplift KPI gaps ranked by dollars per day if closed. Each row is one KPI: the amber bar is sized by uplift potential, the right-rail dollar figure is the daily prize, and the status pip carries forward from the parent KPI. The combined uplift across all twelve is shown above the list as a sanity-check on the size of the prize. Clicking a row jumps into the KPI library and opens the drill-down, so the prioritised list flows directly into the diagnostic.',
    dataSourceIds: [
      'rest-optimizer-svc',
      'rest-margin-svc',
      'edw-mpc',
      'mes-mpc',
    ],
    formulas: [
      {
        id: 'gap-dollars-per-day',
        label: 'Gap-to-best $/d uplift',
        latex: 'U_k = ( x^*_k - x_k ) \\cdot \\partial M / \\partial x_k \\cdot Q_{thru}',
        plain: 'uplift_$/d = (best_in_class − current) · ∂margin/∂kpi · throughput',
        inputs: [
          { symbol: 'best_in_class', label: 'top-quartile fleet target for the KPI', unit: 'KPI native', source: 'Solomon biennial benchmark or fleet 75th percentile' },
          { symbol: 'current', label: 'site KPI today', unit: 'KPI native' },
          { symbol: '∂margin/∂kpi', label: 'LP shadow price for the KPI', unit: '$/bbl per KPI unit', source: 'optimizer-svc shadow-price publish' },
          { symbol: 'throughput', label: 'site charge rate', unit: 'bbl/d', source: 'PI CDU FQI' },
        ],
        output: { symbol: 'U_k', label: 'expected daily uplift', unit: '$/d' },
        notes: 'Negative gaps (already at or above best) are excluded — only positive-uplift KPIs are eligible for the frontier.',
      },
      {
        id: 'top-n-truncation',
        label: 'Top-N truncation rule',
        plain: 'pareto = sort_desc(U_k) [ : 12 ]',
        inputs: [
          { symbol: 'U_k', label: 'uplift per KPI', unit: '$/d' },
        ],
        output: { symbol: 'pareto', label: 'ranked rows' },
        notes: 'N=12 chosen so the bar list fits in a single 800px-tall panel without scroll on 1080p.',
      },
      {
        id: 'cumulative-share',
        label: 'Cumulative-percent share',
        plain: 'cum%_i = 100 · Σ_{j ≤ i} U_j / Σ_k U_k',
        inputs: [
          { symbol: 'U_j', label: 'uplift of the j-th ranked KPI', unit: '$/d' },
        ],
        output: { symbol: 'cum%_i', label: 'cumulative share at rank i', unit: '%' },
        notes: 'The combined-uplift footer is exactly the denominator — the total prize across the twelve.',
      },
      {
        id: 'bar-scaling',
        label: 'Bar pixel scaling',
        plain: 'pct_i = 100 · U_i / max_k(U_k)',
        inputs: [
          { symbol: 'U_i', label: 'row uplift', unit: '$/d' },
          { symbol: 'max_k(U_k)', label: 'top-row uplift', unit: '$/d' },
        ],
        output: { symbol: 'pct_i', label: 'bar fill width', unit: '%' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Trend explorer
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:trend-explorer',
    label: 'Trend explorer',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'Three small-multiples panels you can pin to any KPI in the library — defaults are realised margin, Solomon EII, and mechanical availability. Each panel shows the current value, unit, target line, status pip, and a 90-day sparkline rendered taller than the library cards so the trend is legible. Pinning a custom KPI is a one-click change from the dropdown; the explorer survives reloads through the same persistence as the library. Use this as a "watch list" of three signals while you triage the rest of the page.',
    dataSourceIds: [
      'edw-mpc',
      'eventhubs-bus',
      'pi-galveston',
      'rest-margin-svc',
      'mes-mpc',
    ],
    formulas: [
      {
        id: 'aperture-resampling',
        label: 'Aperture resampling',
        plain: 'series_a(t) = mean( daily samples in window w_a(t) )',
        inputs: [
          { symbol: 'aperture a', label: 'sparkline window length', source: '90 days default' },
          { symbol: 'w_a', label: 'window stride', unit: 'days', source: '1-day default; KPI-specific overrides for noisy series' },
        ],
        output: { symbol: 'series_a(t)', label: 'resampled spark series', unit: 'KPI native' },
      },
      {
        id: 'panel-y-scale',
        label: 'Panel y-scale',
        plain: 'y_min = min(spark ∪ {target}) − ε;   y_max = max(spark ∪ {target}) + ε',
        inputs: [
          { symbol: 'spark', label: '90-day series', unit: 'KPI native' },
          { symbol: 'target', label: 'KPI target', unit: 'KPI native' },
          { symbol: 'ε', label: 'edge padding', source: '2% of span' },
        ],
        output: { symbol: '[y_min, y_max]', label: 'panel y range', unit: 'KPI native' },
        notes: 'Including the target in the range keeps it visible even when the realised series sits well above or below — the operator can see the gap immediately.',
      },
      {
        id: 'period-over-period',
        label: 'Period-over-period delta',
        plain: 'pop% = 100 · (mean(last 30d) − mean(prior 30d)) / |mean(prior 30d)|',
        inputs: [
          { symbol: 'series_a(t)', label: 'resampled series', unit: 'KPI native' },
        ],
        output: { symbol: 'pop%', label: '30-day P-o-P delta', unit: '%' },
        notes: 'Sign convention follows higherBetter so an up-arrow always means improving regardless of the underlying KPI direction.',
      },
      {
        id: 'pin-state',
        label: 'Pin-id resolution',
        plain: 'shown_k = lookup(pinIds[i]) ?? kpis[0]',
        inputs: [
          { symbol: 'pinIds[i]', label: 'i-th pinned KPI id', source: 'TrendExplorer pin state' },
        ],
        output: { symbol: 'shown_k', label: 'KPI rendered in panel i' },
        notes: 'When a pinned custom KPI is removed via the builder, the explorer fails open to the first KPI in the library rather than rendering an empty panel.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Custom KPI builder
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:custom-builder',
    label: 'Custom KPI builder',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'Spin up a synthetic KPI on the fly. Pick a label, group, unit, target, direction (uptrend / flat / downtrend / volatile), and volatility profile (low / medium / high). The new KPI gets a deterministic 90-day series synthesised from a stable seed, drops into the library, alert ribbon, Pareto, and trend explorer, and persists across reloads through localStorage. The persistence schema is intentionally narrow — the spec, not the materialised series — so the same custom KPI re-hydrates identically on every load.',
    dataSourceIds: [
      'edw-mpc',
      'eventhubs-bus',
      'rest-margin-svc',
      'rest-model-registry',
    ],
    formulas: [
      {
        id: 'spec-to-series',
        label: 'Spec → 90-day series synthesis',
        plain:
          'spark[i] = anchor(target) + drift(direction, i) + noise(volatility, seed, i)\n            for i ∈ [0, 89]',
        inputs: [
          { symbol: 'target', label: 'optional anchor value', unit: 'KPI native', source: 'builder form' },
          { symbol: 'direction', label: 'uptrend | flat | downtrend | volatile', source: 'builder form' },
          { symbol: 'volatility', label: 'low | medium | high', source: 'builder form' },
          { symbol: 'seed', label: 'deterministic RNG seed', source: 'hash(label) ⊕ Date.now() at create-time, then frozen' },
        ],
        output: { symbol: 'spark[0..89]', label: 'synthesised 90-day series', unit: 'KPI native' },
        notes: 'Seed is captured at creation time so the series is stable across reloads even though Date.now() changes — only the initial roll uses wall-clock time.',
      },
      {
        id: 'tone-classification',
        label: 'Tone inheritance from threshold',
        plain:
          'tone(value, target, higherBetter) =\n  ok      if (higherBetter ? value ≥ target : value ≤ target)\n  warn    if value within ±5% of target\n  danger  otherwise\n  neutral if target is undefined',
        inputs: [
          { symbol: 'value', label: 'last sample of synthesised series', unit: 'KPI native' },
          { symbol: 'target', label: 'optional target', unit: 'KPI native' },
          { symbol: 'higherBetter', label: 'direction polarity', source: 'builder checkbox' },
        ],
        output: { symbol: 'tone', label: 'ok | warn | danger | neutral' },
        notes: 'Re-uses the same classifyKpiTone helper as built-in KPIs — custom KPIs are first-class through the rest of the page.',
      },
      {
        id: 'per-site-jitter',
        label: 'Per-site value jitter',
        plain: 'site_value(s) = value + (rng_s − 0.5) · 2 · max(|value| · 0.06, 0.5)',
        inputs: [
          { symbol: 'value', label: 'series tail value', unit: 'KPI native' },
          { symbol: 'rng_s', label: 'site-keyed RNG draw on [0,1]', source: 'mulberry32 seeded with seed ⊕ 0x9e3779b1' },
        ],
        output: { symbol: 'site_value(s)', label: 'per-site value', unit: 'KPI native' },
        notes: 'Spreads custom KPIs across the 13 sites with a deterministic jitter so per-site bars look plausible without claiming any site-specific calculation.',
      },
      {
        id: 'persistence-schema',
        label: 'Persistence schema',
        plain:
          'PersistedCustomKpi {\n  id, label, group, unit, target?, higherBetter,\n  direction, volatility, seed\n}\nKpi = hydrateCustomKpi( PersistedCustomKpi )',
        inputs: [
          { symbol: 'localStorage key', label: '"prism.analytics.customKpis"', source: 'CUSTOM_KPI_STORAGE_KEY constant' },
        ],
        output: { symbol: 'Kpi[]', label: 'rehydrated KPIs at startup' },
        notes: 'Narrow spec → wide hydration. Keeping the persisted shape minimal means future schema changes only need a hydrator update, not a migration.',
      },
      {
        id: 'label-uniqueness',
        label: 'Label-uniqueness validator',
        plain: 'reject if label.trim().toLowerCase() ∈ existingLabels',
        inputs: [
          { symbol: 'existingLabels', label: 'lowercased label set across built-in + custom KPIs', source: 'allKpis.map(k => k.label).map(toLowerCase)' },
        ],
        output: { symbol: 'validation', label: 'ok | error("Label must be unique.")' },
        notes: 'Case-insensitive. Built-in labels are reserved so a custom KPI cannot shadow "Realized margin" by claiming the same name.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Data freshness rail
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'analytics:freshness',
    label: 'Data freshness rail',
    appSlug: 'analytics',
    appLabel: 'Analytics & KPIs',
    explanation:
      'A horizontal rail of source feeds — PI historians, Cognite CDF, EventHubs, EDW, SAP, TIPS, etc — with one tile per source showing name, short detail line, last-update age, and a status pip. Tile tone is driven by lag versus the source\'s SLA: green inside SLA, amber up to 2× SLA, red beyond. The rail is the trust ribbon of the whole Analytics page — if any KPI looks suspicious, the operator checks the rail to see whether the upstream feed went stale before chasing a real signal.',
    dataSourceIds: [
      'cognite-cdf',
      'eventhubs-bus',
      'edw-mpc',
      'pi-galveston',
      'sap-s4',
      'tips-terminals',
    ],
    formulas: [
      {
        id: 'lag-computation',
        label: 'Source lag',
        latex: 'lag = t_{now} - t_{last}',
        plain: 'lag_seconds = now() − last_event_ts',
        inputs: [
          { symbol: 't_now', label: 'wall-clock now', unit: 's', source: 'browser clock' },
          { symbol: 't_last', label: 'last successful event timestamp', unit: 's', source: 'connector heartbeat / source-side max(ts)' },
        ],
        output: { symbol: 'lag_seconds', label: 'feed lag', unit: 's' },
        notes: 'Rendered as the human-friendly "ago" string ("4s ago", "2m ago", "3h ago") — see the agoString helper in Analytics.data.',
      },
      {
        id: 'sla-tone',
        label: 'SLA-relative tone',
        plain:
          'tone =\n  ok      if lag < 1 · SLA_source\n  warn    if lag < 2 · SLA_source\n  danger  if lag ≥ 2 · SLA_source',
        inputs: [
          { symbol: 'lag', label: 'source lag', unit: 's' },
          { symbol: 'SLA_source', label: 'source freshness SLA', unit: 's', source: 'PI 1Hz → 5s, EventHubs → 30s, EDW → 24h, SAP → 4h, TIPS → 1h' },
        ],
        output: { symbol: 'tone', label: 'tile colour' },
        notes: 'Per-source SLA constants live next to the source registration in data-sources/* — change them there, not on the page.',
      },
      {
        id: 'heartbeat-coverage',
        label: 'Heartbeat coverage',
        plain: 'coverage% = 100 · count(heartbeats_last_hour) / expected(heartbeats_last_hour)',
        inputs: [
          { symbol: 'heartbeats_last_hour', label: 'connector heartbeat events received', source: 'rest-margin-svc / connector telemetry' },
          { symbol: 'expected', label: 'cadence-implied count', source: '3600 / cadence_seconds' },
        ],
        output: { symbol: 'coverage%', label: 'heartbeat coverage', unit: '%' },
        notes: 'Tile flips warn when coverage drops below 95% even if the most-recent event is fresh — surfaces dropouts that a single-sample lag check would miss.',
      },
      {
        id: 'detail-line',
        label: 'Detail line composition',
        plain: 'detail = "<rows last hour> rows · <bytes last hour>"',
        inputs: [
          { symbol: 'rows_last_hour', label: 'connector rows over the last 60 minutes', source: 'connector metrics' },
          { symbol: 'bytes_last_hour', label: 'compressed payload bytes over the last 60 minutes', source: 'connector metrics' },
        ],
        output: { symbol: 'detail', label: 'tile subtitle' },
        notes: 'Two numbers — throughput in rows and bytes — so a stuck-but-alive feed (heartbeats but no rows) is visually distinct from a healthy one.',
      },
    ],
  },
];
