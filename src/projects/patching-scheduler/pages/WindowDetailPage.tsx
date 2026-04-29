import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CalendarClock, CheckCircle2, AlertTriangle, Clock,
  ThumbsUp, ThumbsDown, X, Zap, ExternalLink, Bell, BellRing,
  CalendarRange, Send, Activity,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useAuditStore } from '../stores/useAuditStore';
import { useAdminStore } from '../stores/useAdminStore';
import { useVendorFilter } from '../stores/useSessionStore';
import type { PatchWindow, ApproverRole, ArrivalTime } from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS, PATCH_CATEGORY_LABELS,
  PATCH_CYCLE_LABELS, AUDIT_EVENT_LABELS,
} from '../types';

// ── Inline approve / reject (reused from ApprovalsPage pattern) ───────────────

type ActiveForm = { role: ApproverRole; mode: 'approve' | 'reject' } | null;

function RoleRow({ windowId, role, rec, active, onOpen, onClose, ieEscortRequired }: {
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
  const mode = isMyForm ? active!.mode : null;

  function handleOpen(m: 'approve' | 'reject') {
    setName(rec.approverName); setComment(''); setReason('');
    setNameErr(''); setReasonErr('');
    onOpen(m);
  }

  function confirmApprove() {
    if (!name.trim()) { setNameErr('Your name is required'); return; }
    approveWindow(windowId, role, name.trim(), comment.trim() || undefined);
    onClose();
  }

  function confirmReject() {
    if (!name.trim())   { setNameErr('Your name is required'); return; }
    if (!reason.trim()) { setReasonErr('A rejection reason is required'); return; }
    rejectWindow(windowId, role, name.trim(), reason.trim());
    onClose();
  }

  const statusIcon =
    rec.status === 'approved' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-ok-400" /> :
    rec.status === 'rejected' ? <AlertTriangle className="h-4 w-4 shrink-0 text-danger-400" /> :
    <Clock className="h-4 w-4 shrink-0 text-slate-500" />;

  const rowBg =
    rec.status === 'approved'           ? 'border-ok-800/50 bg-ok-950/30'         :
    rec.status === 'rejected'           ? 'border-danger-800/50 bg-danger-950/30' :
    ieEscortRequired && role === 'IE'   ? 'border-ok-700 bg-ok-950/40'            :
    'border-ink-700 bg-ink-800/60';

  return (
    <div className={`rounded-lg border ${rowBg} overflow-hidden`}>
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
          {rec.approverName && <p className="text-xs text-slate-500 truncate">{rec.approverName}</p>}
          {rec.decidedAt && (
            <p className="text-[10px] text-slate-600">
              {new Date(rec.decidedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </p>
          )}
          {rec.comment && <p className="mt-0.5 text-[11px] italic text-slate-400">"{rec.comment}"</p>}
          {rec.status === 'pending' && rec.escalationSentAt && (
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-danger-400">
              <BellRing className="h-3 w-3" /> Escalation sent · {new Date(rec.escalationSentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </p>
          )}
          {rec.status === 'pending' && rec.reminderSentAt && !rec.escalationSentAt && (
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-warn-400">
              <Bell className="h-3 w-3" /> Reminder sent · {new Date(rec.reminderSentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </p>
          )}
        </div>
        {rec.status === 'pending' && (
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => handleOpen('approve')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'approve' ? 'bg-ok-600 text-white' : 'bg-ok-900/50 text-ok-300 border border-ok-700 hover:bg-ok-800/50'
              }`}>
              <ThumbsUp className="h-3 w-3" /> Approve
            </button>
            <button type="button" onClick={() => handleOpen('reject')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'reject' ? 'bg-danger-600 text-white' : 'bg-danger-900/50 text-danger-300 border border-danger-700 hover:bg-danger-800/50'
              }`}>
              <ThumbsDown className="h-3 w-3" /> Reject
            </button>
          </div>
        )}
        {rec.status === 'rejected' && (
          <button type="button" onClick={() => handleOpen('approve')}
            className="shrink-0 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium bg-ok-900/50 text-ok-300 border border-ok-700 hover:bg-ok-800/50">
            <ThumbsUp className="h-3 w-3" /> Re-approve
          </button>
        )}
      </div>

      {isMyForm && (
        <div className={`border-t px-3 py-3 space-y-2 ${
          mode === 'approve' ? 'border-ok-800/60 bg-ok-950/40' : 'border-danger-800/60 bg-danger-950/40'
        }`}>
          <div className="flex items-center justify-between">
            <p className={`text-xs font-semibold ${mode === 'approve' ? 'text-ok-300' : 'text-danger-300'}`}>
              {mode === 'approve' ? '✓ Confirm Approval' : '✗ Confirm Rejection'}
            </p>
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div>
            <input className="input-field w-full text-sm" placeholder="Your full name *"
              value={name} onChange={(e) => { setName(e.target.value); setNameErr(''); }} />
            {nameErr && <p className="mt-1 text-xs text-danger-400">{nameErr}</p>}
          </div>
          {mode === 'approve' && (
            <textarea className="input-field w-full resize-none text-sm" rows={2}
              placeholder="Optional comment…" value={comment}
              onChange={(e) => setComment(e.target.value)} />
          )}
          {mode === 'reject' && (
            <div>
              <textarea className="input-field w-full resize-none text-sm" rows={2}
                placeholder="Reason for rejection (required) *" value={reason}
                onChange={(e) => { setReason(e.target.value); setReasonErr(''); }} />
              {reasonErr && <p className="mt-1 text-xs text-danger-400">{reasonErr}</p>}
            </div>
          )}
          <div className="flex gap-2 pt-1">
            {mode === 'approve' ? (
              <button type="button" onClick={confirmApprove}
                className="btn bg-ok-600 text-white hover:bg-ok-500 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Approval
              </button>
            ) : (
              <button type="button" onClick={confirmReject}
                className="btn bg-danger-600 text-white hover:bg-danger-500 text-xs">
                <AlertTriangle className="h-3.5 w-3.5" /> Confirm Rejection
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-ghost text-xs">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Reschedule form ───────────────────────────────────────────────────────────

function RescheduleForm({ w, onClose }: { w: PatchWindow; onClose: () => void }) {
  const rescheduleWindow = usePatchingStore((s) => s.rescheduleWindow);
  const [startDate, setStartDate] = useState(w.startDate.slice(0, 10));
  const [endDate,   setEndDate]   = useState(w.endDate.slice(0, 10));
  const [arrival,   setArrival]   = useState<ArrivalTime>(w.arrivalTime);
  const [reason,    setReason]    = useState('');
  const [errors,    setErrors]    = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!startDate) e.start = 'Required';
    if (!endDate) e.end = 'Required';
    if (endDate < startDate) e.end = 'End must be after start';
    if (!reason.trim()) e.reason = 'Required';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    rescheduleWindow(w.id, { startDate, endDate, arrivalTime: arrival, changeReason: reason });
    onClose();
  }

  return (
    <div className="space-y-3 rounded-lg border border-warn-800 bg-warn-950/30 p-4">
      <p className="text-xs font-semibold text-warn-300">Propose Schedule Change</p>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">New Start *</label>
          <input type="date" className="input-field w-full text-sm" value={startDate}
            onChange={(e) => setStartDate(e.target.value)} />
          {errors.start && <p className="mt-0.5 text-[11px] text-danger-400">{errors.start}</p>}
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">New End *</label>
          <input type="date" className="input-field w-full text-sm" value={endDate}
            onChange={(e) => setEndDate(e.target.value)} />
          {errors.end && <p className="mt-0.5 text-[11px] text-danger-400">{errors.end}</p>}
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Arrival</label>
          <select className="input-field w-full text-sm" value={arrival}
            onChange={(e) => setArrival(e.target.value as ArrivalTime)}>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-[11px] text-slate-400">Reason *</label>
        <input className="input-field w-full text-sm" placeholder="e.g. Site conflict, vendor unavailable…"
          value={reason} onChange={(e) => setReason(e.target.value)} />
        {errors.reason && <p className="mt-0.5 text-[11px] text-danger-400">{errors.reason}</p>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={handleSave}
          className="btn bg-warn-600 text-white hover:bg-warn-500 text-xs">
          <CalendarRange className="h-3.5 w-3.5" /> Confirm Reschedule
        </button>
        <button type="button" onClick={onClose} className="btn-ghost text-xs">Cancel</button>
      </div>
    </div>
  );
}

// ── Field row ─────────────────────────────────────────────────────────────────

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</p>
      <p className="mt-0.5 text-sm text-slate-200">{value}</p>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

const RESCHEDULABLE: PatchWindow['status'][] = ['pending_approval', 'approved', 'scheduled', 'needs_reapproval'];

const STATUS_PILL: Partial<Record<PatchWindow['status'], string>> = {
  draft:            'bg-ink-700 text-slate-400',
  pending_approval: 'bg-warn-900/60 text-warn-300 border border-warn-700',
  needs_reapproval: 'bg-danger-900/60 text-danger-300 border border-danger-700',
  approved:         'bg-accent-900/60 text-accent-300 border border-accent-700',
  scheduled:        'bg-ok-900/60 text-ok-300 border border-ok-700',
  in_progress:      'bg-ok-900/60 text-ok-300 border border-ok-700',
  completed:        'bg-slate-800 text-slate-400',
  cancelled:        'bg-ink-700 text-slate-500',
};

export function WindowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { windows, initialize, submitForApproval, setStatus } = usePatchingStore();
  const { entries, initialize: initAudit } = useAuditStore();
  const { siteConfigs, vendorGroups, initialize: initAdmin } = useAdminStore();
  const { filterWindows } = useVendorFilter();

  useEffect(() => { void initialize(); }, [initialize]);
  useEffect(() => { void initAudit(); }, [initAudit]);
  useEffect(() => { void initAdmin(); }, [initAdmin]);

  const w = windows.find((x) => x.id === id);
  const allowed = filterWindows(windows);
  const accessDenied = w != null && !allowed.some((x) => x.id === id);
  const auditFeed = entries
    .filter((e) => e.windowId === id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const [activeForm, setActiveForm] = useState<ActiveForm>(null);
  const [showReschedule, setShowReschedule] = useState(false);
  const [showChgForm, setShowChgForm] = useState(false);
  const [chgInput, setChgInput]   = useState('');
  const [chgCreating, setChgCreating] = useState(false);
  const [chgCreated,  setChgCreated]  = useState<string | null>(null);

  function simulateChgCreation() {
    if (!w) return;
    setChgCreating(true);
    setChgCreated(null);
    const chg = `CHG00${Math.floor(Math.random() * 90_000) + 10_000}`;
    setTimeout(() => {
      setStatus(w.id, 'scheduled', 'coordinator', chg);
      setChgCreating(false);
      setChgCreated(chg);
    }, 1600);
  }

  if (accessDenied) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="panel p-10 text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-danger-400" />
          <p className="mt-4 font-medium text-slate-200">Access Denied</p>
          <p className="mt-1 text-sm text-slate-500">
            This patch window belongs to a different vendor group.
          </p>
        </div>
      </div>
    );
  }

  if (!w) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="panel p-10 text-center">
          <p className="text-slate-400">Patch window not found.</p>
        </div>
      </div>
    );
  }

  const approvedCount  = APPROVER_ROLES.filter((r) => w.approvals[r].status === 'approved').length;
  const allApproved    = w.approvalPct === 100;
  const siteConfig     = siteConfigs.find((s) => s.name === w.site);
  const vendorGroup    = w.vendorGroupId ? vendorGroups.find((g) => g.id === w.vendorGroupId) : undefined;
  const isOverdue     =
    (w.status === 'pending_approval' || w.status === 'needs_reapproval') &&
    new Date(w.startDate) < new Date();

  const fmt = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  function handleSchedule() {
    if (!w) return;
    setStatus(w.id, 'scheduled', 'coordinator', chgInput.trim() || undefined);
    setShowChgForm(false);
  }

  return (
    <div className="space-y-5">
      {/* Back + header */}
      <div>
        <button type="button" onClick={() => navigate(-1)}
          className="mb-3 flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-white">{w.site}</h1>
              <span className={`pill text-xs ${STATUS_PILL[w.status] ?? 'bg-ink-700 text-slate-400'}`}>
                {isOverdue ? 'OVERDUE' : STATUS_LABELS[w.status]}
              </span>
              {w.controllerFlash && (
                <span className="pill bg-warn-900/50 text-warn-300 border border-warn-700 text-[11px]">
                  <Zap className="h-3 w-3" /> Controller Flash
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              {ASSET_TYPE_LABELS[w.assetType]} · {SYSTEM_TYPE_LABELS[w.systemType]} · {PATCH_CATEGORY_LABELS[w.patchCategory]}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {w.status === 'draft' && (
              <button type="button" onClick={() => submitForApproval(w.id)}
                className="btn-primary text-sm">
                <Send className="h-4 w-4" /> Submit for Approval
              </button>
            )}
            {RESCHEDULABLE.includes(w.status) && (
              <button type="button" onClick={() => setShowReschedule((v) => !v)}
                className={`btn-ghost border text-sm ${showReschedule ? 'border-warn-600 text-warn-400' : 'border-ink-600'}`}>
                <CalendarRange className="h-4 w-4" /> Reschedule
              </button>
            )}
            {w.chgNumber && (
              <span className="flex items-center gap-1.5 rounded-md border border-ok-700 bg-ok-900/30 px-3 py-1.5 text-sm text-ok-300">
                <ExternalLink className="h-3.5 w-3.5" /> {w.chgNumber}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Reschedule form */}
      {showReschedule && (
        <RescheduleForm w={w} onClose={() => setShowReschedule(false)} />
      )}

      {/* 100% approved — schedule action */}
      {allApproved && w.status === 'approved' && (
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
              <button type="button" onClick={simulateChgCreation} disabled={chgCreating}
                className="btn bg-ok-700 text-white hover:bg-ok-600 text-xs disabled:opacity-60">
                {chgCreating ? (
                  <><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" /> Creating CHG…</>
                ) : (
                  <><ExternalLink className="h-3.5 w-3.5" /> Auto-Create ServiceNow CHG</>
                )}
              </button>
              <button type="button" onClick={() => setShowChgForm(true)}
                className="btn-ghost text-xs border border-ink-600">
                Enter CHG # manually
              </button>
              <button type="button" onClick={() => setStatus(w.id, 'scheduled', 'coordinator')}
                className="btn-ghost text-xs">
                No CHG
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <input className="input-field w-full max-w-xs text-sm"
                placeholder="CHG number (e.g. CHG0012345)"
                value={chgInput} onChange={(e) => setChgInput(e.target.value)} />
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

      {/* Two-column body */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Left: window details */}
        <div className="lg:col-span-2 space-y-4">
          <div className="panel p-4 space-y-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500 border-b border-ink-800 pb-2">
              Window Details
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Field label="Start Date" value={fmt(w.startDate)} />
              <Field label="End Date"   value={fmt(w.endDate)} />
              <Field label="Arrival"    value={w.arrivalTime} />
              <Field label="Controller Flash" value={w.controllerFlash ? '⚡ Yes' : 'No'} />
              <Field label="Asset Type"  value={ASSET_TYPE_LABELS[w.assetType]} />
              <Field label="System"      value={SYSTEM_TYPE_LABELS[w.systemType]} />
            </div>
            <div className="space-y-3 border-t border-ink-800 pt-3">
              <Field label="Patch Category" value={PATCH_CATEGORY_LABELS[w.patchCategory]} />
              {w.patchCycle && (
                <Field label="Patch Cycle" value={`${PATCH_CYCLE_LABELS[w.patchCycle]} ${w.cycleYear ?? ''}`} />
              )}
              <Field label="Vendor Engineer" value={w.vendorEngineer || '—'} />
              <Field label="Contact Number"  value={w.contactNumber  || '—'} />
              {w.chgNumber && <Field label="ServiceNow CHG" value={w.chgNumber} />}
              {vendorGroup && <Field label="Vendor Group" value={vendorGroup.name} />}
              {siteConfig?.deltavVersion && <Field label="DeltaV Version" value={siteConfig.deltavVersion} />}
              {siteConfig?.wonderwareVersion && <Field label="Wonderware Version" value={siteConfig.wonderwareVersion} />}
              {siteConfig?.foxboroVersion && <Field label="Foxboro Version" value={siteConfig.foxboroVersion} />}
              {w.notes && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Notes</p>
                  <p className="mt-0.5 text-sm text-slate-300 whitespace-pre-wrap">{w.notes}</p>
                </div>
              )}
              {siteConfig?.platformNotes && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Platform Notes</p>
                  <p className="mt-0.5 text-sm text-slate-400 whitespace-pre-wrap">{siteConfig.platformNotes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: approvals + activity */}
        <div className="lg:col-span-3 space-y-4">
          {/* Approval panel */}
          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-ink-800 pb-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Approvals
              </p>
              <span className="text-xs tabular-nums text-slate-400">
                {approvedCount} / {APPROVER_ROLES.length} · {w.approvalPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-ink-700">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  allApproved ? 'bg-ok-500' :
                  APPROVER_ROLES.some((r) => w.approvals[r].status === 'rejected') ? 'bg-danger-500' :
                  'bg-warn-500'
                }`}
                style={{ width: `${w.approvalPct}%` }}
              />
            </div>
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
          </div>

          {/* Activity feed */}
          {auditFeed.length > 0 && (
            <div className="panel p-4 space-y-3">
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-ink-500 border-b border-ink-800 pb-2">
                <Activity className="h-3.5 w-3.5" /> Activity
              </p>
              <ol className="space-y-2">
                {auditFeed.map((entry) => (
                  <li key={entry.id} className="flex gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {entry.eventType === 'role_approved'   ? <CheckCircle2 className="h-3.5 w-3.5 text-ok-400" /> :
                       entry.eventType === 'role_rejected'   ? <AlertTriangle className="h-3.5 w-3.5 text-danger-400" /> :
                       entry.eventType === 'escalation'      ? <BellRing className="h-3.5 w-3.5 text-danger-400" /> :
                       entry.eventType === 'reminder'        ? <Bell className="h-3.5 w-3.5 text-warn-400" /> :
                       entry.eventType === 'chg_linked'      ? <ExternalLink className="h-3.5 w-3.5 text-ok-400" /> :
                       <CalendarClock className="h-3.5 w-3.5 text-slate-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-300">
                        <span className="font-medium">{entry.actor}</span>
                        {' · '}
                        {AUDIT_EVENT_LABELS[entry.eventType]}
                        {entry.role && ` (${ROLE_LABELS[entry.role]})`}
                      </p>
                      {entry.detail && (
                        <p className="text-[11px] text-slate-500 truncate">{entry.detail}</p>
                      )}
                      <p className="text-[10px] text-ink-500">
                        {new Date(entry.timestamp).toLocaleString('en-US', {
                          month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
