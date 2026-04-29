import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, X, CalendarClock, ChevronDown, ChevronUp,
  Trash2, Send, CheckCircle2, AlertTriangle, Clock,
  Zap, Building2, Info, CalendarRange, ExternalLink,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useAdminStore } from '../stores/useAdminStore';
import { useVendorFilter } from '../stores/useSessionStore';
import type { NewWindowInput } from '../stores/usePatchingStore';
import type {
  PatchWindow, WindowStatus, ApproverRole,
  AssetType, SystemType, PatchCategory, ArrivalTime, PatchCycle,
} from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS, PATCH_CATEGORY_LABELS, PATCH_CYCLE_LABELS,
} from '../types';

// ── Status badge ─────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<WindowStatus, string> = {
  draft:            'bg-ink-700 text-slate-300',
  pending_approval: 'bg-warn-900/60 text-warn-300 border border-warn-700',
  approved:         'bg-ok-900/60 text-ok-300 border border-ok-700',
  scheduled:        'bg-ok-900/60 text-ok-300 border border-ok-700',
  in_progress:      'bg-accent-900/60 text-accent-300 border border-accent-700',
  completed:        'bg-ink-700 text-slate-400',
  cancelled:        'bg-ink-700 text-slate-500 line-through',
  needs_reapproval: 'bg-danger-900/60 text-danger-300 border border-danger-700',
};

