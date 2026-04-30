// =============================================================================
// Feedstock Intelligence  (formula catalog)
//
// vizId scheme: `feedstock-intelligence:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip            — six headline KPI tiles for the crude basket
//   2. assay-radar          — 8-axis crude assay fingerprint (radar)
//   3. basket-scatter       — delivered cost vs realized uplift bubble chart
//   4. distillation-curves  — TBP cumulative boiling-point curves with cuts
//   5. source-heatmap       — monthly inbound volumes by origin basin
//   6. spread-monitor       — key crude differentials with 60-day mean reference
//   7. optionality-tree     — crude → carrier → terminal → refinery flow value
//
// Math grounded in standard crude-evaluation practice (API/sulfur/TAN-driven
// netback economics, ASTM D2887 simulated distillation, basket Pareto frontier
// analysis) and the supply-chain optionality lens used in crude-stochastic.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const feedstockIntelligenceFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Feedstock KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:kpi-strip',
    label: 'Feedstock KPI strip',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      "These six tiles summarise the state of the crude basket in one glance. The first cluster shows what we are paying — the volume-weighted delivered cost of every barrel running through the CDU and how that compares to the marker. The middle tiles describe basket composition — share of sour barrels, the API-gravity weighted average, and the implied uplift versus the published price deck. The last tiles flag stress points — open contract length and the day's largest origin shift. Each tile carries a short sparkline of the last twenty-four readings and a status pip that turns amber or red when the value moves outside its planning band.",
    dataSourceIds: [
      'rest-margin-svc',
      'edw-mpc',
      'argus-crude',
      'platts-products',
      'sap-s4',
      'tips-terminals',
    ],
    formulas: [
      {
        id: 'weighted-basket-cost',
        label: 'Volume-weighted basket cost',
        latex: 'C_{basket} = \\frac{\\sum_i v_i \\cdot c_i}{\\sum_i v_i}',
        plain: 'C_basket = Σ_i (v_i · c_i) / Σ_i v_i',
        inputs: [
          { symbol: 'v_i', label: 'delivered volume of crude i', unit: 'bbl/d', source: 'TIPS custody tickets + SAP MM receipts' },
          { symbol: 'c_i', label: 'delivered cost (FOB + freight + diff)', unit: '$/bbl', source: 'SAP MM crude payments + Argus assessments' },
        ],
        output: { symbol: 'C_basket', label: 'volume-weighted basket cost', unit: '$/bbl' },
        notes: 'Reported intraday on un-reconciled custody flows; closed at month-end on reconciled SAP invoices.',
      },
      {
        id: 'sour-share',
        label: 'Sour share of basket',
        plain: 'sour% = 100 · Σ_{i : S_i ≥ 0.5%} v_i / Σ_i v_i',
        inputs: [
          { symbol: 'S_i', label: 'sulfur weight % of crude i', unit: 'wt%', source: 'lab assay (LIMS)' },
          { symbol: 'v_i', label: 'delivered volume', unit: 'bbl/d' },
        ],
        output: { symbol: 'sour%', label: 'sour-share', unit: '%' },
        notes: 'Cutoff convention: ≥ 0.5 wt% S = sour, ≥ 1.5 wt% S = high-sour. Drives SRU and amine-loop loading.',
      },
      {
        id: 'dilution-adjusted-cost',
        label: 'Dilution-adjusted basket cost',
        plain: 'C_diladj = (Σ_i v_i · c_i + Σ_j v_dil,j · c_dil,j) / (Σ_i v_i + Σ_j v_dil,j)',
        inputs: [
          { symbol: 'v_dil,j, c_dil,j', label: 'diluent volume × cost', unit: 'bbl/d, $/bbl', source: 'SAP MM diluent purchases + Argus condensate assessments' },
        ],
        output: { symbol: 'C_diladj', label: 'dilution-adjusted basket cost', unit: '$/bbl' },
        notes: 'Required for dilbit and heavy-sour parcels — separates the heavy crude price from the embedded condensate cost.',
      },
      {
        id: 'realized-uplift',
        label: 'Realised basket uplift vs deck',
        plain: 'uplift = (M_real − M_deck) where M_deck = LP optimum( deck prices, basket )',
        inputs: [
          { symbol: 'M_real', label: 'realised margin from running this basket', unit: '$/bbl', source: 'rest-margin-svc' },
          { symbol: 'M_deck', label: 'deck-implied LP margin', unit: '$/bbl', source: 'planning LP run on the published deck' },
        ],
        output: { symbol: 'uplift', label: 'basket uplift vs deck', unit: '$/bbl' },
      },
      {
        id: 'kpi-tone',
        label: 'KPI status banding',
        plain: 'tone = ok if value ∈ [μ_band − σ_band, μ_band + σ_band]; warn if ±2σ; danger otherwise',
        inputs: [
          { symbol: 'μ_band, σ_band', label: 'tile-specific 30-day reference mean & SD', unit: 'tile units' },
        ],
        output: { symbol: 'tone', label: 'tile colour' },
        notes: 'Each tile carries its own threshold table — basket cost vs deck price, sour-share vs SRU envelope, etc.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Crude assay radar
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:assay-radar',
    label: 'Crude assay radar',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      'The radar overlays each selected crude as an eight-pointed polygon — API gravity, sulfur, TAN, vanadium, nickel, distillate cut percent, RVP, and viscosity. Every axis is normalised to the basket range so the polygons are directly comparable: a wider polygon means a richer, easier-to-process barrel; a narrow one with sharp lobes near sulfur or metals is a problem barrel that constrains downstream units. Click a chip in the legend to add or remove a crude. The polygon area is a quick proxy for processing value, but read each axis on its own — sulfur and metals matter more for unit envelopes than for total richness.',
    dataSourceIds: [
      'lab-lims-products',
      'lab-galveston',
      'cognite-cdf',
      'rest-model-registry',
      'sap-s4',
    ],
    formulas: [
      {
        id: 'axis-normalisation',
        label: 'Per-axis range normalisation',
        latex: 'x^*_{i,k} = \\frac{x_{i,k} - x_{k,min}}{x_{k,max} - x_{k,min}}',
        plain: 'x*_i,k = (x_i,k − min_k) / (max_k − min_k)    clamped to [0, 1]',
        inputs: [
          { symbol: 'x_i,k', label: 'raw assay reading of crude i on axis k', unit: 'axis units', source: 'LIMS assay record' },
          { symbol: 'min_k, max_k', label: 'basket-wide min / max for axis k', unit: 'axis units', source: 'rolling 12-month assay window' },
        ],
        output: { symbol: 'x*_i,k', label: 'unit-scaled axis value' },
        notes: 'Some axes are inverted at render time so "good" always pushes outward (sulfur and metals are inverted; API and distillate cut are not).',
      },
      {
        id: 'inverted-axes',
        label: 'Inverted-axis convention',
        plain: 'x*_i,k = 1 − raw_norm_i,k    for k ∈ {sulfur, TAN, vanadium, nickel, viscosity}',
        inputs: [
          { symbol: 'raw_norm_i,k', label: 'normalised reading on a "lower-is-better" axis', source: 'normalisation step' },
        ],
        output: { symbol: 'x*_i,k', label: 'inverted axis value' },
        notes: 'Keeps the visual mental model "bigger polygon = better crude" consistent across mixed-sign axes.',
      },
      {
        id: 'polygon-area',
        label: 'Richness proxy (polygon area)',
        plain: 'A_i = ½ · Σ_k (r_i,k · r_i,k+1) · sin(2π/N)    over N=8 axes',
        inputs: [
          { symbol: 'r_i,k', label: 'normalised radius on axis k', unit: 'unit (0..1)' },
          { symbol: 'N', label: 'number of radar axes', source: 'fixed at 8' },
        ],
        output: { symbol: 'A_i', label: 'polygon area', unit: 'unit² (0..π)' },
        notes: 'Useful as a tie-breaker but not a substitute for axis-level inspection — a "fat sulfur lobe" can dominate area without being economically attractive.',
      },
      {
        id: 'cdu-friendliness-score',
        label: 'CDU-friendliness composite',
        plain: 'CDU_i = w_API·x*_API + w_S·x*_S + w_TAN·x*_TAN + w_metals·x*_metals',
        inputs: [
          { symbol: 'w_·', label: 'site-specific weight (sums to 1)', source: 'Solomon-style benchmark + plant feed envelope' },
        ],
        output: { symbol: 'CDU_i', label: 'CDU-friendliness score', unit: 'unit (0..1)' },
        notes: 'Shown in the chip subtitle; biased toward axes the site is constrained on.',
        references: ['refinery-lp formula set §feed-envelope'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Crude basket scatter — cost vs uplift
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:basket-scatter',
    label: 'Crude basket scatter — cost vs uplift',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      'Each bubble is one crude in the available basket, plotted by what it costs delivered (x-axis) versus the realised margin uplift it produces (y-axis). The bubble area scales with available volume and the colour codes the origin region. Above the dashed zero line is uplift-positive territory: those barrels make money against the planning deck. Below it they destroy value. The Pareto frontier — the upper-left envelope of the bubbles — is the procurement target: cheaper than every alternative at the same uplift, or richer than every alternative at the same cost.',
    dataSourceIds: [
      'argus-crude',
      'platts-products',
      'rest-margin-svc',
      'rest-optimizer-svc',
      'lab-lims-products',
      'tips-terminals',
    ],
    formulas: [
      {
        id: 'bubble-coords',
        label: 'Bubble coordinates',
        plain: '(x_i, y_i) = ( c_i, M_real,i − M_deck,i )',
        inputs: [
          { symbol: 'c_i', label: 'delivered cost', unit: '$/bbl', source: 'Argus assessment + freight' },
          { symbol: 'M_real,i − M_deck,i', label: 'realised vs deck margin uplift', unit: '$/bbl', source: 'rest-margin-svc' },
        ],
        output: { symbol: '(x_i, y_i)', label: 'plot coordinates', unit: '$/bbl × $/bbl' },
      },
      {
        id: 'bubble-area',
        label: 'Bubble area scaling',
        latex: 'A_i = A_{min} + (A_{max} - A_{min}) \\cdot \\frac{v_i - v_{min}}{v_{max} - v_{min}}',
        plain: 'A_i = A_min + (A_max − A_min) · (v_i − v_min) / (v_max − v_min)',
        inputs: [
          { symbol: 'v_i', label: 'available volume', unit: 'kbbl' },
          { symbol: 'A_min, A_max', label: 'render bubble-area bounds', unit: 'px²', source: '36, 576 px² default' },
        ],
        output: { symbol: 'A_i', label: 'rendered bubble area', unit: 'px²' },
        notes: 'Linear in volume so visual share matches procurable share; switch to sqrt for highly-skewed baskets.',
      },
      {
        id: 'pareto-frontier',
        label: 'Pareto frontier (upper-left hull)',
        plain: 'P = { i : ¬∃ j with c_j ≤ c_i AND uplift_j ≥ uplift_i AND (c_j < c_i OR uplift_j > uplift_i) }',
        inputs: [
          { symbol: 'c_i, uplift_i', label: 'cost, uplift coordinates', unit: '$/bbl' },
        ],
        output: { symbol: 'P', label: 'set of non-dominated crudes' },
        notes: 'Renderable as a polyline; non-Pareto crudes are dominated and are first candidates to drop on the next basket reset.',
      },
      {
        id: 'region-colour',
        label: 'Region colour mapping',
        plain: 'colour_i = REGION_COLOR[ region(i) ]    e.g. WCSB → graphite, Bakken → amber, Mid-East → cyan',
        inputs: [
          { symbol: 'region(i)', label: 'origin region', source: 'SAP material master' },
        ],
        output: { symbol: 'colour_i', label: 'fill / stroke colour' },
      },
      {
        id: 'risk-adjusted-uplift',
        label: 'Risk-adjusted uplift (CVaR-style)',
        plain: 'uplift_RA,i = uplift_i − λ · σ_uplift,i',
        inputs: [
          { symbol: 'σ_uplift,i', label: 'rolling 90-day uplift SD', unit: '$/bbl' },
          { symbol: 'λ', label: 'risk-aversion weight', source: 'governance policy (0.5 default)' },
        ],
        output: { symbol: 'uplift_RA,i', label: 'risk-adjusted uplift', unit: '$/bbl' },
        notes: 'Optional overlay; reranks bubbles by penalising volatile uplift names. Aligns with the crude-stochastic basket-CVaR view.',
        references: ['crude-stochastic formula set §cvar-basket'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Distillation TBP curves
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:distillation-curves',
    label: 'Distillation TBP curves',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      'Each curve is a true-boiling-point distribution for one crude — cumulative volume distilled as you walk up in temperature. Steeper sections mean a fatter cut at that boiling range. The dashed vertical guides mark naphtha, kero/jet, diesel, and AGO cut points so you can read off how much of each fraction a crude yields directly. A curve that climbs fast through the naphtha-diesel range is a "light, easy" crude; one that loiters until the AGO line is bottoms-heavy and will load up the FCC and coker. Click chips to compare crudes head-to-head.',
    dataSourceIds: [
      'lab-lims-products',
      'lab-galveston',
      'rest-model-registry',
      'cognite-cdf',
    ],
    formulas: [
      {
        id: 'tbp-cumulative',
        label: 'TBP cumulative distillation',
        latex: 'F_i(T) = \\int_{T_0}^{T} f_i(\\tau)\\,d\\tau',
        plain: 'F_i(T) = ∫ from T_0 to T  of  f_i(τ) dτ        with F_i(T_max) = 1',
        inputs: [
          { symbol: 'f_i(τ)', label: 'volumetric distillation density', unit: '1/°F', source: 'ASTM D2887 simulated distillation' },
          { symbol: 'T_0, T_max', label: 'IBP, FBP', unit: '°F', source: 'lab assay' },
        ],
        output: { symbol: 'F_i(T)', label: 'cumulative volume fraction', unit: 'unit (0..1)' },
        notes: 'Drawn as a monotone non-decreasing curve from (T_0, 0) to (T_max, 1). Slope at any point is the local TBP density.',
      },
      {
        id: 'cut-yields',
        label: 'Cut-yield by boiling range',
        plain: 'yield_cut,a→b,i = F_i(T_b) − F_i(T_a)',
        inputs: [
          { symbol: 'T_a, T_b', label: 'cut start / end temperatures', unit: '°F', source: 'site cut-point catalog (naphtha 350°F, kero 530°F, diesel 700°F, AGO 1050°F)' },
        ],
        output: { symbol: 'yield_cut,a→b,i', label: 'cut volumetric yield', unit: 'vol fraction' },
        notes: 'Reflects the physical separation only; refinery-LP applies blending and reformer/FCC conversion to get marketable product yields.',
      },
      {
        id: 'midboiling-point',
        label: 'Mid-boiling point of a cut',
        plain: 'T_mid,i = F_i^{-1}(  F_i(T_a) + 0.5·yield_cut,a→b,i  )',
        inputs: [
          { symbol: 'F_i^{-1}', label: 'inverse cumulative TBP curve', source: 'derived from F_i(T)' },
        ],
        output: { symbol: 'T_mid,i', label: 'cut mid-BP', unit: '°F' },
        notes: 'Used to assign crude-specific cut indices (CI) for the swing-cut LP linkage.',
      },
      {
        id: 'sample-rendering',
        label: 'Curve sampling for render',
        plain: 'pts_i = { ( T_k , F_i(T_k) ) : k = 0..N_render }     N_render ≈ 32',
        inputs: [
          { symbol: 'N_render', label: 'render resolution', source: 'fixed at 32 points' },
        ],
        output: { symbol: 'pts_i', label: 'screen-space polyline samples' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Source heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:source-heatmap',
    label: 'Source heatmap',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      "Rows are origin basins — WCSB, Bakken, Permian, USGC waterborne, foreign — and columns are months. Each cell shows the inbound volume in thousand barrels per day, with brighter amber meaning more barrels. The colour scale is diverging around the basket-mean so cool cells lag and warm cells lead. The pattern tells you how diversified the supply book is: a wide warm row means a basin is dominating the slate and concentration risk is rising; a sudden cold cell flags an interrupted lane. Read down a column for a single month's regional split, across a row for one basin's trajectory.",
    dataSourceIds: [
      'tips-terminals',
      'sap-s4',
      'ais-marine',
      'flowcal-marine',
      'flowcal-pipe',
      'ferc-noms',
    ],
    formulas: [
      {
        id: 'monthly-bpd',
        label: 'Monthly inbound volume',
        plain: 'cell(r, m) = Σ_{i ∈ basin r}  v_i,m / days_in_month_m',
        inputs: [
          { symbol: 'v_i,m', label: 'crude i delivered volume in month m', unit: 'bbl', source: 'TIPS lifting + Flowcal custody + FERC noms' },
        ],
        output: { symbol: 'cell(r, m)', label: 'inbound rate', unit: 'kbpd' },
      },
      {
        id: 'diverging-colour',
        label: 'Diverging colour around basket mean',
        plain: 'tint(c) = lerp( cool, neutral, warm,  ( c − μ_basket ) / σ_basket )    clamped to ±3σ',
        inputs: [
          { symbol: 'μ_basket, σ_basket', label: 'basket-wide mean / SD across all cells', unit: 'kbpd' },
        ],
        output: { symbol: 'tint(c)', label: 'cell tint' },
        notes: 'Avoids a "dim/everything" effect when one basin dwarfs others — cool/warm reads off the basket centre, not zero.',
      },
      {
        id: 'export-share',
        label: 'Export-share per row',
        plain: 'export_share_r = Σ_m cell(r, m) / Σ_{r\', m} cell(r\', m)',
        inputs: [
          { symbol: 'cell(r, m)', label: 'row × month volume', unit: 'kbpd' },
        ],
        output: { symbol: 'export_share_r', label: 'basin share of total inbound', unit: '%' },
      },
      {
        id: 'concentration-index',
        label: 'Herfindahl concentration index',
        plain: 'HHI = Σ_r ( export_share_r )²',
        inputs: [
          { symbol: 'export_share_r', label: 'basin share', unit: '%' },
        ],
        output: { symbol: 'HHI', label: 'Herfindahl-Hirschman index', unit: 'unit (0..10000)' },
        notes: 'Crosses 2500 → "concentrated" book; surfaces in the optionality view as a diversification target.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Spread monitor
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:spread-monitor',
    label: 'Spread monitor',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      "Each tile is one crude differential — the price gap between two grades. Because feedstock economics live in the spread, not the absolute, this is what the procurement desk watches. The tile shows a sparkline of the recent path, the current value, the 60-day mean, and the deviation from that mean. A widening spread on a discount grade is a buy signal; a collapsing one means the cheap barrel just got expensive. The dashed line on the sparkline is the 60-day mean reference so you can read the swing visually in one glance.",
    dataSourceIds: ['argus-crude', 'platts-products', 'rest-margin-svc'],
    formulas: [
      {
        id: 'spread-definition',
        label: 'Pairwise spread',
        plain: 'spread(t) = price_a(t) − price_b(t)',
        inputs: [
          { symbol: 'price_a(t), price_b(t)', label: 'crude reference prices', unit: '$/bbl', source: 'Argus / Platts assessments' },
        ],
        output: { symbol: 'spread(t)', label: 'differential', unit: '$/bbl' },
        notes: 'Sign convention: heavy minus light or sour minus sweet — discount grades produce negative spreads.',
      },
      {
        id: 'rolling-stats',
        label: '60-day rolling mean and SD',
        latex: '\\mu_{60}(t) = \\frac{1}{60}\\sum_{k=0}^{59} s(t-k);\\quad \\sigma_{60}(t) = \\sqrt{ \\frac{1}{60}\\sum_{k=0}^{59} (s(t-k) - \\mu_{60})^2 }',
        plain: 'μ_60(t) = (1/60) · Σ_{k=0..59} s(t−k);  σ_60(t) = √( mean of ( s − μ_60 )² )',
        inputs: [
          { symbol: 's(t)', label: 'spread time series', unit: '$/bbl' },
        ],
        output: { symbol: 'μ_60, σ_60', label: 'rolling mean / SD', unit: '$/bbl' },
        notes: 'Trailing window — does not look ahead. Updated daily on the close.',
      },
      {
        id: 'tile-tone',
        label: 'Tile tone rule',
        plain: 'tone = ok    if  current ≥ μ_60 + σ_60\n       danger if current ≤ μ_60 − σ_60\n       neutral otherwise',
        inputs: [
          { symbol: 'current', label: 'latest spread reading', unit: '$/bbl' },
        ],
        output: { symbol: 'tone', label: 'tile colour' },
        notes: 'Green = differential favouring the refiner (deeper discount or richer crack); red = collapsing toward parity.',
      },
      {
        id: 'mean-reversion-z',
        label: 'Mean-reversion z-score',
        plain: 'z(t) = ( s(t) − μ_60(t) ) / σ_60(t)',
        inputs: [
          { symbol: 's(t), μ_60, σ_60', label: 'spread & rolling stats', unit: '$/bbl' },
        ],
        output: { symbol: 'z(t)', label: 'standardised deviation' },
        notes: '|z| > 2 surfaces a mean-reversion alert; the procurement desk uses it to time forward locks.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Optionality tree
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'feedstock-intelligence:optionality-tree',
    label: 'Optionality tree',
    appSlug: 'feedstock-intelligence',
    appLabel: 'Feedstock Intelligence',
    explanation:
      "The tree walks every barrel from origin crude → carrier → terminal → refinery. Line weight scales with barrels-per-day so the dominant lanes are immediately visible; line colour is amber for uplift-positive routes and grey for marginal ones. The mid-line label shows the realised dollar-per-barrel uplift earned on that hop. Total option value across the tree is what the supply book is worth versus the deck — a few thick amber spines mean the value is concentrated and fragile; many thinner spines mean the book is diversified. Use it to see which lane to grow and which to thin.",
    dataSourceIds: [
      'rest-optimizer-svc',
      'sirion-clm',
      'ais-marine',
      'tips-terminals',
      'flowcal-marine',
      'sap-s4',
      'rest-margin-svc',
    ],
    formulas: [
      {
        id: 'edge-flow',
        label: 'Edge flow rate',
        plain: 'bpd_uv = Σ_{parcel p assigned to (u→v)}  v_p / horizon_days',
        inputs: [
          { symbol: 'v_p', label: 'parcel volume', unit: 'bbl', source: 'SIRION contracts + AIS-confirmed lifts' },
          { symbol: 'horizon_days', label: 'planning horizon', source: '30 days default' },
        ],
        output: { symbol: 'bpd_uv', label: 'edge flow', unit: 'bbl/d' },
        notes: 'Stroke width is a monotone function of bpd; the heaviest line in the panel is the carrying lane.',
      },
      {
        id: 'edge-uplift',
        label: 'Realised uplift on edge',
        plain: 'uplift_uv = ( netback_v − cost_FOB,u − freight_uv − terminal_v ) / barrel',
        inputs: [
          { symbol: 'netback_v', label: 'realised netback at refinery v', unit: '$/bbl', source: 'rest-margin-svc' },
          { symbol: 'cost_FOB,u', label: 'FOB cost at origin u', unit: '$/bbl', source: 'Argus + SAP MM' },
          { symbol: 'freight_uv', label: 'voyage / pipe tariff', unit: '$/bbl', source: 'SIRION-CLM tariff schedule + AIS-derived voyage days' },
          { symbol: 'terminal_v', label: 'terminal & demurrage', unit: '$/bbl', source: 'TIPS terminal fee schedule' },
        ],
        output: { symbol: 'uplift_uv', label: 'realised uplift on this edge', unit: '$/bbl' },
        notes: 'Sign drives the colour: positive lights amber, negative shows grey-on-grey to discourage growth.',
      },
      {
        id: 'option-value',
        label: 'Total option value',
        latex: 'V_{opt} = \\sum_{(u,v) \\in E} bpd_{uv} \\cdot uplift_{uv}',
        plain: 'V_opt = Σ_{(u,v) ∈ E}  bpd_uv · uplift_uv',
        inputs: [
          { symbol: 'E', label: 'set of active edges in the tree' },
        ],
        output: { symbol: 'V_opt', label: 'total option value', unit: '$/d' },
        notes: 'Headline number for the panel — the daily dollar-value of the supply book over the deck.',
      },
      {
        id: 'route-diversity',
        label: 'Route diversity (Shannon)',
        latex: 'H = -\\sum_c p_c \\cdot \\log_2 p_c',
        plain: 'H = − Σ_c  p_c · log₂(p_c)    where p_c = bpd carried by carrier c / total bpd',
        inputs: [
          { symbol: 'p_c', label: 'carrier share', unit: '%' },
        ],
        output: { symbol: 'H', label: 'route diversity', unit: 'bits' },
        notes: 'Read alongside option value — the desk targets high-V_opt with high-H so the book is rich AND robust to a carrier outage.',
      },
      {
        id: 'fragility-index',
        label: 'Fragility index (top-edge concentration)',
        plain: 'frag = max_{(u,v)} ( bpd_uv ) / Σ bpd',
        inputs: [
          { symbol: 'bpd_uv', label: 'edge flows', unit: 'bbl/d' },
        ],
        output: { symbol: 'frag', label: 'top-lane share', unit: '%' },
        notes: 'frag > 35% triggers a diversification recommendation in the optimiser action queue.',
      },
    ],
  },
];
