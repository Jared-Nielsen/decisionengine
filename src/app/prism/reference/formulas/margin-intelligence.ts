// =============================================================================
// Margin Intelligence  (formula catalog)
//
// vizId scheme: `margin-intelligence:<viz-slug>`. Eight prototype sections:
//
//   1. gauge          — radial realised vs plan vs theoretical gauge
//   2. waterfall      — plan-to-realised attribution waterfall
//   3. stream         — streaming realised/plan band with anomaly markers
//   4. actions        — prescriptive action queue (uplift × confidence rank)
//   5. heatmap        — 6 product × 14 day margin heatmap + today's mix
//   6. sites          — site scorecard (capture, delta, top driver)
//   7. spreads        — crack-ladder spread monitor (3-2-1, gas, diesel, jet, WTI-Brent, WCS-WTI)
//   8. reconciliation — daily margin closure waterfall (gross → certified net)
//
// Math grounded in Solomon margin attribution practice and the standard
// refining margin / capture-rate / VaR identities used elsewhere in PRISM
// (refinery-lp, margin-montecarlo, multi-site-decomp).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const marginIntelligenceFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Real-time margin gauge
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:gauge',
    label: 'Real-time margin gauge',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "This gauge tells you how many dollars per barrel the refinery is making right now. The amber arc is what we're realising. The cyan tick is the plan we promised at the start of the period. The dashed amber tick is the theoretical ceiling — what the LP says we could make if every unit ran perfectly with no quality giveaway. The capture-rate badge in the corner shows how close we are to that ceiling. If the realised arc is short of the cyan tick we're behind plan; if it's near the dashed tick we're capturing almost all of the available margin.",
    dataSourceIds: [
      'pi-galveston',
      'tips-terminals',
      'sap-s4',
      'argus-crude',
      'platts-products',
      'rest-margin-svc',
    ],
    formulas: [
      {
        id: 'realized-margin',
        label: 'Realised margin per barrel',
        latex: 'M_{real} = \\frac{R_{prod} - C_{crude} - C_{var}}{Q_{thru}}',
        plain: 'M_real = (Σ p_i · q_i  −  Σ c_j · f_j  −  C_var) / Q_thru',
        inputs: [
          { symbol: 'p_i, q_i', label: 'product price × volume', unit: '$/bbl, bbl', source: 'TIPS lifting + Argus/Platts settlement' },
          { symbol: 'c_j, f_j', label: 'crude cost × charge', unit: '$/bbl, bbl', source: 'SAP MM crude payments + custody tickets' },
          { symbol: 'C_var', label: 'variable opex (energy, catalyst, chems)', unit: '$', source: 'PI energy meters + SAP catalyst issues' },
          { symbol: 'Q_thru', label: 'crude charge to atmospheric', unit: 'bbl/d', source: 'PI FQI on CDU charge' },
        ],
        output: { symbol: 'M_real', label: 'realised margin', unit: '$/bbl' },
        notes: 'Reconciled to the production-accounting close at end of day; intra-day uses unreconciled custody flows.',
      },
      {
        id: 'plan-margin',
        label: 'Plan margin (LP-published)',
        plain: 'M_plan = LP optimum( prices_t, constraints_t )',
        inputs: [
          { symbol: 'prices_t', label: 'price deck', unit: '$/bbl', source: 'commercial planning deck (weekly)' },
          { symbol: 'constraints_t', label: 'unit availability + spec envelope', source: 'Aspen PIMS or Honeywell RPMS publish' },
        ],
        output: { symbol: 'M_plan', label: 'plan margin', unit: '$/bbl' },
        references: ['refinery-lp formula set'],
      },
      {
        id: 'theoretical-margin',
        label: 'Theoretical (perfect-capture) margin',
        plain: 'M_theo = LP optimum( prices_t, NO unit downtime, NO spec giveaway )',
        inputs: [
          { symbol: 'prices_t', label: 'price deck', unit: '$/bbl' },
        ],
        output: { symbol: 'M_theo', label: 'theoretical ceiling', unit: '$/bbl' },
        notes: 'Re-runs the planning LP with all reliability and quality constraints relaxed — the gap to plan is the capture-loss budget.',
      },
      {
        id: 'capture-rate',
        label: 'Capture rate',
        latex: '\\eta_{cap} = \\frac{M_{real}}{M_{theo}}',
        plain: 'capture% = 100 · M_real / M_theo',
        inputs: [
          { symbol: 'M_real, M_theo', label: 'realised, theoretical', unit: '$/bbl' },
        ],
        output: { symbol: 'η_cap', label: 'capture rate', unit: '%' },
        notes: 'Tone bands on the gauge: ok ≥ 92%, warn 85–92%, danger < 85%.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Margin attribution waterfall
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:waterfall',
    label: 'Margin attribution waterfall',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "The waterfall walks the plan baseline through every plus and minus driver to today's realised margin. Green bars are tailwinds — better prices, richer yields, lower energy. Red bars are headwinds — outages, spec giveaway, weak cracks. The cyan totals on the left and right are the plan and realised margins. You read it left-to-right and the dashed connectors show where the running total sits at each step. The biggest red bar is usually the right place to focus, and the biggest green bar is what to keep doing.",
    dataSourceIds: [
      'pi-galveston',
      'tips-terminals',
      'sap-s4',
      'argus-crude',
      'platts-products',
      'rest-margin-svc',
      'rest-optimizer-svc',
      'edw-mpc',
    ],
    formulas: [
      {
        id: 'attribution-decomposition',
        label: 'Plan → realised additive decomposition',
        plain: 'M_real = M_plan + Σ_k Δ_k    where Σ_k Δ_k = price + yield + energy + reliability + capture',
        inputs: [
          { symbol: 'M_plan', label: 'plan baseline', unit: '$/bbl' },
          { symbol: 'Δ_k', label: 'driver-k contribution', unit: '$/bbl', source: 'multi-site-decomp resolver' },
        ],
        output: { symbol: 'M_real', label: 'realised margin', unit: '$/bbl' },
        notes: 'Drivers are ordered by absolute size with negatives stacked after positives so the connector lines stay monotonic.',
        references: ['multi-site-decomp formula set §price-vs-volume'],
      },
      {
        id: 'price-effect',
        label: 'Price effect',
        plain: 'Δ_price = Σ_i (p_i_real − p_i_plan) · q_i_plan / Q_thru',
        inputs: [
          { symbol: 'p_i_real, p_i_plan', label: 'realised vs planned price', unit: '$/bbl', source: 'Argus/Platts vs commercial deck' },
          { symbol: 'q_i_plan', label: 'planned product volume', unit: 'bbl/d', source: 'LP solution' },
        ],
        output: { symbol: 'Δ_price', label: 'price contribution', unit: '$/bbl' },
      },
      {
        id: 'volume-yield-effect',
        label: 'Yield / volume effect',
        plain: 'Δ_yield = Σ_i p_i_plan · (q_i_real − q_i_plan) / Q_thru',
        inputs: [
          { symbol: 'q_i_real, q_i_plan', label: 'realised vs planned volume', unit: 'bbl/d', source: 'production accounting + LP solution' },
        ],
        output: { symbol: 'Δ_yield', label: 'yield contribution', unit: '$/bbl' },
        notes: 'Positive when high-margin product yields beat plan (eg. extra alkylate); negative on slate slip toward bottoms.',
      },
      {
        id: 'energy-reliability-effect',
        label: 'Energy & reliability effects',
        plain: 'Δ_energy = (EII_plan − EII_real) · price_fuel · Q_thru / Q_thru;  Δ_reliability = downtime_lost_margin / Q_thru',
        inputs: [
          { symbol: 'EII_plan, EII_real', label: 'Solomon EII', source: 'PI energy meters / Solomon ratings' },
          { symbol: 'downtime_lost_margin', label: 'downtime opportunity loss', unit: '$', source: 'reliability event ledger × LP shadow price' },
        ],
        output: { symbol: 'Δ_e, Δ_r', label: 'energy + reliability', unit: '$/bbl' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Streaming margin chart
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:stream',
    label: 'Streaming margin chart',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "This is the live margin signal across whichever window you pick — the last 24 hours, week, month, or year. The amber line is what we actually realised. The dashed cyan line is the plan, with a tinted band around it showing the noise tolerance. The Period over Period toggle overlays the previous window as a faded dashed line so you can see whether today is better or worse than the comparable window. Open circles flag anomaly points — a green ring means an unusually high margin, a red ring means an unusually low one. Anomalies use a deterministic two-sigma rule, not a forecast.",
    dataSourceIds: [
      'pi-galveston',
      'cognite-cdf',
      'eventhubs-bus',
      'argus-crude',
      'platts-products',
      'rest-margin-svc',
    ],
    formulas: [
      {
        id: 'aperture-resampling',
        label: 'Aperture resampling',
        plain: 'series_a(t) = mean( raw_minute samples in window w_a(t) )',
        inputs: [
          { symbol: 'aperture a', label: '24h | 1w | 1m | 1y', source: 'UI toggle' },
          { symbol: 'w_a', label: 'window length', unit: 'min', source: 'a → {1, 60, 1440, 10080} min' },
        ],
        output: { symbol: 'series_a(t)', label: 'resampled margin path', unit: '$/bbl' },
      },
      {
        id: 'plan-band',
        label: 'Plan envelope band',
        plain: 'band(t) = [ M_plan(t) − k·σ_a , M_plan(t) + k·σ_a ]',
        inputs: [
          { symbol: 'σ_a', label: 'aperture noise level', unit: '$/bbl', source: 'aperture config (24h: 0.35, 1w: 0.5, 1m: 0.8, 1y: 1.2)' },
          { symbol: 'k', label: 'envelope sigma multiplier', source: 'render config (k = 1.5 default)' },
        ],
        output: { symbol: 'band(t)', label: 'plan tolerance band', unit: '$/bbl' },
      },
      {
        id: 'pop-overlay',
        label: 'Period-over-period overlay',
        plain: 'M_prev(t) = M_real( t − Δa )    where Δa is the aperture length',
        inputs: [
          { symbol: 'Δa', label: 'previous-window offset', unit: 'min' },
        ],
        output: { symbol: 'M_prev(t)', label: 'prior-period margin', unit: '$/bbl' },
        notes: 'Rendered as a dashed translucent line behind the current series.',
      },
      {
        id: 'anomaly-marker',
        label: 'Anomaly marker rule',
        plain: 'flag(t) = "high"  if M_real(t) > μ_a + 2·σ_a;\n         "low"   if M_real(t) < μ_a − 2·σ_a',
        inputs: [
          { symbol: 'μ_a, σ_a', label: 'rolling mean / SD over aperture', unit: '$/bbl' },
        ],
        output: { symbol: 'flag(t)', label: 'high | low | none' },
        notes: 'Deterministic ±2σ rule on the resampled series — distinct from probabilistic VaR alerts in margin-montecarlo.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Prescriptive action queue
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:actions',
    label: 'Prescriptive action queue',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "The optimiser is constantly looking for moves that would put more dollars on the table. Each row in this list is one such move, ranked by expected daily uplift. You can see the lever — the actual control change being proposed — the optimiser that produced it, the unit and site it applies to, and a confidence percentage. Higher confidence means the model is more sure the move will land. The expiry timer counts down the operating window the move is valid in; once it lapses the offer is withdrawn. Accept commits the move into the control loop; Inspect opens the supporting evidence.",
    dataSourceIds: [
      'rest-optimizer-svc',
      'rest-model-registry',
      'apc-galveston',
      'apc-garyville',
      'mes-mpc',
      'cognite-cdf',
    ],
    formulas: [
      {
        id: 'expected-uplift',
        label: 'Expected uplift per day',
        latex: 'U_a = \\eta_{conf} \\cdot \\Delta M_a \\cdot Q_{thru}',
        plain: 'uplift_$/d = confidence% · Δ_margin($/bbl) · throughput(bbl/d)',
        inputs: [
          { symbol: 'Δ_margin', label: 'LP shadow-price improvement from accepting the move', unit: '$/bbl', source: 'optimizer run (refinery-lp / yield-minlp / rl-setpoint)' },
          { symbol: 'confidence%', label: 'optimiser confidence', unit: '%', source: 'model calibration / RL Q-value variance' },
          { symbol: 'throughput', label: 'unit charge rate', unit: 'bbl/d', source: 'PI FQI on the affected unit' },
        ],
        output: { symbol: 'U_a', label: 'expected daily uplift', unit: '$/d' },
        notes: 'Queue ranks actions by U_a descending, breaking ties by ascending expiry to surface the most time-sensitive lever first.',
      },
      {
        id: 'rank-score',
        label: 'Action rank score',
        plain: 'rank_a = U_a · w_severity · e^{ −t_expire / τ }',
        inputs: [
          { symbol: 'w_severity', label: 'severity weight (ok=1, warn=1.4, danger=2)', source: 'governance policy' },
          { symbol: 't_expire', label: 'minutes until offer expires', unit: 'min', source: 'optimizer publish' },
          { symbol: 'τ', label: 'expiry decay constant', unit: 'min', source: '60 min default' },
        ],
        output: { symbol: 'rank_a', label: 'rank score', unit: '$/d-effective' },
      },
      {
        id: 'confidence-tone',
        label: 'Confidence-bar colour',
        plain: 'tone = ok if conf ≥ 80%, warn if 65–80%, danger < 65%',
        inputs: [{ symbol: 'conf', label: 'confidence%', unit: '%' }],
        output: { symbol: 'tone', label: 'bar colour' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Margin heatmap + product mix
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:heatmap',
    label: 'Margin heatmap',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "The grid shows dollar-per-barrel margin contribution by product over the last fourteen days. Each row is a product and each column is a day, with today on the right edge highlighted in amber. Greener cells beat plan, redder cells lag. Below the grid is today's volumetric product mix — what share of total throughput each product made up. Reading them together tells you whether your weak margin came from a weak product slate, a weak price environment for a particular product, or both.",
    dataSourceIds: [
      'tips-terminals',
      'sap-s4',
      'platts-products',
      'lab-lims-products',
      'rest-margin-svc',
      'edw-mpc',
    ],
    formulas: [
      {
        id: 'product-day-margin',
        label: 'Product × day margin contribution',
        plain: 'cell(p, d) = (price_p,d − blendcost_p,d) · q_p,d / Q_thru,d',
        inputs: [
          { symbol: 'price_p,d', label: 'realised product price', unit: '$/bbl', source: 'Argus/Platts settlement' },
          { symbol: 'blendcost_p,d', label: 'blendcost basis (crude + variable)', unit: '$/bbl', source: 'production-accounting allocation' },
          { symbol: 'q_p,d', label: 'product volume', unit: 'bbl', source: 'TIPS / custody tickets' },
          { symbol: 'Q_thru,d', label: 'crude charge', unit: 'bbl', source: 'PI CDU FQI' },
        ],
        output: { symbol: 'cell(p,d)', label: '$/bbl margin contribution', unit: '$/bbl' },
        notes: 'Cell tone tints emerald above plan and rose below; the rightmost column (today) carries an amber border so it reads as the head of the strip.',
      },
      {
        id: 'diverging-color',
        label: 'Diverging colour scale',
        plain: 'rgba = lerp( rose, slate, emerald, (cell − cell_min) / (cell_max − cell_min) )',
        inputs: [
          { symbol: 'cell_min, cell_max', label: 'global heatmap range', unit: '$/bbl' },
        ],
        output: { symbol: 'rgba', label: 'cell tint' },
      },
      {
        id: 'today-mix',
        label: "Today's product mix share",
        plain: 'share_p = q_p,today / Σ_k q_k,today',
        inputs: [
          { symbol: 'q_p,today', label: 'product volume today', unit: 'bbl/d', source: 'production accounting' },
        ],
        output: { symbol: 'share_p', label: '% of total throughput', unit: '%' },
        notes: 'Drawn as a single horizontal bar under the heatmap so margin and volume share are visible together.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Site scorecard
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:sites',
    label: 'Site scorecard',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "The seven active refineries are ranked side-by-side. For each you can see capacity, what it realised today, what plan was, the dollar delta, the capture rate, and the single biggest driver of its margin gap. The status pip on the right turns green for sites running ahead, amber for slight misses, and red for material misses. The top-driver column is the cheat sheet — it tells you which lever each site needs to focus on first. The fleet roll-up at the top shows the capacity-weighted average.",
    dataSourceIds: [
      'pi-galveston',
      'pi-garyville',
      'pi-robinson',
      'tips-terminals',
      'sap-s4',
      'rest-margin-svc',
      'edw-mpc',
    ],
    formulas: [
      {
        id: 'site-capture',
        label: 'Per-site capture rate',
        plain: 'capture_s = 100 · M_real,s / M_theo,s',
        inputs: [
          { symbol: 'M_real,s', label: 'site realised margin', unit: '$/bbl', source: 'site production accounting' },
          { symbol: 'M_theo,s', label: 'site theoretical margin', unit: '$/bbl', source: 'site planning LP relaxed' },
        ],
        output: { symbol: 'capture_s', label: 'site capture rate', unit: '%' },
      },
      {
        id: 'site-delta',
        label: 'Realised vs plan delta',
        plain: 'Δ_s = M_real,s − M_plan,s',
        inputs: [
          { symbol: 'M_real,s, M_plan,s', label: 'site realised vs plan', unit: '$/bbl' },
        ],
        output: { symbol: 'Δ_s', label: 'site margin delta', unit: '$/bbl' },
        notes: 'Status tone: ok if Δ ≥ 0, warn if −0.50 ≤ Δ < 0, danger if Δ < −0.50.',
      },
      {
        id: 'top-driver',
        label: 'Top driver selector',
        plain: 'top_driver_s = argmax_k |Δ_k,s|    over the 5 attribution drivers',
        inputs: [
          { symbol: 'Δ_k,s', label: 'driver-k contribution at site s', unit: '$/bbl', source: 'multi-site-decomp resolver' },
        ],
        output: { symbol: 'top_driver_s', label: 'dominant gap driver' },
        notes: 'Surfaces the single most material lever at each site — the value the operator should focus on first.',
        references: ['multi-site-decomp formula set §driver-decomposition'],
      },
      {
        id: 'fleet-roll-up',
        label: 'Fleet capacity-weighted roll-up',
        plain: 'M_real,fleet = Σ_s (cap_s · M_real,s) / Σ_s cap_s',
        inputs: [
          { symbol: 'cap_s', label: 'site capacity', unit: 'kbpd', source: 'asset registry' },
        ],
        output: { symbol: 'M_real,fleet', label: 'fleet realised margin', unit: '$/bbl' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Spread monitor + crack ladder
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:spreads',
    label: 'Spread monitor + crack ladder',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      'Six tiles cover the cracks and crude differentials that drive refining margin: the simple-refinery 3-2-1 crack, single-product cracks for gasoline, diesel and jet, and the WTI-Brent and WCS-WTI crude differentials. Each tile shows a thirty-day sparkline plus the current value and how far it sits from the trailing thirty-day mean. Tone shifts to green when a spread breaks above its trailing band — favourable for the refiner — and red when it collapses below. This is the lens for the price environment your margin is being earned in.',
    dataSourceIds: ['argus-crude', 'platts-products', 'rest-margin-svc'],
    formulas: [
      {
        id: 'crack-3-2-1',
        label: '3-2-1 crack spread',
        plain: 'crack_321 = (2·gasoline + 1·distillate) / 3 − WTI',
        inputs: [
          { symbol: 'gasoline', label: 'RBOB front-month', unit: '$/bbl', source: 'CME / Platts' },
          { symbol: 'distillate', label: 'ULSD or HOH front-month', unit: '$/bbl', source: 'CME / Argus' },
          { symbol: 'WTI', label: 'WTI Cushing front-month', unit: '$/bbl', source: 'CME' },
        ],
        output: { symbol: 'crack_321', label: '3-2-1 crack', unit: '$/bbl' },
        notes: 'Industry-standard simple-refinery proxy; refinement levers (FCC severity, naphtha reformer) bias the realised mix away from this 2:1 ratio.',
      },
      {
        id: 'product-crack',
        label: 'Single-product crack',
        plain: 'crack_p = price_p − price_crude',
        inputs: [
          { symbol: 'price_p', label: 'product price', unit: '$/bbl' },
          { symbol: 'price_crude', label: 'reference crude price', unit: '$/bbl', source: 'WTI for inland sites, Brent / LLS for coastal' },
        ],
        output: { symbol: 'crack_p', label: 'product-crude spread', unit: '$/bbl' },
      },
      {
        id: 'crude-differential',
        label: 'Crude differential (eg WTI-Brent, WCS-WTI)',
        plain: 'diff = price_a − price_b',
        inputs: [
          { symbol: 'price_a, price_b', label: 'crude prices', unit: '$/bbl', source: 'Argus / Platts assessments' },
        ],
        output: { symbol: 'diff', label: 'crude differential', unit: '$/bbl' },
      },
      {
        id: 'trailing-band',
        label: '30-day trailing band + tone',
        plain: 'band30 = [ μ_30 − σ_30 , μ_30 + σ_30 ];\ntone = "ok" if current ≥ band30.high, "danger" if ≤ band30.low, else "neutral"',
        inputs: [
          { symbol: 'μ_30, σ_30', label: '30-day mean, SD of the spread', unit: '$/bbl' },
        ],
        output: { symbol: 'tone', label: 'tile colour' },
        notes: 'Card tile turns emerald on rich spreads (favourable for the refiner) and rose on collapses; neutral inside the trailing band.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 8. Reconciliation (daily margin closure)
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-intelligence:reconciliation',
    label: 'Reconciliation — daily margin closure',
    appSlug: 'margin-intelligence',
    appLabel: 'Margin Intelligence',
    explanation:
      "This waterfall is the closing of the books — gross margin minus custody losses, unaccounted volumes, variable opex, and accruals to arrive at a certified net daily margin. Custody loss is the gap between what was metered into the refinery and what was metered out; unaccounted is the residual closure error after tank inventory swings. The two badges underneath flag whether either is breaching its threshold. The certified net is what flows into the daily P&L the controller signs off the next morning.",
    dataSourceIds: [
      'flowcal-marine',
      'flowcal-pipe',
      'tips-terminals',
      'sap-s4',
      'pi-galveston',
      'edw-mpc',
    ],
    formulas: [
      {
        id: 'gross-margin',
        label: 'Gross margin ($M)',
        plain: 'GM_$M = (R_prod − C_crude) / 1e6',
        inputs: [
          { symbol: 'R_prod', label: 'product revenue', unit: '$', source: 'TIPS lifting' },
          { symbol: 'C_crude', label: 'crude payments', unit: '$', source: 'SAP MM crude invoices' },
        ],
        output: { symbol: 'GM_$M', label: 'gross margin', unit: '$M/d' },
      },
      {
        id: 'custody-loss',
        label: 'Custody loss',
        plain: 'custody_loss% = (Σ ticket_in − Σ ticket_out) / Σ ticket_in · 100',
        inputs: [
          { symbol: 'ticket_in, ticket_out', label: 'metered receipts vs deliveries', unit: 'bbl', source: 'Flowcal + custody tickets' },
        ],
        output: { symbol: 'custody_loss%', label: 'custody loss', unit: '%' },
        notes: 'Drawn as the first negative bar in the waterfall; threshold 0.5% before the cell tone turns amber.',
      },
      {
        id: 'unaccounted',
        label: 'Unaccounted % (closure error)',
        plain: 'unaccounted% = | Σ in − Σ out − ΔTank | / Σ in · 100',
        inputs: [
          { symbol: 'Σ in', label: 'metered crude + intermediate receipts', unit: 'bbl' },
          { symbol: 'Σ out', label: 'metered product deliveries', unit: 'bbl' },
          { symbol: 'ΔTank', label: 'tankage opening − closing inventory', unit: 'bbl', source: 'tank gauges' },
        ],
        output: { symbol: 'unaccounted%', label: 'unaccounted %', unit: '%' },
        notes: 'Targeted < 0.30%; values above 1% trigger a closure-investigation flag and reroute the tile to danger tone.',
        references: ['production-accounting formula set §mass-balance'],
      },
      {
        id: 'certified-net',
        label: 'Certified net margin',
        plain: 'CNM_$M = GM_$M − custody_$M − unaccounted_$M − var_opex_$M − accruals_$M',
        inputs: [
          { symbol: 'var_opex_$M', label: 'variable opex', unit: '$M/d', source: 'PI energy meters + SAP catalyst issues' },
          { symbol: 'accruals_$M', label: 'royalty + freight accruals', unit: '$M/d', source: 'SAP FI accrual ledger' },
        ],
        output: { symbol: 'CNM_$M', label: 'certified net margin', unit: '$M/d' },
        notes: 'Final waterfall total — what flows to the daily P&L close and is signed off by the controller after T+1.',
      },
    ],
  },
];
