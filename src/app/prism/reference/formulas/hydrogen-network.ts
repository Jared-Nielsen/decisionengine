// =============================================================================
// Hydrogen Network Optimization (MINLP)  (formula catalog)
//
// vizId scheme: `hydrogen-network:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip          — top KPI tiles
//   2. network-graph      — producer / consumer / purifier graph
//   3. pinch-diagram      — composite-curve pinch diagram
//   4. feasible-region    — purity × pressure feasible polytope
//   5. allocation-table   — flow / purity / pressure allocation table
//   6. psa-cycle-gantt    — PSA bed cycle gantt
//   7. cost-decomposition — cost stack (SMR vs purchased H2 vs PSA…)
//
// Math grounded in SRD §3.B.16 (hydrogen network MINLP) and the El-Halwagi /
// Linnhoff hydrogen-pinch tradition (Alves & Towler 2002).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const hydrogenNetworkFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:kpi-strip',
    label: 'Hydrogen KPI strip',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "These six tiles are the headline read on how the hydrogen network is performing right now. You see network recovery, average product purity, vent flow, merchant import, total daily H2 spend, and the marginal H2 dual price all at a glance. Each tile carries a sparkline against the prior shift so you can tell whether the metric is drifting better or worse. The status pip shifts amber or red when the value breaks its operating envelope. If recovery is slipping or vent is climbing, this strip is the first place it shows up.",
    formulas: [
      {
        id: 'h2-cost',
        label: 'Total hydrogen cost',
        latex: 'C_{H_2} = \\sum_s c_s F_s + c_{purch}\\,F_{purch} + c_{vent}\\,F_{vent}',
        plain: 'cost = Σ producer_cost·flow + import_cost·import + vent_penalty·vent',
        inputs: [
          { symbol: 'c_s', label: 'producer marginal cost', unit: '$/scf', source: 'SMR / reformer cost roll-up' },
          { symbol: 'F_s', label: 'producer flow', unit: 'MMscfd', source: 'MINLP decision' },
          { symbol: 'c_purch', label: 'merchant H2 price', unit: '$/scf', source: 'industrial-gas tariff' },
          { symbol: 'c_vent', label: 'vent penalty', unit: '$/scf', source: 'env / governance config' },
        ],
        output: { symbol: 'C_H2', label: 'total H2 spend', unit: '$/d' },
      },
      {
        id: 'recovery-fraction',
        label: 'Network recovery fraction',
        plain: 'η = (total_consumer_demand) / (total_producer_make + import)',
        inputs: [
          { symbol: 'demand', label: 'consumer H2 draw', unit: 'MMscfd' },
          { symbol: 'make', label: 'on-site production', unit: 'MMscfd' },
          { symbol: 'import', label: 'merchant import', unit: 'MMscfd' },
        ],
        output: { symbol: 'η', label: 'recovery', unit: '0–1' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Network graph
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:network-graph',
    label: 'Hydrogen network graph',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "The graph lays the hydrogen network out left to right: producers and SMRs on the far left, the PSA purifier in the middle, hydrotreaters and other consumers on the right, and any vent or fuel-gas sinks at the far edge. Pipes are coloured by mole-percent H2 purity, from rusty amber for low-purity offgas through to bright cyan for high-purity product. Pipe width scales with flow in MMscfd, so the dominant arteries are obvious. The numbers floating on each pipe are the optimised flow and purity from the MINLP solve. If you see flow heading into the sink column it means the optimiser is venting hydrogen, which is almost always a flag for the operator.",
    formulas: [
      {
        id: 'flow-balance',
        label: 'Node mass balance',
        latex: '\\sum_{i \\to n} F_{i,n} = \\sum_{n \\to j} F_{n,j} + V_n',
        plain: 'Σ in = Σ out + vent   (per node n)',
        inputs: [
          { symbol: 'F_{i,n}', label: 'arc flow', unit: 'MMscfd', source: 'MINLP decision' },
          { symbol: 'V_n', label: 'vent (slack)', unit: 'MMscfd', source: 'MINLP decision' },
        ],
        output: { symbol: 'res_n', label: 'imbalance', unit: 'MMscfd' },
        notes: 'Vent term is penalised in the objective; non-zero vent is a UI red flag.',
      },
      {
        id: 'purity-mixing',
        label: 'Purity mixing (nonlinear)',
        latex: 'y_n \\sum_{i\\to n} F_{i,n} = \\sum_{i\\to n} y_i F_{i,n}',
        plain: 'mixed_purity · total_in = Σ in_purity · in_flow',
        inputs: [
          { symbol: 'y_i', label: 'arc purity', unit: 'mol%', source: 'analyzer / MINLP' },
          { symbol: 'F_{i,n}', label: 'arc flow', unit: 'MMscfd' },
        ],
        output: { symbol: 'y_n', label: 'mixed purity at n', unit: 'mol%' },
        notes:
          'This row is the source of MINLP nonlinearity (bilinear y · F). Recycle loops induce cycles in the bilinear graph.',
        references: ['stochastic.md §3.B.16', 'Alves & Towler 2002 §3'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Pinch diagram
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:pinch-diagram',
    label: 'Hydrogen pinch diagram',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "This is the classic Alves and Towler hydrogen pinch construction. The amber stair-step is cumulative supply by purity — how much hydrogen you have available at every purity level. The violet stair-step is cumulative demand. Where the two curves touch is the pinch point, marked by the dashed cyan line. Anywhere the demand curve sits to the right of the supply curve above the pinch, you must import merchant hydrogen — that gap is your import floor. Below the pinch you have surplus producer hydrogen, which is why the panel reports a positive surplus value. The pinch tells you whether the network is purity-constrained or quantity-constrained.",
    formulas: [
      {
        id: 'composite-curves',
        label: 'Composite source / sink curves',
        plain: 'For each purity level y, source(y) = Σ F_s · 1{y_s ≥ y};  sink(y) = Σ F_d · 1{y_d ≥ y}',
        inputs: [
          { symbol: 'y_s, F_s', label: 'producer purity / flow', source: 'analyzer + MINLP' },
          { symbol: 'y_d, F_d', label: 'consumer demand purity / flow', source: 'consumer specs' },
        ],
        output: { symbol: '(SC,SK)(y)', label: 'composite curves' },
        references: ['Alves & Towler 2002 §3 (pinch construction)'],
      },
      {
        id: 'pinch-purity',
        label: 'Pinch purity (network bottleneck)',
        plain: 'y_pinch = argmin_y { source(y) − sink(y) ≥ 0 }',
        inputs: [
          { symbol: 'source(y), sink(y)', label: 'composite curves' },
        ],
        output: { symbol: 'y_pinch', label: 'pinch purity', unit: 'mol%' },
        notes:
          'Below pinch: surplus producer; above pinch: surplus consumer demand → import or upgrade.',
      },
      {
        id: 'min-import',
        label: 'Minimum merchant import',
        plain: 'F_import_min = max(0, sink_total − source_total above pinch)',
        inputs: [{ symbol: 'sink_total/source_total', label: 'cumulative supply/demand above y_pinch' }],
        output: { symbol: 'F_import_min', label: 'merchant H2 floor', unit: 'MMscfd' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Feasible region
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:feasible-region',
    label: 'Feasible region polytope',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "Every consumer has a minimum H2 purity and minimum inlet pressure spec — fall below either one and the unit cannot run. Plot purity on the x-axis and pressure on the y-axis and those constraints carve out a feasible polygon, drawn here in amber. The grey dot is where the hydrocracker makeup is operating right now. The cyan dot with the halo is the MINLP optimum, and the dashed arrow shows the move the optimiser is recommending. Staying inside the polygon means the consumer is happy; the optimum will usually sit on a constraint edge because that is where margin is maximised. If the current point is outside the polygon, the unit is being starved.",
    formulas: [
      {
        id: 'purity-pressure-bounds',
        label: 'Consumer purity / pressure spec',
        plain: 'y_d ≥ y_d_min  AND  P_d ≥ P_d_min',
        inputs: [
          { symbol: 'y_d', label: 'inlet purity to consumer', unit: 'mol%' },
          { symbol: 'P_d', label: 'inlet pressure to consumer', unit: 'psig', source: 'PI: U:HDS:H2_HDR_P' },
          { symbol: 'y_d_min, P_d_min', label: 'consumer minimum spec', source: 'unit licensor' },
        ],
        output: { symbol: 'feas_d', label: 'consumer feasibility', unit: 'bool' },
        notes:
          'Plotted as a 2-D polytope (purity × pressure). Operating point must be inside the feasible region.',
      },
      {
        id: 'compressor-curve',
        label: 'Compressor head/flow curve (quadratic)',
        latex: 'H = a - b\\,Q^2',
        plain: 'head = a − b · flow²',
        inputs: [
          { symbol: 'a, b', label: 'compressor curve coefficients', source: 'twin-fit on PI history' },
          { symbol: 'Q', label: 'compressor inlet flow', unit: 'MMscfd', source: 'PI: U:RECY:Q' },
        ],
        output: { symbol: 'H', label: 'developed head', unit: 'ft·lbf/lbm' },
        references: ['stochastic.md §3.B.15'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Allocation table
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:allocation-table',
    label: 'Allocation table',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "The matrix is the readable form of the MINLP solution: every source on a row, every consumer on a column, and the optimal flow in MMscfd in each cell. Cell tint deepens with flow size, so the heavy arteries jump out. The tiny green bar under each flow shows how much link slack remains — capacity headroom on that source-to-consumer route. The right-hand supply column tells you how much of each source's make is being used versus available, and the bottom row confirms each consumer is getting enough hydrogen to meet its demand. Green totals at the bottom mean the consumer is satisfied; rose means it is short.",
    formulas: [
      {
        id: 'allocation-row',
        label: 'Per-arc allocation',
        plain: 'arc_{i,j}: (F*, y*, P*, $)   with $ = c_arc · F*',
        inputs: [
          { symbol: 'F*', label: 'optimal flow', unit: 'MMscfd' },
          { symbol: 'y*', label: 'optimal purity', unit: 'mol%' },
          { symbol: 'P*', label: 'optimal pressure', unit: 'psig' },
          { symbol: 'c_arc', label: 'arc unit cost (compression)', unit: '$/MMscf', source: 'energy roll-up' },
        ],
        output: { symbol: 'row_{i,j}', label: 'rendered allocation row' },
      },
      {
        id: 'utilisation',
        label: 'Arc utilisation vs capacity',
        plain: 'util = F* / F_max',
        inputs: [
          { symbol: 'F_max', label: 'arc capacity (compressor / piping)', unit: 'MMscfd', source: 'asset registry' },
        ],
        output: { symbol: 'util', label: 'utilisation', unit: '%' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. PSA cycle gantt
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:psa-cycle-gantt',
    label: 'PSA cycle gantt',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "A pressure-swing adsorber runs four beds in a phased Skarstrom cycle so that one bed is always producing high-purity hydrogen while the others are regenerating. The gantt chart shows what each bed is doing across the eight-minute cycle: adsorbing, pressurising, equalising, blowing down, purging, or repressurising. Each bed is offset by two minutes so product flow stays continuous downstream. The colour swatches in the legend correspond to each step. If you see two beds in the same step at the same time, the schedule is degraded and product flow will be choppy. The recovery percentage in the corner is what fraction of feed hydrogen is actually captured as product.",
    formulas: [
      {
        id: 'psa-recovery',
        label: 'PSA recovery vs purity (Skarstrom-style)',
        plain: 'R = R0 · (1 − exp(−k·(y_in − y_min)))',
        inputs: [
          { symbol: 'y_in', label: 'PSA feed purity', unit: 'mol%', source: 'analyzer' },
          { symbol: 'y_min', label: 'cut-off purity', unit: 'mol%', source: 'PSA datasheet' },
          { symbol: 'R0, k', label: 'recovery curve fit', source: 'twin-fit' },
        ],
        output: { symbol: 'R', label: 'PSA H2 recovery', unit: '0–1' },
        references: ['Skarstrom 1960; Ruthven 1994 §6'],
      },
      {
        id: 'cycle-binary',
        label: 'Bed-step assignment (MILP)',
        plain: 'Σ_step z_{b,step,t} = 1   (each bed in exactly one step per slot t)',
        inputs: [
          { symbol: 'z_{b,step,t}', label: 'bed-step indicator', unit: 'bool', source: 'MILP binary' },
        ],
        output: { symbol: 'sched_b', label: 'bed schedule' },
        notes:
          'Steps = adsorb / equalize-up / blow-down / purge / repressurise. Phase shifts between beds keep H2 product flow continuous.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Cost decomposition
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'hydrogen-network:cost-decomposition',
    label: 'Cost decomposition',
    appSlug: 'hydrogen-network',
    appLabel: 'Hydrogen Network',
    explanation:
      "This panel compares the total daily hydrogen cost stack before and after the MINLP optimisation. Each row is one component of cost — SMR variable cost, the reformer H2 credit, PSA energy and tail-gas value, merchant import, vent penalty, and compression power. The grey bar is the baseline operation and the amber bar is the optimised plan. Negative bars are credits, where a stream is paying you back rather than costing you. The green delta on the right of each row shows how many dollars per day the optimiser is saving on that line item. The total at the bottom is the bottom-line spend before and after, and the delta there is the headline hydrogen-network savings number.",
    formulas: [
      {
        id: 'cost-stack',
        label: 'Total-cost decomposition',
        plain: 'C = C_SMR + C_reformer + C_PSA + C_purchase + C_vent + C_compression',
        inputs: [
          { symbol: 'C_SMR', label: 'SMR variable cost', unit: '$/d', source: 'energy + feed roll-up' },
          { symbol: 'C_reformer', label: 'reformer H2-credit', unit: '$/d', source: 'reformer model' },
          { symbol: 'C_PSA', label: 'PSA energy + tail-gas value', unit: '$/d', source: 'PSA model' },
          { symbol: 'C_purchase', label: 'merchant H2', unit: '$/d', source: 'tariff × import' },
          { symbol: 'C_compression', label: 'compressor power', unit: '$/d', source: 'PI: U:RECY:KW × elec' },
        ],
        output: { symbol: 'C_total', label: 'total H2 spend', unit: '$/d' },
      },
      {
        id: 'marginal-h2',
        label: 'Marginal H2 dual price',
        latex: '\\lambda_{H_2} = \\partial C / \\partial F_{import}',
        plain: 'λ_H2 = $/MMscf if one extra MMscfd of H2 were available',
        inputs: [
          { symbol: 'C', label: 'objective', unit: '$/d' },
          { symbol: 'F_import', label: 'import flow', unit: 'MMscfd' },
        ],
        output: { symbol: 'λ_H2', label: 'marginal H2 value', unit: '$/MMscf' },
        notes:
          'Equals the dual on the import-availability constraint at the optimum. Feeds back into reformer / SMR severity decisions.',
      },
    ],
  },
];
