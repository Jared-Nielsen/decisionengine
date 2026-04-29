import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, Clock, CheckSquare,
  ThumbsUp, ThumbsDown, X, ExternalLink, Zap,
  Bell, BellRing,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useSessionStore, useVendorFilter, APPROVER_PERSONAS } from '../stores/useSessionStore';
import type { PatchWindow, ApproverRole } from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS, PATCH_CATEGORY_LABELS,
} from '../types';

// ── Inline approve / reject form per role ─────────────────────────────────────

type ActiveForm = { role: ApproverRole; mode: 'approve' | 'reject' } | null;

function RoleRow({
  windowId,
  role,
  rec,
  active,
  onOpen,
  onClose,
  ieEscortRequired,
}: {
  windowId: string;
  role: ApproverRole;
  rec: PatchWindow['approvals'][ApproverRole];
  active: ActiveForm;
  onOpen: (mode: 'approve' | 'reject') => void;
  onClose: () => void;
  ieEscortRequired?: boolean;
}) {
  const { approveWindow, rejectWindow } = usePatchingStore();
  const [name, setName]       = useState(rec.approverName);
  const [comment, setComment] = useState('');
  const [reason, setReason]   = useState('');
  const [nameErr, setNameErr] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const isMyForm = active?.role === role;
  const mode     = isMyForm ? active!.mode : null;

  function handleOpen(m: 'approve' | 'reject') {
    setName(rec.approverName);
    setComment('');
    setReason('');
    setNameErr('');
    setReasonErr('');
    onOpen(m);
  }

  function confirmApprove() {
    if (!name.trim()) { setNameErr('Your name is required'); return; }
    approveWindow(windowId, role, name.trim(), comment.trim() || undefined);
    onClose();
  }

  function confirmReject() {
    if (!name.trim())   { setNameErr('Your name is required');      return; }
    if (!reason.trim()) { setReasonErr('A rejection reason is required'); return; }
    rejectWindow(windowId, role, name.trim(), reason.trim());
    onClose();
  }

  const statusIcon =
    rec.status === 'approved' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-ok-400" />   :
    rec.status === 'rejected' ? <AlertTriangle className="h-4 w-4 shrink-0 text-danger-400" /> :
    <Clock className="h-4 w-4 shrink-0 text-slate-500" />;

  const hasEscalation = rec.status === 'pending' && !!rec.escalationSentAt;
  const hasReminder   = rec.status === 'pending' && !!rec.reminderSentAt && !rec.escalationSentAt;

  const rowBg =
    rec.status === 'approved'             ? 'border-ok-800/50 bg-ok-950/30'        :
    rec.status === 'rejected'             ? 'border-danger-800/50 bg-danger-950/30' :
    ieEscortRequired && role === 'IE'     ? 'border-ok-700 bg-ok-950/40'           :
    'border-ink-700 bg-ink-800/60';

  return (
    <div className={`rounded-lg border ${rowBg} overflow-hidden`}>
      {/* Role header row */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        {statusIcon}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className={`text-sm font-medium ${ieEscortRequired && role === 'IE' ? 'text-ok-300' : 'text-slate-200'}`}>
              {ROLE_LABELS[role]}
            </p>
            {ieEscortRequired && role === 'IE' && (
              <span className="flex items-center gap-0.5 rounded px-1 py-0.5 bg-ok-900/60 text-[9px] font-semibold text-ok-400 border border-ok-800">
                <Zap className="h-2.5 w-2.5" /> ESCORT REQUIRED
              </span>
            )}
          </div>
          {rec.approverName && (
            <p className="text-xs text-slate-500 truncate">{rec.approverName}</p>
          )}
          {rec.decidedAt && (
            <p className="text-[10px] text-slate-600">
              {new Date(rec.decidedAt).toLocaleString('en-US', {
                month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
              })}
            </p>
          )}
          {rec.comment && (
            <p className="mt-0.5 text-[11px] italic text-slate-400">"{rec.comment}"</p>
          )}
          {hasEscalation && (
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-danger-400">
              <BellRing className="h-3 w-3" />
              Escalation sent{rec.escalationSentAt ? ` · ${new Date(rec.escalationSentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}
            </p>
          )}
          {hasReminder && (
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-warn-400">
              <Bell className="h-3 w-3" />
              Reminder sent{rec.reminderSentAt ? ` · ${new Date(rec.reminderSentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}
            </p>
          )}
        </div>

        {rec.status === 'pending' && (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => handleOpen('approve')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'approve'
                  ? 'bg-ok-600 text-white'
                  : 'bg-ok-900/50 text-ok-300 border border-ok-700 hover:bg-ok-800/50'
              }`}
            >
              <ThumbsUp className="h-3 w-3" /> Approve
            </button>
            <button
              type="button"
              onClick={() => handleOpen('reject')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'reject'
                  ? 'bg-danger-600 text-white'
                  : 'bg-danger-900/50 text-danger-300 border border-danger-700 hover:bg-danger-800/50'
              }`}
            >
              <ThumbsDown className="h-3 w-3" /> Reject
            </button>
          </div>
        )}

        {rec.status === 'rejected' && (
          <button
            type="button"
            onClick={() => handleOpen('approve')}
            className="shrink-0 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium bg-ok-900/50 text-ok-300 border border-ok-700 hover:bg-ok-800/50"
          >
            <ThumbsUp className="h-3 w-3" /> Re-approve
          </button>
        )}
      </div>

      {/* Inline form */}
      {isMyForm && (
        <div
          className={`border-t px-3 py-3 space-y-2 ${
            mode === 'approve' ? 'border-ok-800/60 bg-ok-950/40' : 'border-danger-800/60 bg-danger-950/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className={`text-xs font-semibold ${mode === 'approve' ? 'text-ok-300' : 'text-danger-300'}`}>
              {mode === 'approve' ? '✓ Confirm Approval' : '✗ Confirm Rejection'}
            </p>
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <input
              className="input-field w-full text-sm"
              placeholder="Your full name *"
              value={name}
              onChange={(e) => { setName(e.target.value); setNameErr(''); }}
            />
            {nameErr && <p className="mt-1 text-xs text-danger-400">{nameErr}</p>}
          </div>

          {mode === 'approve' && (
            <textarea
              className="input-field w-full resize-none text-sm"
              rows={2}
              placeholder="Optional comment…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          )}

          {mode === 'reject' && (
            <div>
              <textarea
                className="input-field w-full resize-none text-sm"
                rows={2}
                placeholder="Reason for rejection (required) *"
                value={reason}
                onChange={(e) => { setReason(e.target.value); setReasonErr(''); }}
              />
              {reasonErr && <p className="mt-1 text-xs text-danger-400">{reasonErr}</p>}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            {mode === 'approve' ? (
              <button
                type="button"
                onClick={confirmApprove}
                className="btn bg-ok-600 text-white hover:bg-ok-500 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Approval
              </button>
            ) : (
              <button
                type="button"
                onClick={confirmReject}
                className="btn bg-danger-600 text-white hover:bg-danger-500 text-xs"
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Confirm Rejection
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-ghost text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Patch window approval card ────────────────────────────────────────────────

function WindowCard({ w }: { w: PatchWindow }) {
  const { setStatus } = usePatchingStore();
  const [activeForm, setActiveForm] = useState<ActiveForm>(null);
  const [chgInput, setChgInput]     = useState('');
  const [showChgForm, setShowChgForm] = useState(false);
  const [chgCreating, setChgCreating] = useState(false);
  const [chgCreated,  setChgCreated]  = useState<string | null>(null);

  function simulateChgCreation() {
    setChgCreating(true);
    setChgCreated(null);
    const chg = `CHG00${Math.floor(Math.random() * 90_000) + 10_000}`;
    setTimeout(() => {
      setStatus(w.id, 'scheduled', 'coordinator', chg);
      setChgCreating(false);
      setChgCreated(chg);
    }, 1600);
  }

  const approvedCount  = APPROVER_ROLES.filter((r) => w.approvals[r].status === 'approved').length;
  const rejectedCount  = APPROVER_ROLES.filter((r) => w.approvals[r].status === 'rejected').length;
  const allApproved    = w.approvalPct === 100;
  const hasRejection   = rejectedCount > 0;

  const barColor = allApproved ? 'bg-ok-500' : hasRejection ? 'bg-danger-500' : 'bg-warn-500';

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  function handleSchedule() {
    const chg = chgInput.trim() || undefined;
    setStatus(w.id, 'scheduled', 'coordinator', chg);
    setShowChgForm(false);
  }

  return (
    <div className="panel overflow-hidden">
      {/* Card header */}
      <div className="flex items-start justify-between border-b border-ink-700 px-5 py-4">
        <div>
          <p className="font-semibold text-white">{w.site}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {ASSET_TYPE_LABELS[w.assetType]} · {SYSTEM_TYPE_LABELS[w.systemType]} ·{' '}
            {PATCH_CATEGORY_LABELS[w.patchCategory]}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{fmtDate(w.startDate)} – {fmtDate(w.endDate)}</span>
            <span className="text-ink-600">|</span>
            <span>Arrival: {w.arrivalTime}</span>
            {w.controllerFlash && (
              <>
                <span className="text-ink-600">|</span>
                <span className="flex items-center gap-0.5 text-warn-400">
                  <Zap className="h-3 w-3" /> Controller Flash
                </span>
              </>
            )}
          </div>
          {w.vendorEngineer && (
            <p className="mt-0.5 text-xs text-slate-500">
              Vendor: {w.vendorEngineer}
              {w.contactNumber && ` · ${w.contactNumber}`}
            </p>
          )}
        </div>
        <span
          className={`pill text-[11px] shrink-0 ml-3 ${
            w.status === 'needs_reapproval'
              ? 'bg-danger-900/60 text-danger-300 border border-danger-700'
              : 'bg-warn-900/60 text-warn-300 border border-warn-700'
          }`}
        >
          {STATUS_LABELS[w.status]}
        </span>
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Progress bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Approval progress</span>
            <span className="tabular-nums font-medium">
              {approvedCount} / {APPROVER_ROLES.length} roles · {w.approvalPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-ink-700">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${w.approvalPct}%` }}
            />
          </div>
        </div>

        {/* 100% approved banner */}
        {allApproved && (
          <div className="rounded-lg border border-ok-700 bg-ok-950/40 px-4 py-3 space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-ok-400 shrink-0" />
              <p className="font-medium text-ok-300">All approvals received — ready to schedule</p>
            </div>
            {chgCreated ? (
              <div className="flex items-center gap-2 rounded-md border border-ok-700 bg-ok-900/30 px-3 py-2">
                <CheckCircle2 className="h-4 w-4 text-ok-400 shrink-0" />
                <p className="text-sm font-semibold text-ok-300">
                  ServiceNow CHG created: <span className="font-mono">{chgCreated}</span>
                </p>
              </div>
            ) : !showChgForm ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={simulateChgCreation}
                  disabled={chgCreating}
                  className="btn bg-ok-700 text-white hover:bg-ok-600 text-xs disabled:opacity-60"
                >
                  {chgCreating ? (
                    <><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" /> Creating CHG…</>
                  ) : (
                    <><ExternalLink className="h-3.5 w-3.5" /> Auto-Create ServiceNow CHG</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowChgForm(true)}
                  className="btn-ghost text-xs border border-ink-600"
                >
                  Enter CHG # manually
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(w.id, 'scheduled', 'coordinator')}
                  className="btn-ghost text-xs"
                >
                  No CHG
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  className="input-field w-full text-sm"
                  placeholder="ServiceNow CHG number (e.g. CHG0012345)"
                  value={chgInput}
                  onChange={(e) => setChgInput(e.target.value)}
                />
                <div className="flex gap-2">
                  <button type="button" onClick={handleSchedule}
                    className="btn bg-ok-700 text-white hover:bg-ok-600 text-xs">
                    Confirm &amp; Schedule
                  </button>
                  <button type="button" onClick={() => setShowChgForm(false)} className="btn-ghost text-xs">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-role rows */}
        <div className="space-y-1.5">
          {APPROVER_ROLES.map((role) => (
            <RoleRow
              key={role}
              windowId={w.id}
              role={role}
              rec={w.approvals[role]}
              active={activeForm?.role === role ? activeForm : null}
              onOpen={(mode) => setActiveForm({ role, mode })}
              onClose={() => setActiveForm(null)}
              ieEscortRequired={w.controllerFlash}
            />
          ))}
        </div>

        {w.notes && (
          <p className="text-xs text-slate-400 border-t border-ink-800 pt-3">
            <span className="font-medium text-slate-300">Notes: </span>{w.notes}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Completed / scheduled window summary row ──────────────────────────────────

function CompletedRow({ w }: { w: PatchWindow }) {
  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <li className="flex items-center justify-between px-4 py-3 hover:bg-ink-800/40 transition-colors">
      <div>
        <p className="text-sm font-medium text-white">{w.site}</p>
        <p className="text-xs text-slate-500">
          {ASSET_TYPE_LABELS[w.assetType]} · {fmtDate(w.startDate)} – {fmtDate(w.endDate)}
        </p>
        {w.chgNumber && (
          <p className="text-xs text-ok-400">{w.chgNumber}</p>
        )}
      </div>
      <span className={`pill text-[11px] ${
        w.status === 'scheduled'
          ? 'bg-ok-900/60 text-ok-300 border border-ok-700'
          : 'bg-ink-700 text-slate-400'
      }`}>
        {STATUS_LABELS[w.status]}
      </span>
    </li>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function ApprovalsPage() {
  const { windows: allWindows, initialize } = usePatchingStore();
  const { persona } = useSessionStore();
  const { filterWindows } = useVendorFilter();
  useEffect(() => { void initialize(); }, [initialize]);

  const windows = filterWindows(allWindows);

  const isApproverRole = (APPROVER_PERSONAS as string[]).includes(persona);
  const role = isApproverRole ? persona as ApproverRole : null;

  const needsAction = windows.filter((w) =>
    w.status === 'pending_approval' || w.status === 'needs_reapproval',
  );

  // When an approver persona is active, only show windows where that role is still pending
  const active = role
    ? needsAction.filter((w) => w.approvals[role].status === 'pending')
    : needsAction;

  const approved  = windows.filter((w) => w.status === 'approved');
  const scheduled = windows.filter((w) =>
    w.status === 'scheduled' || w.status === 'in_progress' || w.status === 'completed',
  );

  // Approver-role windows that are pending but not assigned to this role
  const otherPending = role ? needsAction.filter((w) => w.approvals[role].status !== 'pending') : [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-white">
          {role ? `${role === 'IE' ? 'I&E' : role === 'IT' ? 'IT' : role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())} Inbox` : 'Approvals'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {role
            ? `Showing patch windows awaiting your approval as ${role === 'IE' ? 'I&E' : role === 'IT' ? 'IT' : role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}.`
            : 'Six roles must approve each patch window before it can be scheduled.'}
        </p>
      </div>

      {/* Active approvals */}
      {active.length === 0 && approved.length === 0 ? (
        <div className="panel p-10 text-center">
          <CheckSquare className="mx-auto h-12 w-12 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">
            {role ? 'No items waiting on you' : 'No pending approvals'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {role
              ? 'All caught up — nothing needs your approval right now.'
              : <>Submit a patch window for approval from the{' '}
                  <Link to="../schedule" className="text-accent-400 hover:underline">Schedule</Link> page.</>
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...active, ...approved].map((w) => (
            <WindowCard key={w.id} w={w} />
          ))}
        </div>
      )}

      {/* Windows waiting on other roles (approver inbox context) */}
      {role && otherPending.length > 0 && (
        <div className="panel">
          <p className="border-b border-ink-700 px-4 py-3 text-sm font-medium text-slate-400">
            Waiting on other approvers ({otherPending.length})
          </p>
          <ul className="divide-y divide-ink-800">
            {otherPending.map((w) => (
              <CompletedRow key={w.id} w={w} />
            ))}
          </ul>
        </div>
      )}

      {/* Scheduled / completed archive */}
      {scheduled.length > 0 && (
        <div className="panel">
          <p className="border-b border-ink-700 px-4 py-3 text-sm font-medium text-white">
            Scheduled &amp; Completed
          </p>
          <ul className="divide-y divide-ink-800">
            {scheduled.map((w) => (
              <CompletedRow key={w.id} w={w} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
