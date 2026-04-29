import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, RotateCcw, FileDown, BadgeCheck, Clock } from 'lucide-react';
import { useReferenceManifest } from './useReferenceManifest';
import type { ValidationCriterion } from '@/projects/reference-types';

interface AuditState {
  audited: Record<string, boolean>;
  lastAuditedAt: number | null;
}

const STORAGE_VERSION = 'v1';

function storageKey(engineId: string): string {
  return `cdpdm:audit:${STORAGE_VERSION}:${engineId}`;
}

function readAuditState(engineId: string): AuditState {
  if (typeof window === 'undefined') return { audited: {}, lastAuditedAt: null };
  try {
    const raw = window.localStorage.getItem(storageKey(engineId));
    if (!raw) return { audited: {}, lastAuditedAt: null };
    const parsed = JSON.parse(raw) as Partial<AuditState>;
    return {
      audited: typeof parsed.audited === 'object' && parsed.audited !== null ? parsed.audited : {},
      lastAuditedAt:
        typeof parsed.lastAuditedAt === 'number' && Number.isFinite(parsed.lastAuditedAt)
          ? parsed.lastAuditedAt
          : null,
    };
  } catch {
    return { audited: {}, lastAuditedAt: null };
  }
}

function writeAuditState(engineId: string, state: AuditState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(engineId), JSON.stringify(state));
  } catch {
    // ignore — quota or private mode
  }
}

interface GroupSummary {
  group: string;
  total: number;
  audited: number;
  pct: number;
}

