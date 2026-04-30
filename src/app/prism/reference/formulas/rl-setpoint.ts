// =============================================================================
// RL Setpoint Policy (Closed-Loop)  (formula catalog)
//
// vizId scheme: `rl-setpoint:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip         — top KPI tiles
//   2. reward-curve      — episode reward learning curve with ±σ band
//   3. policy-heatmap    — recommended action across 2D state slice
//   4. rollout-trace     — state / reward / action trace over a rollout
//   5. action-histogram  — per-controller action distribution
//   6. safety-dashboard  — constraint-violation count + shielding
//   7. backcast-overlay  — RL vs operator-baseline backcast scatter
//
// Math grounded in SRD §3.E.32 (setpoint policy learning) and standard PPO/SAC
// references (Schulman et al. 2017; Haarnoja et al. 2018).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const rlSetpointFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:kpi-strip',
    label: 'RL KPI strip',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "These six tiles are the headline scoreboard for the closed-loop policy. You can read off the average episodic return the agent is collecting in the twin, the inference latency the policy serves at, the constraint violation rate, the share of moves the safety shield had to clamp, and the lift over the operator baseline. Each tile carries a short sparkline of the last training window so you can tell at a glance whether a metric is trending up or down. Amber, cyan, and green tones map to the standard PRISM ok and warn bands. The strip is the first thing to glance at before drilling into any of the panels below.",
    formulas: [
      {
        id: 'episode-return',
        label: 'Episodic return (training KPI)',
        latex: 'G = \\sum_{t=0}^{T} \\gamma^t r_t',
        plain: 'return = Σ γ^t · r_t   (discounted reward)',
        inputs: [
          { symbol: 'r_t', label: 'instantaneous reward', unit: '$/hr', source: 'twin simulator' },
          { symbol: 'γ', label: 'discount factor', source: 'training config (0.99 default)' },
          { symbol: 'T', label: 'episode length', unit: 'steps', source: 'training config' },
        ],
        output: { symbol: 'G', label: 'episode return', unit: '$' },
      },
      {
        id: 'inference-latency',
        label: 'Inference latency',
        plain: 'latency = wall-clock( forward(π_θ, s) )',
        inputs: [{ symbol: 'forward(π_θ, s)', label: 'policy forward pass', source: 'serving runtime' }],
        output: { symbol: 'latency', label: 'inference time', unit: 'ms' },
        notes: 'SLA per nav.ts: < 200 ms.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Reward curve
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:reward-curve',
    label: 'Episode reward learning curve',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "This curve tells you whether the policy is actually learning. The amber line is the mean episodic return as training proceeds; the shaded band around it is plus or minus one standard deviation across recent episodes. A healthy run climbs steeply early, narrows its band, and plateaus at a value well above the operator baseline. The dashed cyan marker shows where epsilon decay flips the agent from exploration into exploitation, after which you expect the band to tighten further. If the line stalls or the band stays wide, the reward shaping or hyper-parameters need attention.",
    formulas: [
      {
        id: 'reward-fn',
        label: 'Reward function (control-friendly margin)',
        plain: 'r_t = margin_t − w_rate · ||Δa_t||² − w_dist · Σ max(0, c(s_t) − ε)²',
        inputs: [
          { symbol: 'margin_t', label: 'instantaneous $/hr', unit: '$/hr', source: 'twin simulator' },
          { symbol: 'Δa_t', label: 'setpoint move', unit: 'native', source: 'policy' },
          { symbol: 'c(s_t)', label: 'constraint distance', unit: 'native', source: 'twin simulator' },
          { symbol: 'w_rate, w_dist', label: 'penalty weights', source: 'training config' },
        ],
        output: { symbol: 'r_t', label: 'shaped reward', unit: '$/hr equivalent' },
        notes: 'Penalises rate-of-change and constraint encroachment; mirrors the SRD framing.',
        references: ['stochastic.md §3.E.32'],
      },
      {
        id: 'rolling-mean-band',
        label: 'Rolling mean ±σ',
        plain: 'μ_k = (1/W) Σ_{t∈window} G_t;  σ_k = √( (1/W) Σ (G_t − μ_k)² )',
        inputs: [
          { symbol: 'G_t', label: 'episodic return', unit: '$' },
          { symbol: 'W', label: 'rolling window', source: 'render config (50 episodes)' },
        ],
        output: { symbol: '(μ_k, σ_k)', label: 'smoothed curve' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Policy heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:policy-heatmap',
    label: 'Policy heatmap',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "The grid shows what the trained policy would do across a two-dimensional slice of state — typically severity on one axis and cat-to-oil ratio on the other. Each cell is coloured by the recommended action, with amber meaning open the slide valve and cyan meaning close it; deeper colour means a bigger move. The small ringed dot marks the sweet spot — the part of state space the policy associates with the highest expected reward. Reading the map tells you whether the policy has learned a smooth, sensible response surface or is making erratic flips between neighbouring cells. Erratic patches usually indicate undertrained regions of state space.",
    formulas: [
      {
        id: 'policy',
        label: 'Stochastic policy',
        latex: '\\pi_\\theta(a | s)',
        plain: 'a ~ π_θ(·|s)   (Gaussian for SAC, categorical-Gaussian for PPO continuous)',
        inputs: [
          { symbol: 's', label: 'state vector (rates, temps, qualities)', source: 'twin observation' },
          { symbol: 'θ', label: 'policy net parameters', source: 'training checkpoint' },
        ],
        output: { symbol: 'a', label: 'sampled action', unit: 'native (% / °F / kbbl)' },
        references: ['Schulman 2017 (PPO); Haarnoja 2018 (SAC)'],
      },
      {
        id: 'action-mean',
        label: 'Recommended-action map (mean)',
        plain: 'a*(s) = E_{a~π_θ}[a | s]',
        inputs: [{ symbol: 's', label: 'state grid cell', source: 'state-space grid' }],
        output: { symbol: 'a*(s)', label: 'cell action', unit: 'native' },
        notes: '2-D state slice (e.g. severity × cat-to-oil); cell colour = action magnitude.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Rollout trace
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:rollout-trace',
    label: 'Rollout trace',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "This is a play-by-play of one deterministic rollout in the twin. The cyan line is the normalised state, the amber line is the action the policy takes at each step, and the dotted green line is the per-step reward read against the right-hand axis. You read it left-to-right across two hundred steps to see how the agent recovers from disturbances and how often it makes large action moves. Smooth state, modestly varying actions, and reward holding near its ceiling are all signs of a well-behaved policy. Spiky action with a falling reward is the failure pattern to look for.",
    formulas: [
      {
        id: 'env-step',
        label: 'Environment step (twin-simulated)',
        plain: 's_{t+1} = f(s_t, a_t, w_t);  r_t = R(s_t, a_t)',
        inputs: [
          { symbol: 'f', label: 'twin transition function', source: 'digital twin' },
          { symbol: 'w_t', label: 'disturbance', source: 'twin disturbance generator' },
        ],
        output: { symbol: '(s_{t+1}, r_t)', label: 'next-state + reward' },
      },
      {
        id: 'value-fn',
        label: 'Value function',
        latex: 'V^\\pi(s) = \\mathbb{E}_\\pi\\Big[\\sum_{k=0}^\\infty \\gamma^k r_{t+k} \\,|\\, s_t = s\\Big]',
        plain: 'V(s) = E[ Σ γ^k r_{t+k} | s_t = s ]',
        inputs: [{ symbol: 'γ, r_t', label: 'discount, reward', source: 'training config / sim' }],
        output: { symbol: 'V^π(s)', label: 'long-run value', unit: '$' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Action histogram
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:action-histogram',
    label: 'Action histogram',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "For each controller, this small-multiple compares the distribution of actions the agent took during exploration against the distribution it takes once deployed. The violet bars are exploration — wide, flat, and reaching out into the rails. The amber bars are deployed — typically narrower and centred near the optimum, because the policy has converged on what works. A useful sanity check is that the deployed bars are not stuck at the rails, which would indicate a saturating control. The KL divergence between the two distributions, shown in the formulas, is the quantitative version of this comparison.",
    formulas: [
      {
        id: 'action-density',
        label: 'Per-controller action density',
        plain: 'p̂(a) = (1/N) Σ K_h(a − a_i)    where K_h is a Gaussian kernel of bandwidth h',
        inputs: [
          { symbol: 'a_i', label: 'taken action samples', source: 'rollout buffer' },
          { symbol: 'h', label: 'kernel bandwidth', source: 'Silverman rule' },
        ],
        output: { symbol: 'p̂(a)', label: 'action density', unit: '1/action-unit' },
        notes: 'Plotted per controller; exploration vs deployed phase shown side-by-side.',
      },
      {
        id: 'kl-from-deployed',
        label: 'KL divergence (exploration → deployed)',
        latex: 'D_{KL}(\\pi_{exp}\\|\\pi_{dep}) = \\int \\pi_{exp}(a)\\log\\frac{\\pi_{exp}(a)}{\\pi_{dep}(a)}\\,da',
        plain: 'KL(exp || dep) = Σ p_exp · log(p_exp / p_dep)',
        inputs: [
          { symbol: 'π_exp, π_dep', label: 'exploration / deployed action distributions', source: 'rollout buffers' },
        ],
        output: { symbol: 'D_KL', label: 'KL divergence', unit: 'nats' },
        notes: 'A drop in KL across phases evidences policy convergence.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Safety dashboard
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:safety-dashboard',
    label: 'Safety constraints — violation counts',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "Every hard constraint owned by Process Safety is listed here as one row. Amber bars count violations seen in training; red bars count violations after deployment. A green pill in the bar means the constraint has had zero breaches in the current window. The check icon on the right confirms that the shielding service is active for that constraint — meaning any unsafe action proposal is projected onto the nearest feasible one before it ever reaches the plant. The summary in the panel header shows total violations and the rate per million actions. Anything other than a clean wall of zeros warrants investigation.",
    formulas: [
      {
        id: 'shielding',
        label: 'Shielded action projection',
        plain: 'a_safe = arg min_{a\'∈A_safe(s)}  ||a\' − a_π||²',
        inputs: [
          { symbol: 'a_π', label: 'policy proposal', source: 'π_θ(s)' },
          { symbol: 'A_safe(s)', label: 'feasible action set (Process Safety)', source: 'shielding service' },
        ],
        output: { symbol: 'a_safe', label: 'projected safe action', unit: 'native' },
        notes:
          'Shield is hard — Process Safety constraints are veto-only. The projection step is logged for audit.',
        references: ['stochastic.md §9 (RL safety validation)'],
      },
      {
        id: 'violation-rate',
        label: 'Violation rate per million actions',
        plain: 'rate = (violations / actions) · 1e6',
        inputs: [
          { symbol: 'violations', label: 'shielded clamps + simulated breaches', source: 'safety log' },
          { symbol: 'actions', label: 'total actions in window', source: 'rollout counter' },
        ],
        output: { symbol: 'rate', label: 'violations per 1M', unit: 'ppm' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Backcast overlay
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'rl-setpoint:backcast-overlay',
    label: 'Backcast vs operator overlay',
    appSlug: 'rl-setpoint',
    appLabel: 'RL Setpoint',
    explanation:
      "Every dot is a single historical move replayed two ways: once with the operator-baseline action on the x-axis, and once with the policy-recommended action on the y-axis. The dashed cyan line is parity — anything above it is a move where the policy beats the operator, anything below is a regression. The colour of each dot identifies which controller the move came from. The summary in the header gives you R-squared, the percentage of moves where RL outperformed, and the average dollar-per-hour lift. This is the headline credibility chart for a deployment review — a heavy mass above the parity line is the evidence the steering committee wants to see.",
    formulas: [
      {
        id: 'realised-value',
        label: 'Per-move realised $/hr',
        plain: 'v_t = margin_realised_t  (RL replay or operator-baseline)',
        inputs: [
          { symbol: 'margin_realised_t', label: 'twin-replayed $/hr', unit: '$/hr', source: 'twin backcast' },
        ],
        output: { symbol: 'v_t', label: 'per-move value', unit: '$/hr' },
      },
      {
        id: 'parity-line',
        label: 'Parity reference (y = x)',
        plain: 'parity: v_RL = v_operator   (45° line)',
        inputs: [{ symbol: 'v_RL, v_operator', label: 'realised $/hr', unit: '$/hr' }],
        output: { symbol: 'parity', label: 'reference line' },
      },
      {
        id: 'regret',
        label: 'Backtest regret',
        latex: 'regret = \\sum_t \\big( v^*_t - v^{\\pi}_t \\big)',
        plain: 'regret = Σ ( best-feasible_t − policy_t )',
        inputs: [
          { symbol: 'v*_t', label: 'offline-optimal value', unit: '$/hr', source: 'oracle solve' },
          { symbol: 'v^π_t', label: 'policy value', unit: '$/hr', source: 'policy replay' },
        ],
        output: { symbol: 'regret', label: 'cumulative regret', unit: '$' },
        references: ['stochastic.md §6 (RL policy regret)'],
      },
    ],
  },
];