function StatusBadge({ status }: { status: WindowStatus }) {
  return (
    <span className={`pill text-[11px] ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

// ── Approval progress bar ─────────────────────────────────────────────────────

function ApprovalBar({ pct, approvals }: { pct: number; approvals: PatchWindow['approvals'] }) {
  const approved  = APPROVER_ROLES.filter((r) => approvals[r].status === 'approved').length;
  const rejected  = APPROVER_ROLES.filter((r) => approvals[r].status === 'rejected').length;
  const color = pct === 100 ? 'bg-ok-500' : rejected > 0 ? 'bg-danger-500' : 'bg-warn-500';
  return (
    <div className="flex items-center gap-2 min-w-[100px]">
      <div className="flex-1 h-1.5 rounded-full bg-ink-700">
        <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-slate-400 tabular-nums w-14 text-right">
        {approved}/{APPROVER_ROLES.length} ({pct}%)
      </span>
    </div>
  );
}

// ── Row expand: approver detail ────────────────────────────────────────────────

function ApproverDetail({ approvals, controllerFlash }: { approvals: PatchWindow['approvals']; controllerFlash: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-3">
      {APPROVER_ROLES.map((role) => {
        const rec = approvals[role];
        const icon =
          rec.status === 'approved' ? <CheckCircle2 className="h-3.5 w-3.5 text-ok-400" /> :
          rec.status === 'rejected' ? <AlertTriangle className="h-3.5 w-3.5 text-danger-400" /> :
          <Clock className="h-3.5 w-3.5 text-slate-500" />;
        const ieHighlight = controllerFlash && role === 'IE';
        return (
          <div
            key={role}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${
              ieHighlight ? 'bg-ok-950/60 border border-ok-700' : 'bg-ink-800'
            }`}
          >
            {icon}
            <span className={`text-xs ${ieHighlight ? 'font-semibold text-ok-300' : 'text-slate-300'}`}>
              {ROLE_LABELS[role]}
            </span>
            {ieHighlight && <Zap className="h-3 w-3 text-ok-400 shrink-0" />}
            {rec.approverName && (
              <span className={`ml-auto text-[10px] truncate ${ieHighlight ? 'text-ok-400' : 'text-slate-500'}`}>
                {rec.approverName}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Reschedule inline form ────────────────────────────────────────────────────

function RescheduleForm({
  w,
  onClose,
}: {
  w: PatchWindow;
  onClose: () => void;
}) {
  const rescheduleWindow = usePatchingStore((s) => s.rescheduleWindow);
  const [startDate, setStartDate]     = useState(w.startDate);
  const [endDate, setEndDate]         = useState(w.endDate);
  const [arrivalTime, setArrivalTime] = useState<ArrivalTime>(w.arrivalTime);
  const [reason, setReason]           = useState('');
  const [errors, setErrors]           = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!startDate)                        e.start  = 'Start date required';
    if (!endDate)                          e.end    = 'End date required';
    if (startDate && endDate && endDate < startDate) e.end = 'End must be after start';
    if (!reason.trim())                    e.reason = 'A reason for the change is required';
    setErrors(e);
    if (Object.keys(e).length) return;
    rescheduleWindow(w.id, { startDate, endDate, arrivalTime, changeReason: reason });
    onClose();
  }

  return (
    <div className="rounded-lg border border-warn-800/60 bg-warn-950/30 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-warn-300 flex items-center gap-1.5">
          <CalendarRange className="h-3.5 w-3.5" /> Propose Schedule Change
        </p>
        <button type="button" onClick={onClose} className="text-slate-500 hover:text-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-slate-500">
        All six approver roles will be reset to pending and notified of the new dates.
      </p>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">New Start Date</label>
          <input type="date" className="input-field w-full text-sm" value={startDate}
            onChange={(e) => setStartDate(e.target.value)} />
          {errors.start && <p className="mt-0.5 text-[11px] text-danger-400">{errors.start}</p>}
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">New End Date</label>
          <input type="date" className="input-field w-full text-sm" value={endDate}
            onChange={(e) => setEndDate(e.target.value)} />
          {errors.end && <p className="mt-0.5 text-[11px] text-danger-400">{errors.end}</p>}
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Arrival</label>
          <select className="input-field w-full text-sm" value={arrivalTime}
            onChange={(e) => setArrivalTime(e.target.value as ArrivalTime)}>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-[11px] text-slate-400">Reason for change *</label>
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

// ── Table row ─────────────────────────────────────────────────────────────────

const RESCHEDULABLE: WindowStatus[] = [
  'pending_approval', 'approved', 'scheduled', 'needs_reapproval',
];

function WindowRow({
  w,
  onDelete,
  onSubmit,
}: {
  w: PatchWindow;
  onDelete: () => void;
  onSubmit: () => void;
}) {
  const [expanded, setExpanded]         = useState(false);
  const [showReschedule, setReschedule] = useState(false);

  const start = new Date(w.startDate);
  const end   = new Date(w.endDate);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <>
      <tr className="border-t border-ink-800 hover:bg-ink-800/40 transition-colors">
        <td className="px-4 py-3">
          <button
            type="button"
            onClick={() => { setExpanded((v) => !v); setReschedule(false); }}
            className="text-slate-400 hover:text-white"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </td>
        <td className="px-4 py-3">
          <p className="font-medium text-white">{w.site}</p>
          <p className="text-xs text-slate-500">
            {ASSET_TYPE_LABELS[w.assetType]}
            {w.patchCycle && (
              <span className="ml-1.5 font-medium text-accent-400">
                {PATCH_CYCLE_LABELS[w.patchCycle]} {w.cycleYear}
              </span>
            )}
          </p>
        </td>
        <td className="px-4 py-3 text-sm text-slate-300">{SYSTEM_TYPE_LABELS[w.systemType]}</td>
        <td className="px-4 py-3 text-sm text-slate-300">{PATCH_CATEGORY_LABELS[w.patchCategory]}</td>
        <td className="px-4 py-3">
          <p className="text-sm text-slate-200">{fmt(start)}</p>
          <p className="text-xs text-slate-500">{w.arrivalTime}</p>
        </td>
        <td className="px-4 py-3 text-sm text-slate-300">{fmt(end)}</td>
        <td className={`px-4 py-3 ${w.controllerFlash ? 'bg-danger-950/70' : ''}`}>
          {w.controllerFlash ? (
            <span className="pill bg-danger-800 text-danger-200 border border-danger-600 text-[11px] font-semibold">
              <Zap className="h-3 w-3" /> Yes
            </span>
          ) : (
            <span className="text-xs text-slate-500">No</span>
          )}
        </td>
        <td className="px-4 py-3">
          <p className="text-sm text-slate-200">{w.vendorEngineer || '—'}</p>
          {w.contactNumber && <p className="text-xs text-slate-500">{w.contactNumber}</p>}
        </td>
        <td className="px-4 py-3">
          <ApprovalBar pct={w.approvalPct} approvals={w.approvals} />
        </td>
        <td className="px-4 py-3">
          <StatusBadge status={w.status} />
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1">
            <Link
              to={`../windows/${w.id}`}
              title="View detail"
              className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            {w.status === 'draft' && (
              <button type="button" onClick={onSubmit} title="Submit for approval"
                className="rounded p-1 text-accent-400 hover:bg-ink-700">
                <Send className="h-3.5 w-3.5" />
              </button>
            )}
            {RESCHEDULABLE.includes(w.status) && (
              <button type="button"
                onClick={() => { setExpanded(true); setReschedule((v) => !v); }}
                title="Propose schedule change"
                className={`rounded p-1 hover:bg-ink-700 ${showReschedule ? 'text-warn-400' : 'text-slate-500 hover:text-warn-400'}`}>
                <CalendarRange className="h-3.5 w-3.5" />
              </button>
            )}
            <button type="button" onClick={onDelete} title="Delete"
              className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-danger-400">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-t border-ink-800 bg-ink-900/40">
          <td />
          <td colSpan={10} className="px-4 pb-3 pt-2 space-y-3">
            {showReschedule && (
              <RescheduleForm w={w} onClose={() => setReschedule(false)} />
            )}
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Approver Status
              </p>
              <ApproverDetail approvals={w.approvals} controllerFlash={w.controllerFlash} />
            </div>
            {w.notes && (
              <p className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Notes: </span>{w.notes}
              </p>
            )}
            {w.chgNumber && (
              <p className="text-xs text-ok-400">
                <span className="font-medium text-slate-300">CHG: </span>{w.chgNumber}
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ── New window form ───────────────────────────────────────────────────────────

const EMPTY_FORM: NewWindowInput = {
  site: '',
  assetType: 'compressor_station',
  systemType: 'emerson_deltav',
  patchCategory: 'microsoft_os',
  patchCycle: undefined,
  cycleYear: new Date().getFullYear(),
  startDate: '',
  endDate: '',
  arrivalTime: 'AM',
  controllerFlash: false,
  vendorEngineer: '',
  contactNumber: '',
  notes: '',
  approverNames: Object.fromEntries(APPROVER_ROLES.map((r) => [r, ''])) as Record<ApproverRole, string>,
};

function NewWindowModal({ onClose }: { onClose: () => void }) {
  const createWindow = usePatchingStore((s) => s.createWindow);
  const { initialize: initAdmin } = useAdminStore();
  const { filterSiteConfigs, vendorGroupId } = useVendorFilter();
  useEffect(() => { void initAdmin(); }, [initAdmin]);
  const siteConfigs = filterSiteConfigs();
  const [form, setForm] = useState<NewWindowInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof NewWindowInput, string>>>({});

  function set<K extends keyof NewWindowInput>(key: K, value: NewWindowInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const e: Partial<Record<keyof NewWindowInput, string>> = {};
    if (!form.site.trim())          e.site = 'Site name is required';
    if (!form.startDate)            e.startDate = 'Start date is required';
    if (!form.endDate)              e.endDate = 'End date is required';
    if (form.startDate && form.endDate && form.endDate < form.startDate)
      e.endDate = 'End must be after start';
    if (!form.vendorEngineer.trim()) e.vendorEngineer = 'Vendor engineer is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSave(andSubmit: boolean) {
    if (!validate()) return;
    createWindow({ ...form, vendorGroupId: vendorGroupId ?? undefined });
    if (andSubmit) {
      const store = usePatchingStore.getState();
      const created = store.windows[store.windows.length - 1];
      if (created) store.submitForApproval(created.id);
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-ink-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink-700 px-6 py-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-accent-400" />
            <h2 className="text-base font-semibold text-white">New Patch Window</h2>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 px-6 py-5">

          {/* Site & Asset */}
          <section className="space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Site & System
            </p>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Site *</label>
              <select
                className="input-field w-full"
                value={form.site}
                onChange={(e) => {
                  const cfg = siteConfigs.find((s) => s.name === e.target.value);
                  setForm((f) => ({
                    ...f,
                    site: e.target.value,
                    assetType: cfg?.assetType ?? f.assetType,
                  }));
                  setErrors((er) => ({ ...er, site: undefined }));
                }}
              >
                <option value="">— Select a site —</option>
                {siteConfigs.filter((s) => s.assetType === 'compressor_station').length > 0 && (
                  <optgroup label="Compressor Stations">
                    {siteConfigs
                      .filter((s) => s.assetType === 'compressor_station')
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </optgroup>
                )}
                {siteConfigs.filter((s) => s.assetType === 'gas_plant').length > 0 && (
                  <optgroup label="Gas Plants">
                    {siteConfigs
                      .filter((s) => s.assetType === 'gas_plant')
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </optgroup>
                )}
              </select>
              {errors.site && <p className="mt-1 text-xs text-danger-400">{errors.site}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Asset Type</label>
                <select
                  className="input-field w-full"
                  value={form.assetType}
                  onChange={(e) => set('assetType', e.target.value as AssetType)}
                >
                  <option value="compressor_station">Compressor Station</option>
                  <option value="gas_plant">Gas Plant</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">System Type</label>
                <select
                  className="input-field w-full"
                  value={form.systemType}
                  onChange={(e) => set('systemType', e.target.value as SystemType)}
                >
                  <option value="emerson_deltav">Emerson DeltaV</option>
                  <option value="aveva_wonderware">AVEVA Wonderware</option>
                  <option value="foxboro">Foxboro</option>
                  <option value="both">Both</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Patch Category</label>
              <select
                className="input-field w-full"
                value={form.patchCategory}
                onChange={(e) => set('patchCategory', e.target.value as PatchCategory)}
              >
                <option value="microsoft_os">Microsoft OS</option>
                <option value="emerson_deltav">Emerson / DeltaV</option>
                <option value="aveva_wonderware">AVEVA / Wonderware</option>
                <option value="foxboro">Foxboro</option>
                <option value="multi_vendor">Multi-Vendor</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Patch Cycle</label>
                <select
                  className="input-field w-full"
                  value={form.patchCycle ?? ''}
                  onChange={(e) => set('patchCycle', (e.target.value || undefined) as PatchCycle | undefined)}
                >
                  <option value="">— Not assigned —</option>
                  <option value="spring">Spring</option>
                  <option value="fall">Fall</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Cycle Year</label>
                <input
                  type="number"
                  min={2020}
                  max={2099}
                  className="input-field w-full"
                  value={form.cycleYear ?? ''}
                  onChange={(e) => set('cycleYear', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>
          </section>

          {/* Schedule */}
          <section className="space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Schedule
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Start Date *</label>
                <input
                  type="date"
                  className="input-field w-full"
                  value={form.startDate}
                  onChange={(e) => set('startDate', e.target.value)}
                />
                {errors.startDate && <p className="mt-1 text-xs text-danger-400">{errors.startDate}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">End Date *</label>
                <input
                  type="date"
                  className="input-field w-full"
                  value={form.endDate}
                  onChange={(e) => set('endDate', e.target.value)}
                />
                {errors.endDate && <p className="mt-1 text-xs text-danger-400">{errors.endDate}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Arrival Time</label>
                <select
                  className="input-field w-full"
                  value={form.arrivalTime}
                  onChange={(e) => set('arrivalTime', e.target.value as ArrivalTime)}
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2">
                  <div
                    role="checkbox"
                    aria-checked={form.controllerFlash}
                    tabIndex={0}
                    onClick={() => set('controllerFlash', !form.controllerFlash)}
                    onKeyDown={(e) => e.key === ' ' && set('controllerFlash', !form.controllerFlash)}
                    className={`relative h-5 w-9 rounded-full transition-colors ${
                      form.controllerFlash ? 'bg-warn-500' : 'bg-ink-600'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        form.controllerFlash ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </div>
                  <span className="text-sm text-slate-300">Controller Flash</span>
                  <Zap className={`h-3.5 w-3.5 ${form.controllerFlash ? 'text-warn-400' : 'text-slate-600'}`} />
                </label>
              </div>
            </div>
          </section>

          {/* Vendor */}
          <section className="space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Vendor Engineer
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Engineer Name *</label>
                <input
                  className="input-field w-full"
                  placeholder="Full name"
                  value={form.vendorEngineer}
                  onChange={(e) => set('vendorEngineer', e.target.value)}
                />
                {errors.vendorEngineer && (
                  <p className="mt-1 text-xs text-danger-400">{errors.vendorEngineer}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Contact Number</label>
                <input
                  className="input-field w-full"
                  placeholder="(555) 000-0000"
                  value={form.contactNumber}
                  onChange={(e) => set('contactNumber', e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* Approvers */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Approvers
              </p>
              <div className="flex items-center gap-1 rounded-md bg-ink-800 px-2 py-0.5">
                <Info className="h-3 w-3 text-slate-500" />
                <span className="text-[10px] text-slate-500">Optional — enter names or leave blank</span>
              </div>
            </div>
            {form.controllerFlash && (
              <div className="flex items-center gap-2 rounded-md border border-ok-700 bg-ok-950/40 px-3 py-2">
                <Zap className="h-3.5 w-3.5 shrink-0 text-ok-400" />
                <p className="text-xs text-ok-300">
                  Controller Flash requires an <strong>I&amp;E escort</strong> — assign an I&amp;E approver below.
                </p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {APPROVER_ROLES.map((role) => {
                const ieHighlight = form.controllerFlash && role === 'IE';
                return (
                  <div key={role}>
                    <label className={`mb-1 block text-xs ${ieHighlight ? 'font-semibold text-ok-300' : 'text-slate-400'}`}>
                      {ROLE_LABELS[role]}{ieHighlight && ' *'}
                    </label>
                    <input
                      className={`input-field w-full ${ieHighlight ? 'border-ok-600 bg-ok-950/30 text-ok-100 placeholder-ok-700 focus:border-ok-500 focus:ring-ok-500/20' : ''}`}
                      placeholder="Approver name"
                      value={form.approverNames[role]}
                      onChange={(e) =>
                        set('approverNames', { ...form.approverNames, [role]: e.target.value })
                      }
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Notes */}
          <section className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Notes / Scope
            </p>
            <textarea
              className="input-field w-full resize-none"
              rows={3}
              placeholder="Describe the patch scope, affected systems, or special instructions…"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-ink-700 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="button" onClick={() => handleSave(false)} className="btn-ghost border border-ink-600">
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="btn-primary"
          >
            <Send className="h-4 w-4" />
            Save &amp; Submit for Approval
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

const STATUS_FILTERS: (WindowStatus | 'all')[] = [
  'all', 'draft', 'pending_approval', 'needs_reapproval', 'approved', 'scheduled',
  'in_progress', 'completed', 'cancelled',
];

export function SchedulePage() {
  const { windows: allWindows, initialize, deleteWindow, submitForApproval } = usePatchingStore();
  const { filterWindows } = useVendorFilter();
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<WindowStatus | 'all'>('all');
  const [assetFilter, setAssetFilter] = useState<AssetType | 'all'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => { void initialize(); }, [initialize]);

  const windows = filterWindows(allWindows);

  const filtered = windows.filter((w) => {
    if (statusFilter !== 'all' && w.status !== statusFilter) return false;
    if (assetFilter !== 'all' && w.assetType !== assetFilter) return false;
    if (search && !w.site.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Patch Windows</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create and manage DeltaV / Wonderware patching windows for all sites.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4" />
          New Patch Window
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input-field w-48"
          placeholder="Search site…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-1">
          {(['all', 'compressor_station', 'gas_plant'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setAssetFilter(t)}
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                assetFilter === t
                  ? 'bg-accent-500 text-ink-950'
                  : 'bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-white'
              }`}
            >
              {t === 'all' ? 'All types' : t === 'compressor_station' ? 'Compressor' : 'Gas Plant'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? 'bg-accent-500 text-ink-950'
                  : 'bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-white'
              }`}
            >
              {s === 'all' ? 'All' : STATUS_LABELS[s]}
              {s !== 'all' && (
                <span className="ml-1 opacity-60">
                  {windows.filter((w) => w.status === s).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="panel p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">
            {windows.length === 0
              ? 'No patch windows yet'
              : 'No windows match the current filter'}
          </p>
          {windows.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Click <strong className="text-slate-300">New Patch Window</strong> to get started.
            </p>
          )}
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-ink-700 text-[11px] font-semibold uppercase tracking-widest text-ink-500">
                <th className="w-8 px-4 py-3" />
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3">System</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3">End Date</th>
                <th className="px-4 py-3">Ctrl Flash</th>
                <th className="px-4 py-3">Vendor Engineer</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => (
                <WindowRow
                  key={w.id}
                  w={w}
                  onDelete={() => deleteWindow(w.id)}
                  onSubmit={() => submitForApproval(w.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && <NewWindowModal onClose={() => setShowForm(false)} />}
    </div>
  );
}