export function ScoringPage() {
  const { projectId, manifest } = useReferenceManifest();
  const criteria = manifest.validation;

  const [audit, setAudit] = useState<AuditState>(() => readAuditState(projectId));
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [activeCriterionId, setActiveCriterionId] = useState<string | null>(null);

  // Persist on every change
  useEffect(() => {
    writeAuditState(projectId, audit);
  }, [audit, projectId]);

  // Group criteria
  const grouped = useMemo<Map<string, ValidationCriterion[]>>(() => {
    const map = new Map<string, ValidationCriterion[]>();
    for (const c of criteria) {
      const arr = map.get(c.group) ?? [];
      arr.push(c);
      map.set(c.group, arr);
    }
    return map;
  }, [criteria]);

  const groupSummaries = useMemo<GroupSummary[]>(() => {
    const out: GroupSummary[] = [];
    for (const [group, list] of grouped.entries()) {
      const total = list.length;
      const audited = list.filter((c) => audit.audited[c.id]).length;
      out.push({
        group,
        total,
        audited,
        pct: total === 0 ? 0 : (audited / total) * 100,
      });
    }
    out.sort((a, b) => a.group.localeCompare(b.group));
    return out;
  }, [grouped, audit]);

  const totalAudited = useMemo(
    () => criteria.filter((c) => audit.audited[c.id]).length,
    [criteria, audit],
  );
  const overallPct = criteria.length === 0 ? 0 : (totalAudited / criteria.length) * 100;

  const effectiveGroup = activeGroup && grouped.has(activeGroup) ? activeGroup : groupSummaries[0]?.group ?? null;
  const groupCriteria: ValidationCriterion[] = effectiveGroup
    ? grouped.get(effectiveGroup) ?? []
    : [];
  const effectiveCriterion: ValidationCriterion | null =
    groupCriteria.find((c) => c.id === activeCriterionId) ?? groupCriteria[0] ?? null;

  const toggleAudited = useCallback((id: string) => {
    setAudit((prev) => {
      const next = { ...prev.audited };
      if (next[id]) delete next[id];
      else next[id] = true;
      return { audited: next, lastAuditedAt: Date.now() };
    });
  }, []);

  const resetAudit = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Reset all audit toggles for this engine?')
    ) {
      return;
    }
    setAudit({ audited: {}, lastAuditedAt: null });
  }, []);

  const downloadAuditReport = useCallback(() => {
    const report = {
      engineId: manifest.engineId,
      engineName: manifest.engineName,
      generatedAt: new Date().toISOString(),
      lastAuditedAt: audit.lastAuditedAt
        ? new Date(audit.lastAuditedAt).toISOString()
        : null,
      summary: {
        total: criteria.length,
        audited: totalAudited,
        percentAudited: Number(overallPct.toFixed(2)),
        byGroup: groupSummaries.map((g) => ({
          group: g.group,
          total: g.total,
          audited: g.audited,
          percent: Number(g.pct.toFixed(2)),
        })),
      },
      criteria: criteria.map((c) => ({
        id: c.id,
        group: c.group,
        title: c.title,
        passCriteria: c.passCriteria,
        evidenceLocation: c.evidenceLocation ?? null,
        signoffRole: c.signoffRole ?? null,
        audited: Boolean(audit.audited[c.id]),
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${manifest.engineId}-audit-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [audit, criteria, groupSummaries, manifest, overallPct, totalAudited]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">
            {manifest.engineName} · Scoring &amp; Validation
          </h2>
          <p className="text-sm text-slate-400">
            Auditor-grade checklist of every contract the engine must satisfy before sign-off.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={resetAudit} className="btn-ghost border border-ink-700">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset audit state
          </button>
          <button type="button" onClick={downloadAuditReport} className="btn-primary">
            <FileDown className="h-3.5 w-3.5" />
            Generate audit report
          </button>
        </div>
      </header>

      {/* Methodology */}
      <div className="panel p-3 text-sm text-slate-300">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-accent-400" />
          Methodology
        </div>
        <p className="mt-1 leading-relaxed">
          Every threshold cites a standard (API 670, API 618, ISO 20816-1, or an OEM service
          bulletin); every decision is reproducible from the manifest — same input set yields the
          same MaintenanceTask set; every test case has an evidence path. The criteria below are
          the audit checklist that proves those three claims, grouped by reliability /
          statistical / operational concern.
        </p>
      </div>

      {/* Audit summary */}
      <div className="panel p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="text-sm text-slate-300">
            <span className="font-mono text-2xl font-semibold text-white">
              {Math.round(overallPct)}%
            </span>{' '}
            audited
            <span className="ml-2 text-xs text-slate-400">
              ({totalAudited} of {criteria.length} criteria)
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Last audit:{' '}
            {audit.lastAuditedAt ? (
              <span className="font-mono text-slate-300">
                {new Date(audit.lastAuditedAt).toLocaleString()}
              </span>
            ) : (
              <span className="text-slate-500">never</span>
            )}
          </div>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink-850">
          <div
            className="h-full bg-accent-500 transition-all"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {groupSummaries.map((g) => (
            <li key={g.group} className="rounded-md border border-ink-700 bg-ink-850/60 p-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-xs font-medium text-slate-200">{g.group}</span>
                <span className="text-[11px] text-slate-400">
                  {g.audited} / {g.total}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-900">
                <div
                  className="h-full bg-accent-500/80 transition-all"
                  style={{ width: `${g.pct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Two-column body */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[16rem,1fr]">
        <aside className="panel p-2">
          <div className="mb-1 px-1 text-[10px] uppercase tracking-wider text-slate-500">
            Audit groups
          </div>
          <ul className="space-y-0.5">
            {groupSummaries.map((g) => (
              <li key={g.group}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveGroup(g.group);
                    setActiveCriterionId(null);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    effectiveGroup === g.group
                      ? 'bg-ink-800 text-white'
                      : 'text-slate-300 hover:bg-ink-800 hover:text-white'
                  }`}
                >
                  <span className="truncate">{g.group}</span>
                  <span className="pill border border-ink-700 bg-ink-850 text-slate-400">
                    {g.audited}/{g.total}
                  </span>
                </button>
                {effectiveGroup === g.group && (
                  <ul className="mt-0.5 ml-2 space-y-0.5 border-l border-ink-700 pl-2">
                    {(grouped.get(g.group) ?? []).map((c) => {
                      const isAudited = Boolean(audit.audited[c.id]);
                      const isActive = effectiveCriterion?.id === c.id;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => setActiveCriterionId(c.id)}
                            className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs transition-colors ${
                              isActive
                                ? 'bg-accent-500/10 text-accent-400'
                                : 'text-slate-400 hover:bg-ink-800 hover:text-slate-200'
                            }`}
                          >
                            <BadgeCheck
                              className={`h-3 w-3 shrink-0 ${
                                isAudited ? 'text-ok' : 'text-slate-600'
                              }`}
                            />
                            <span className="truncate">{c.title}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </aside>

        <section className="min-w-0 space-y-3">
          {effectiveCriterion ? (
            <CriterionCard
              criterion={effectiveCriterion}
              audited={Boolean(audit.audited[effectiveCriterion.id])}
              onToggle={() => toggleAudited(effectiveCriterion.id)}
            />
          ) : (
            <div className="panel p-6 text-center text-sm text-slate-500">
              No validation criteria declared for this engine yet.
            </div>
          )}

          {effectiveGroup && groupCriteria.length > 1 && (
            <div className="space-y-2">
              <div className="px-1 text-[10px] uppercase tracking-wider text-slate-500">
                Other criteria in “{effectiveGroup}”
              </div>
              <ul className="space-y-2">
                {groupCriteria
                  .filter((c) => c.id !== effectiveCriterion?.id)
                  .map((c) => {
                    const isAudited = Boolean(audit.audited[c.id]);
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setActiveCriterionId(c.id)}
                          className="panel panel-hover flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm text-white">{c.title}</div>
                            <div className="truncate text-xs text-slate-400">{c.check}</div>
                          </div>
                          <span
                            className={`pill border ${
                              isAudited
                                ? 'bg-ok/15 text-ok border-ok/30'
                                : 'bg-slate-500/10 text-slate-400 border-ink-700'
                            }`}
                          >
                            {isAudited ? 'audited' : 'pending'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CriterionCard({
  criterion,
  audited,
  onToggle,
}: {
  criterion: ValidationCriterion;
  audited: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="panel p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500">
            <span className="font-mono text-accent-400">{criterion.group}</span>
            <span>·</span>
            <span className="font-mono">{criterion.id}</span>
          </div>
          <h3 className="mt-0.5 text-lg font-semibold text-white">{criterion.title}</h3>
        </div>
        <label className="flex cursor-pointer select-none items-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-3 py-1.5 text-xs text-slate-200 hover:bg-ink-800">
          <input
            type="checkbox"
            checked={audited}
            onChange={onToggle}
            className="h-4 w-4 cursor-pointer accent-accent-500"
          />
          <span className={audited ? 'text-ok' : 'text-slate-300'}>
            {audited ? 'Audited' : 'Mark as audited'}
          </span>
        </label>
      </header>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="panel border-ink-700 bg-ink-850/60 p-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Check</div>
          <p className="mt-1 text-sm text-slate-200">{criterion.check}</p>
        </div>
        <div className="panel border-ink-700 bg-ink-850/60 p-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Procedure</div>
          <p className="mt-1 text-sm text-slate-200">{criterion.procedure}</p>
        </div>
      </div>

      <div className="mt-3 panel border-accent-500/30 bg-accent-500/5 p-3">
        <div className="text-[11px] uppercase tracking-wider text-accent-400">Pass criteria</div>
        <p className="mt-1 font-mono text-sm text-white">{criterion.passCriteria}</p>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Sample requirement" value={criterion.sampleRequirement} />
        <Field label="Confidence" value={criterion.confidence} />
        <Field label="Evidence location" value={criterion.evidenceLocation} mono />
        <Field label="Sign-off role" value={criterion.signoffRole} />
      </dl>
    </article>
  );
}

function Field({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | undefined;
  mono?: boolean;
}) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850/60 p-3">
      <dt className="text-[11px] uppercase tracking-wider text-slate-500">{label}</dt>
      <dd
        className={`mt-1 break-words text-xs ${
          mono ? 'font-mono text-accent-400' : 'text-slate-200'
        }`}
      >
        {value ?? '—'}
      </dd>
    </div>
  );
}
