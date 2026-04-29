import { GitBranch } from 'lucide-react';
import type { PathStep, RiskLevel, RSEResponse } from '../../../../projects/rse/types';

interface Props {
  scenarioInput: string;
  scenarioHistory: PathStep[];
  lastResult: RSEResponse | null;
  challengeMode: boolean;
}

const RISK_DOT: Record<RiskLevel, string> = {
  low:      'border-ok/60 bg-ok/10',
  medium:   'border-yellow-400/60 bg-yellow-400/10',
  high:     'border-warn/60 bg-warn/10',
  critical: 'border-danger/60 bg-danger/10',
};

const RISK_TEXT: Record<RiskLevel, string> = {
  low:      'text-ok',
  medium:   'text-yellow-400',
  high:     'text-warn',
  critical: 'text-danger',
};

function trunc(s: string, n = 44): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

export function DecisionTree({ scenarioInput, scenarioHistory, lastResult, challengeMode }: Props) {
  const totalSteps = scenarioHistory.length;
  const hasContent = totalSteps > 0 || lastResult !== null;
  if (!hasContent) return null;

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center gap-2">
        <GitBranch className="h-3.5 w-3.5 text-slate-400" />
        <h3 className="text-xs font-semibold text-slate-300">Decision Path</h3>
        {scenarioHistory.length > 0 && (
          <span className="ml-auto rounded border border-ink-600 px-1.5 py-0.5 font-mono text-[9px] text-slate-500">
            Depth {totalSteps}
          </span>
        )}
      </div>

      <div className="relative space-y-0">
        {/* Root node */}
        <TreeNode
          dot="border-accent/60 bg-accent/10"
          label={<span className="text-[9px] uppercase tracking-wider text-slate-500">Initial Scenario</span>}
          content={<span className="text-[11px] text-slate-300">{trunc(scenarioInput, 52)}</span>}
          hasLine={totalSteps > 0 || lastResult !== null}
        />

        {/* History steps */}
        {scenarioHistory.map((step, i) => {
          const isLast = i === totalSteps - 1;
          const matched = step.branchId !== undefined && step.branchId === step.aiRecommendation;
          return (
            <TreeNode
              key={i}
              dot={step.riskLevel ? RISK_DOT[step.riskLevel] : 'border-ink-500 bg-ink-800'}
              label={
                <div className="flex items-center gap-2">
                  <span className="text-[9px] text-slate-500">Step {i + 1} · Branch {step.branchId ?? '?'}</span>
                  {step.branchId !== undefined && (
                    <span className={`text-[9px] font-medium ${matched ? 'text-ok' : 'text-slate-500'}`}>
                      {matched ? '✓ matched AI' : '≠ diverged'}
                    </span>
                  )}
                  {step.riskLevel && (
                    <span className={`ml-auto text-[9px] ${RISK_TEXT[step.riskLevel]}`}>
                      {step.riskLevel}
                    </span>
                  )}
                </div>
              }
              content={<span className="text-[11px] text-slate-300">{trunc(step.action, 46)}</span>}
              hasLine={!isLast || lastResult !== null}
            />
          );
        })}

        {/* Current branches */}
        {lastResult && (
          <div className="flex gap-2.5 pt-0.5">
            <div className="flex shrink-0 flex-col items-center pt-0.5">
              <div className="h-2.5 w-2.5 rounded-full border border-ink-500 bg-ink-700" />
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="mb-1.5 text-[9px] uppercase tracking-wider text-slate-500">Current Choices</div>
              <div className="space-y-1">
                {lastResult.branches.map((b) => {
                  const isRec = b.id === lastResult.recommended_path;
                  return (
                    <div
                      key={b.id}
                      className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] ${
                        isRec && !challengeMode
                          ? 'border-accent/30 bg-accent/5 text-accent'
                          : 'border-ink-700 bg-ink-800/50 text-slate-400'
                      }`}
                    >
                      <span className="shrink-0 font-mono font-bold">{b.id}</span>
                      <span className="truncate">{trunc(b.action, 32)}</span>
                      {isRec && !challengeMode && (
                        <span className="ml-auto shrink-0 text-[8px] text-accent/80">★ rec</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TreeNode({
  dot, label, content, hasLine,
}: {
  dot: string;
  label: React.ReactNode;
  content: React.ReactNode;
  hasLine: boolean;
}) {
  return (
    <div className="flex gap-2.5">
      <div className="flex shrink-0 flex-col items-center">
        <div className={`mt-0.5 h-2.5 w-2.5 rounded-full border ${dot}`} />
        {hasLine && <div className="my-1 w-px flex-1 bg-ink-600" style={{ minHeight: '12px' }} />}
      </div>
      <div className="min-w-0 flex-1 pb-3">
        <div className="mb-0.5">{label}</div>
        <div>{content}</div>
      </div>
    </div>
  );
}
