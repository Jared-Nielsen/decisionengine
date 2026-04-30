// =============================================================================
// HEN Cleaning Scheduler — MINLP  (formula catalog)
//
// vizId scheme: `hen-cleaning:<viz-slug>`. The seven sections in the prototype:
//
//   1. kpi-strip          — top KPI tiles
//   2. preheat-train      — exchanger schematic with fouling tint
//   3. q-vs-dt            — Q vs ΔT clean-vs-current scatter
//   4. fouling-growth     — Rf(t) growth curves with cleans as resets
//   5. cleaning-gantt     — 26-week cleaning schedule
//   6. revenue-waterfall  — current loss → cleans → cost → net waterfall
//   7. binding-constraints— dual / shadow value table
//
// Math grounded in SRD §3.B.14 (HEN cleaning MINLP) and the Kern + Ebert-Panchal
// fouling and overall-U literature.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const henCleaningFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:kpi-strip',
    label: 'HEN cleaning KPI strip',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "These six tiles tell you in seconds whether the heat-exchanger network is earning what it should. Tracked exchangers and the fouled count give the size of the problem. Annual recovery is the dollars on the table if every shell is cleaned at the right time. Cleaning cost is what we'll spend to capture it. The two MTB tiles compare the current mean time between cleans to what the optimiser is recommending — when optimiser MTB is shorter than current, we're cleaning too rarely and leaving margin behind. Each tile carries a sparkline showing the recent trend.",
    formulas: [
      {
        id: 'recovery',
        label: 'Annualised duty recovery',
        plain: 'recovery = Σ_i (Q_clean_i − Q_current_i) · 8760 · margin_per_MWh',
        inputs: [
          { symbol: 'Q_clean_i', label: 'clean-state duty', unit: 'MW', source: 'process simulator' },
          { symbol: 'Q_current_i', label: 'fouled duty', unit: 'MW', source: 'PI heat-balance' },
          { symbol: 'margin_per_MWh', label: 'fuel substitution value', unit: '$/MWh', source: 'utilities tariff' },
        ],
        output: { symbol: 'recovery', label: 'annual recovery', unit: '$/yr' },
        notes: 'Headline KPI — the value pitch for the cleaning schedule.',
      },
      {
        id: 'mtb-clean',
        label: 'Mean time between cleans',
        plain: 'MTB = Σ Δt_clean / N_cleans',
        inputs: [
          { symbol: 'Δt_clean', label: 'inter-clean intervals', unit: 'd', source: 'cleaning schedule' },
        ],
        output: { symbol: 'MTB', label: 'mean interval', unit: 'd' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Pre-heat train
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:preheat-train',
    label: 'Pre-heat train schematic',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "This is the crude pre-heat train laid out the way it actually plumbs — cold crude on the left flowing through each shell into the desalter and on toward the CDU furnace. Each shell is tinted by how fouled it is: cyan when clean, amber as it dirties, rose when it is starving the train of duty. A red pip in the corner flags exchangers that have crossed the fouled threshold. The tiny bar under each shell visualises fouling resistance against its cap, and hovering surfaces the live duty, terminal ΔT, and days since the last clean. It is the operator's at-a-glance map of where the heat is being lost.",
    formulas: [
      {
        id: 'overall-U',
        label: 'Overall heat-transfer coefficient',
        latex: '\\frac{1}{U} = \\frac{1}{h_h} + R_f^h + \\frac{t_w}{k_w} + R_f^c + \\frac{1}{h_c}',
        plain: '1/U = 1/h_hot + Rf_hot + tw/kw + Rf_cold + 1/h_cold',
        inputs: [
          { symbol: 'h_h, h_c', label: 'film coefficients', unit: 'W/m²K', source: 'process model' },
          { symbol: 'R_f', label: 'fouling resistance', unit: 'm²K/W', source: 'PI delta-T trend + simulator' },
          { symbol: 't_w, k_w', label: 'wall thickness & conductivity', source: 'mechanical drawing' },
        ],
        output: { symbol: 'U', label: 'overall coefficient', unit: 'W/m²K' },
        references: ['Kern 1950 §5; Hewitt et al. 1994 §5.3'],
      },
      {
        id: 'fouling-tint',
        label: 'Fouling severity colour',
        plain: 'tint = lerp(cyan, amber, rose, R_f / R_f_max)',
        inputs: [
          { symbol: 'R_f / R_f_max', label: 'normalised fouling', unit: '0–1' },
        ],
        output: { symbol: 'rgb', label: 'shell tint' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Q vs ΔT
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:q-vs-dt',
    label: 'Q vs ΔT — lost-duty gap',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "Each tile is one exchanger plotted on the same axes — heat duty on the horizontal, terminal ΔT on the vertical. The cyan dot is where the shell sits when it is clean; the amber dot is where it sits today. The shaded rose rectangle between them is the lost-duty gap — the heat we should be capturing but aren't. The bigger that rectangle, the more value a clean would unlock. A small gap means the shell is not worth touching yet; a large gap on a shell flagged fouled is exactly the kind of unit the optimiser will push to the front of the schedule.",
    formulas: [
      {
        id: 'duty',
        label: 'Heat-exchanger duty',
        latex: 'Q = U\\,A\\,\\Delta T_{LM}',
        plain: 'Q = U · A · LMTD',
        inputs: [
          { symbol: 'U', label: 'overall coefficient', unit: 'W/m²K', source: 'see formula 1' },
          { symbol: 'A', label: 'heat-transfer area', unit: 'm²', source: 'mechanical' },
          { symbol: 'ΔT_LM', label: 'log-mean temperature difference', unit: 'K', source: 'PI inlet/outlet' },
        ],
        output: { symbol: 'Q', label: 'duty', unit: 'MW' },
      },
      {
        id: 'lmtd',
        label: 'Log-mean temperature difference',
        latex: '\\Delta T_{LM} = \\frac{\\Delta T_1 - \\Delta T_2}{\\ln(\\Delta T_1/\\Delta T_2)}',
        plain: 'LMTD = (ΔT1 − ΔT2) / ln(ΔT1/ΔT2)',
        inputs: [
          { symbol: 'ΔT1, ΔT2', label: 'terminal ΔT (hot-in − cold-out, hot-out − cold-in)', unit: 'K', source: 'PI temps' },
        ],
        output: { symbol: 'ΔT_LM', label: 'LMTD', unit: 'K' },
      },
      {
        id: 'lost-duty',
        label: 'Lost-duty gap',
        plain: 'ΔQ = Q_clean − Q_current = (U_clean − U_current) · A · LMTD',
        inputs: [
          { symbol: 'U_clean', label: 'clean-state U', unit: 'W/m²K' },
          { symbol: 'U_current', label: 'current U', unit: 'W/m²K', source: 'twin reconciliation' },
        ],
        output: { symbol: 'ΔQ', label: 'lost duty', unit: 'MW' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Fouling growth
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:fouling-growth',
    label: 'Fouling growth model',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "Every line is one exchanger's fouling resistance creeping upward over time as deposits build inside the tubes. The vertical drops are cleaning events — each one pushes the shell back down to a near-clean baseline before it starts fouling again. The dashed red line at the top is the cap above which duty loss becomes intolerable. The slope of each curve tells you how aggressively that shell fouls, and the spacing between drops is the cleaning cadence the optimiser is recommending. Hover the legend or any line to focus a single exchanger.",
    formulas: [
      {
        id: 'ebert-panchal',
        label: 'Ebert–Panchal fouling rate',
        latex: '\\frac{dR_f}{dt} = \\alpha\\,Re^{-0.66} Pr^{-0.33} e^{-E_a/(R T_f)} - \\gamma\\,\\tau_w',
        plain: 'dRf/dt = deposition − suppression  (Arrhenius − wall-shear term)',
        inputs: [
          { symbol: 'α, γ, E_a', label: 'fitted fouling parameters', source: 'twin-validated regression' },
          { symbol: 'T_f', label: 'film temperature', unit: 'K', source: 'PI / simulator' },
          { symbol: 'τ_w', label: 'wall shear stress', unit: 'Pa', source: 'CFD or correlation' },
        ],
        output: { symbol: 'dR_f/dt', label: 'fouling rate', unit: 'm²K/W·d' },
        references: ['Ebert & Panchal 1995 §3', 'stochastic.md §3.B.14'],
      },
      {
        id: 'cleaning-reset',
        label: 'Cleaning event reset',
        plain: 'R_f(t⁺) = R_f_residual    immediately after a clean at t⁻',
        inputs: [
          { symbol: 'R_f_residual', label: 'post-clean baseline', unit: 'm²K/W', source: 'cleaning vendor spec' },
        ],
        output: { symbol: 'R_f(t⁺)', label: 'reset value', unit: 'm²K/W' },
        notes: 'Drawn as a vertical drop on the chart at each cleaning binary z_{i,t} = 1.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Cleaning gantt (26-week schedule)
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:cleaning-gantt',
    label: 'Cleaning schedule — 26-week horizon',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "This Gantt is the optimiser's recommended cleaning calendar for the next twenty-six weeks. Each row is one exchanger; each solid bar is when the MILP wants the crew on that shell, with width showing the duration. Bars are coloured by priority — red for high-ROI cleans you should not slip, amber for medium, cyan for routine. The dashed amber rectangles are the slack windows in which the clean can drift without losing material value. The cyan vertical NOW line marks today, and the dollar amount on the right is the recovered margin from each clean. It is read as a workorder, top to bottom.",
    formulas: [
      {
        id: 'cleaning-binary',
        label: 'Cleaning decision (MILP)',
        plain: 'z_{i,t} ∈ {0,1};  Σ_t z_{i,t} ≤ N_max_i  for each exchanger i',
        inputs: [
          { symbol: 'z_{i,t}', label: 'clean-this-week binary', unit: 'bool', source: 'MILP binary' },
          { symbol: 'N_max_i', label: 'max cleans per horizon', source: 'maintenance policy' },
        ],
        output: { symbol: 'sched_i', label: 'cleaning weeks', unit: 'set' },
        references: ['stochastic.md §3.B.14'],
      },
      {
        id: 'crew-capacity',
        label: 'Crew capacity per week',
        plain: 'Σ_i z_{i,t} · k_i ≤ K_t   ∀t',
        inputs: [
          { symbol: 'k_i', label: 'crew-days for clean', unit: 'crew·d', source: 'work-order standard' },
          { symbol: 'K_t', label: 'crew availability', unit: 'crew·d/wk', source: 'maintenance roster' },
        ],
        output: { symbol: 'feas_t', label: 'crew feasibility', unit: 'bool' },
      },
      {
        id: 'priority',
        label: 'Priority colour (heuristic)',
        plain: 'priority_i = ΔQ_i · margin / cleaning_cost_i',
        inputs: [
          { symbol: 'ΔQ_i', label: 'lost duty', unit: 'MW' },
          { symbol: 'cleaning_cost_i', label: 'clean cost', unit: '$', source: 'work-order history' },
        ],
        output: { symbol: 'priority_i', label: 'ROI rank', unit: '$/$' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Revenue waterfall
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:revenue-waterfall',
    label: 'Revenue waterfall',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "The waterfall walks the dollar story of executing the cleaning plan. The first red bar is the current annualised duty loss we are eating with no action. The cyan bars are the recovery from each individual clean — the top six exchangers are broken out so you can see which shells move the needle, and the rest are bundled. The amber bar is the cleaning cost: crews, materials, and downtime opportunity. The final green bar on the right is the net horizon benefit — what the schedule is worth to the business. Connectors trace the running total so the build-up is easy to follow.",
    formulas: [
      {
        id: 'horizon-net',
        label: 'Horizon net benefit',
        plain: 'NET = Σ_i savings_i − Σ_i cost_i',
        inputs: [
          { symbol: 'savings_i', label: 'recovered margin', unit: '$', source: 'integrated ΔQ × margin × time' },
          { symbol: 'cost_i', label: 'cleaning + downtime cost', unit: '$', source: 'maint cost roll-up' },
        ],
        output: { symbol: 'NET', label: 'horizon net', unit: '$' },
      },
      {
        id: 'downtime-cost',
        label: 'Downtime opportunity cost',
        plain: 'C_downtime_i = throughput_lost_i · margin_per_bbl · clean_duration_i',
        inputs: [
          { symbol: 'throughput_lost_i', label: 'rate cut during clean', unit: 'bbl/d', source: 'twin model' },
          { symbol: 'clean_duration_i', label: 'days offline', unit: 'd', source: 'work-order standard' },
        ],
        output: { symbol: 'C_downtime_i', label: 'downtime cost', unit: '$' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Binding constraints
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hen-cleaning:binding-constraints',
    label: 'Binding constraints',
    appSlug: 'hen-cleaning',
    appLabel: 'HEN Cleaning',
    explanation:
      "These are the limits the optimiser is pressing against. Each row is one constraint — crew availability, downtime budget, allowable pressure drop, and so on — with a binding percentage and the shadow value, which is the dollars unlocked per unit of relaxation. A constraint at one hundred percent binding with a high shadow value is the single most valuable thing to negotiate: more crew-weeks, a longer outage window, a softer ΔP cap. Status pips and the bar colour show how active each is. The solver note underneath highlights the dominant binding row so the conversation with planning has a clear starting point.",
    formulas: [
      {
        id: 'shadow-value',
        label: 'Constraint shadow value',
        latex: 'y_i = \\partial NET / \\partial b_i',
        plain: 'shadow = $ unlocked per unit of constraint relaxation',
        inputs: [
          { symbol: 'b_i', label: 'constraint RHS (crew, downtime, ΔP)', unit: 'native', source: 'engine model' },
        ],
        output: { symbol: 'y_i', label: 'dual', unit: '$/(unit · horizon)' },
        notes: 'For MINLPs the dual is taken from the LP relaxation at the incumbent node.',
      },
      {
        id: 'iis-extraction',
        label: 'IIS-like infeasibility witness',
        plain: 'IIS = minimal subset of rows whose removal restores feasibility',
        inputs: [{ symbol: 'rows', label: 'binding row set', source: 'Gurobi `computeIIS`' }],
        output: { symbol: 'IIS', label: 'irreducible infeasible set' },
        references: ['stochastic.md §6 (recovery time from infeasibility)'],
      },
    ],
  },
];
