import { useEffect, useState } from 'react';
import {
  Building2, Users, Mail, Link2, Bell, Shield,
  Plus, Trash2, Pencil, Check, RotateCcw, Save,
  Eye, EyeOff, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useAdminStore } from '../stores/useAdminStore';
import type { SiteConfig, UserConfig, VendorGroup, EmailEventType, ApproverRole, AssetType, SystemType } from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, EMAIL_EVENT_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS,
} from '../types';

// ── Tab bar ───────────────────────────────────────────────────────────────────

type Tab = 'sites' | 'users' | 'vendors' | 'email' | 'servicenow' | 'escalation';

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'sites',       label: 'Sites',             icon: Building2 },
  { id: 'users',       label: 'Users & Roles',     icon: Users     },
  { id: 'vendors',     label: 'Vendor Groups',     icon: Shield    },
  { id: 'email',       label: 'Email Templates',   icon: Mail      },
  { id: 'servicenow',  label: 'ServiceNow',        icon: Link2     },
  { id: 'escalation',  label: 'Escalation Rules',  icon: Bell      },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs text-slate-400">{label}</label>
      {children}
    </div>
  );
}

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{title}</p>
      {action}
    </div>
  );
}

// ── Sites tab ────────────────────────────────────────────────────────────────

const BLANK_SITE: Omit<SiteConfig, 'id'> = {
  name: '', assetType: 'compressor_station', systemTypes: ['emerson_deltav'],
  defaultApprovers: {}, stakeholderEmails: [], snowAssignmentGroup: '', timezone: 'America/Chicago',
};

function SitesTab() {
  const { siteConfigs, vendorGroups, addSite, updateSite, removeSite, updateVendorGroup } = useAdminStore();
  const [adding, setAdding]         = useState(false);
  const [editing, setEditing]       = useState<string | null>(null);
  const [form, setForm]             = useState<Omit<SiteConfig, 'id'>>(BLANK_SITE);
  const [emailInput, setEmailInput] = useState('');
  const [vendorId, setVendorId]     = useState('');

  function openAdd() {
    setForm(BLANK_SITE); setEmailInput(''); setVendorId('');
    setAdding(true); setEditing(null);
  }
  function openEdit(s: SiteConfig) {
    setForm({ ...s }); setEmailInput(s.stakeholderEmails.join(', '));
    setEditing(s.id); setAdding(false);
    const vg = vendorGroups.find((g) => g.siteIds.includes(s.id));
    setVendorId(vg?.id ?? '');
  }
  function close() { setAdding(false); setEditing(null); setVendorId(''); }

  function toggleSystem(v: SystemType) {
    setForm((f) => ({
      ...f,
      systemTypes: f.systemTypes.includes(v)
        ? f.systemTypes.filter((x) => x !== v)
        : [...f.systemTypes, v],
    }));
  }

  function applyVendorAssignment(siteId: string, newVendorId: string) {
    const prevVg = vendorGroups.find((g) => g.siteIds.includes(siteId));
    if (prevVg && prevVg.id !== newVendorId) {
      updateVendorGroup(prevVg.id, { siteIds: prevVg.siteIds.filter((id) => id !== siteId) });
    }
    if (newVendorId) {
      const newVg = useAdminStore.getState().vendorGroups.find((g) => g.id === newVendorId);
      if (newVg && !newVg.siteIds.includes(siteId)) {
        updateVendorGroup(newVg.id, { siteIds: [...newVg.siteIds, siteId] });
      }
    }
  }

  function save() {
    if (!form.name.trim()) return;
    const emails = emailInput.split(',').map((e) => e.trim()).filter(Boolean);
    const payload = { ...form, stakeholderEmails: emails };
    if (adding) {
      addSite(payload);
      if (vendorId) {
        const newSite = useAdminStore.getState().siteConfigs.find((s) => s.name === payload.name);
        if (newSite) applyVendorAssignment(newSite.id, vendorId);
      }
    } else if (editing) {
      updateSite(editing, payload);
      applyVendorAssignment(editing, vendorId);
    }
    close();
  }

  const FormArea = (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4 space-y-3">
      <p className="text-sm font-medium text-white">{adding ? 'New Site' : 'Edit Site'}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Site Name *">
          <input className="input-field w-full" placeholder="e.g. Station 4 — Permian"
            value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </Field>
        <Field label="Asset Type">
          <select className="input-field w-full" value={form.assetType}
            onChange={(e) => setForm((f) => ({ ...f, assetType: e.target.value as AssetType }))}>
            <option value="compressor_station">Compressor Station</option>
            <option value="gas_plant">Gas Plant</option>
          </select>
        </Field>
      </div>
      <Field label="System Types">
        <div className="flex gap-2 flex-wrap">
          {(['emerson_deltav', 'aveva_wonderware', 'foxboro', 'both'] as SystemType[]).map((v) => (
            <label key={v} className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" className="accent-accent-500"
                checked={form.systemTypes.includes(v)}
                onChange={() => toggleSystem(v)} />
              <span className="text-sm text-slate-300">{SYSTEM_TYPE_LABELS[v]}</span>
            </label>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="ServiceNow Assignment Group">
          <input className="input-field w-full" placeholder="e.g. OT-Controls"
            value={form.snowAssignmentGroup}
            onChange={(e) => setForm((f) => ({ ...f, snowAssignmentGroup: e.target.value }))} />
        </Field>
        <Field label="Timezone">
          <input className="input-field w-full" placeholder="e.g. America/Chicago"
            value={form.timezone}
            onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))} />
        </Field>
      </div>
      <Field label="Supporting Vendor">
        <select className="input-field w-full" value={vendorId}
          onChange={(e) => setVendorId(e.target.value)}>
          <option value="">— Unassigned —</option>
          {vendorGroups.filter((g) => g.isActive).map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
          {vendorGroups.filter((g) => !g.isActive).length > 0 && (
            <optgroup label="Inactive">
              {vendorGroups.filter((g) => !g.isActive).map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </optgroup>
          )}
        </select>
      </Field>
      <Field label="Stakeholder Emails (comma-separated)">
        <input className="input-field w-full" placeholder="ops@company.com, it@company.com"
          value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {(form.systemTypes.includes('emerson_deltav') || form.systemTypes.includes('both')) && (
          <Field label="DeltaV Version">
            <input className="input-field w-full" placeholder="e.g. 14.3.1"
              value={form.deltavVersion ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, deltavVersion: e.target.value || undefined }))} />
          </Field>
        )}
        {(form.systemTypes.includes('aveva_wonderware') || form.systemTypes.includes('both')) && (
          <Field label="Wonderware Version">
            <input className="input-field w-full" placeholder="e.g. InTouch 2020 R2"
              value={form.wonderwareVersion ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, wonderwareVersion: e.target.value || undefined }))} />
          </Field>
        )}
        {(form.systemTypes.includes('foxboro') || form.systemTypes.includes('both')) && (
          <Field label="Foxboro Version">
            <input className="input-field w-full" placeholder="e.g. Foxboro Evo R3"
              value={form.foxboroVersion ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, foxboroVersion: e.target.value || undefined }))} />
          </Field>
        )}
      </div>
      <Field label="Platform Notes">
        <textarea className="input-field w-full resize-none text-sm" rows={2}
          placeholder="Patching instructions, known issues, special configuration…"
          value={form.platformNotes ?? ''}
          onChange={(e) => setForm((f) => ({ ...f, platformNotes: e.target.value || undefined }))} />
      </Field>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={save} className="btn-primary text-sm">
          <Save className="h-3.5 w-3.5" /> Save Site
        </button>
        <button type="button" onClick={close} className="btn-ghost text-sm">Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <SectionHeader title="Configured Sites"
        action={<button type="button" onClick={openAdd} className="btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add Site</button>} />
      {adding && FormArea}
      {siteConfigs.length === 0 && !adding && (
        <p className="text-sm text-slate-500 italic">No sites configured yet.</p>
      )}
      {siteConfigs.map((s) => {
        const assignedVg = vendorGroups.find((g) => g.siteIds.includes(s.id));
        return (
          <div key={s.id} className="space-y-2">
          <div className="panel p-4 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-white">{s.name}</p>
              <p className="text-xs text-slate-500">
                {ASSET_TYPE_LABELS[s.assetType]} · {s.systemTypes.map((t) => SYSTEM_TYPE_LABELS[t]).join(', ')}
              </p>
              {assignedVg && (
                <p className="text-xs text-accent-400">Vendor: {assignedVg.name}</p>
              )}
              {s.snowAssignmentGroup && (
                <p className="text-xs text-slate-500">CHG Group: {s.snowAssignmentGroup}</p>
              )}
              {s.deltavVersion && (
                <p className="text-xs text-slate-500">DeltaV: {s.deltavVersion}</p>
              )}
              {s.wonderwareVersion && (
                <p className="text-xs text-slate-500">Wonderware: {s.wonderwareVersion}</p>
              )}
              {s.foxboroVersion && (
                <p className="text-xs text-slate-500">Foxboro: {s.foxboroVersion}</p>
              )}
              {s.stakeholderEmails.length > 0 && (
                <p className="text-xs text-slate-500 truncate">
                  Stakeholders: {s.stakeholderEmails.join(', ')}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => openEdit(s)}
                className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => removeSite(s.id)}
                className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-danger-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {editing === s.id && FormArea}
        </div>
        );
      })}
    </div>
  );
}

// ── Vendor groups tab ─────────────────────────────────────────────────────────

const BLANK_VG: Omit<VendorGroup, 'id'> = {
  name: '', siteIds: [], contactPerson: '', contactEmail: '', notes: '', isActive: true,
};

function VendorGroupsTab() {
  const { vendorGroups, siteConfigs, addVendorGroup, updateVendorGroup, removeVendorGroup } = useAdminStore();
  const [adding, setAdding]   = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm]       = useState<Omit<VendorGroup, 'id'>>(BLANK_VG);

  const compressorSites = siteConfigs
    .filter((s) => s.assetType === 'compressor_station')
    .sort((a, b) => a.name.localeCompare(b.name));
  const gasPlantSites = siteConfigs
    .filter((s) => s.assetType === 'gas_plant')
    .sort((a, b) => a.name.localeCompare(b.name));

  function openAdd() { setForm(BLANK_VG); setAdding(true); setEditing(null); }
  function openEdit(g: VendorGroup) { setForm({ ...g }); setEditing(g.id); setAdding(false); }
  function close() { setAdding(false); setEditing(null); }

  function toggleSite(id: string) {
    setForm((f) => ({
      ...f,
      siteIds: f.siteIds.includes(id) ? f.siteIds.filter((x) => x !== id) : [...f.siteIds, id],
    }));
  }

  function toggleGroup(ids: string[]) {
    const allIn = ids.every((id) => form.siteIds.includes(id));
    setForm((f) => ({
      ...f,
      siteIds: allIn
        ? f.siteIds.filter((id) => !ids.includes(id))
        : [...new Set([...f.siteIds, ...ids])],
    }));
  }

  function save() {
    if (!form.name.trim()) return;
    if (adding)       { addVendorGroup(form); }
    else if (editing) { updateVendorGroup(editing, form); }
    close();
  }

  const SiteChecklist = (
    <div className="space-y-3 rounded-lg border border-ink-700 bg-ink-800/40 p-3 max-h-64 overflow-y-auto">
      {compressorSites.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">Compressor Stations</p>
            <button type="button" onClick={() => toggleGroup(compressorSites.map((s) => s.id))}
              className="text-[10px] text-accent-400 hover:underline">
              {compressorSites.every((s) => form.siteIds.includes(s.id)) ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {compressorSites.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" className="accent-accent-500 shrink-0"
                  checked={form.siteIds.includes(s.id)} onChange={() => toggleSite(s.id)} />
                <span className="text-xs text-slate-300 truncate">{s.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {gasPlantSites.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">Gas Plants</p>
            <button type="button" onClick={() => toggleGroup(gasPlantSites.map((s) => s.id))}
              className="text-[10px] text-accent-400 hover:underline">
              {gasPlantSites.every((s) => form.siteIds.includes(s.id)) ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {gasPlantSites.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" className="accent-accent-500 shrink-0"
                  checked={form.siteIds.includes(s.id)} onChange={() => toggleSite(s.id)} />
                <span className="text-xs text-slate-300 truncate">{s.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {siteConfigs.length === 0 && (
        <p className="text-xs text-slate-500 italic">No sites configured yet — add sites in the Sites tab first.</p>
      )}
    </div>
  );

  const FormArea = (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4 space-y-4">
      <p className="text-sm font-medium text-white">{adding ? 'New Vendor Group' : 'Edit Vendor Group'}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Group Name *">
          <input className="input-field w-full" placeholder="e.g. Emerson Field Services"
            value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </Field>
        <Field label="Status">
          <label className="flex cursor-pointer items-center gap-2 pt-1.5">
            <div onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={`relative h-5 w-9 cursor-pointer rounded-full transition-colors ${form.isActive ? 'bg-ok-500' : 'bg-ink-600'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-slate-300">{form.isActive ? 'Active' : 'Inactive'}</span>
          </label>
        </Field>
        <Field label="Contact Person">
          <input className="input-field w-full" placeholder="Full name"
            value={form.contactPerson} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} />
        </Field>
        <Field label="Contact Email">
          <input type="email" className="input-field w-full" placeholder="contact@vendor.com"
            value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea className="input-field w-full resize-none text-sm" rows={2}
          placeholder="Vendor scope, supported platforms, special notes…"
          value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
      </Field>
      <div>
        <p className="mb-1.5 text-xs text-slate-400">
          Assigned Sites <span className="text-slate-600">({form.siteIds.length} selected)</span>
        </p>
        {SiteChecklist}
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={save} className="btn-primary text-sm">
          <Save className="h-3.5 w-3.5" /> Save Group
        </button>
        <button type="button" onClick={close} className="btn-ghost text-sm">Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <SectionHeader title="Vendor Groups"
        action={<button type="button" onClick={openAdd} className="btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add Group</button>} />
      <p className="text-xs text-slate-500">
        Vendor groups restrict access so external vendors only see their assigned sites.
        Use the <strong className="text-slate-400">Vendor Access</strong> dropdown in the sidebar to simulate a vendor login.
        Admins and staff (no vendor group selected) always see all sites.
      </p>
      {adding && FormArea}
      {vendorGroups.length === 0 && !adding && (
        <p className="text-sm text-slate-500 italic">No vendor groups configured yet.</p>
      )}
      {vendorGroups.map((g) => {
        const assignedSites = siteConfigs.filter((s) => g.siteIds.includes(s.id));
        const preview = assignedSites.slice(0, 4).map((s) => s.name).join(', ');
        const overflow = assignedSites.length > 4 ? ` +${assignedSites.length - 4} more` : '';
        return (
          <div key={g.id} className="space-y-2">
            <div className="panel p-4 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-white">{g.name}</p>
                  {!g.isActive && <span className="pill bg-ink-700 text-slate-500 text-[10px]">Inactive</span>}
                </div>
                {g.contactPerson && (
                  <p className="text-xs text-slate-500">{g.contactPerson}{g.contactEmail ? ` · ${g.contactEmail}` : ''}</p>
                )}
                <p className="text-xs text-slate-500 mt-0.5">
                  {assignedSites.length} site{assignedSites.length !== 1 ? 's' : ''} assigned
                  {assignedSites.length > 0 && (
                    <span className="ml-1 text-slate-600">({preview}{overflow})</span>
                  )}
                </p>
                {g.notes && <p className="mt-1 text-xs text-slate-600 italic truncate">{g.notes}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => openEdit(g)}
                  className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => removeVendorGroup(g.id)}
                  className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-danger-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {editing === g.id && FormArea}
          </div>
        );
      })}
    </div>
  );
}

// ── Users tab ────────────────────────────────────────────────────────────────

const BLANK_USER: Omit<UserConfig, 'id'> = {
  name: '', email: '', phone: '', roles: [], siteIds: [], isActive: true,
};

function UsersTab() {
  const { userConfigs, siteConfigs, addUser, updateUser, removeUser } = useAdminStore();
  const [adding, setAdding]   = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm]       = useState<Omit<UserConfig, 'id'>>(BLANK_USER);

  function openAdd() { setForm(BLANK_USER); setAdding(true); setEditing(null); }
  function openEdit(u: UserConfig) { setForm({ ...u }); setEditing(u.id); setAdding(false); }
  function close() { setAdding(false); setEditing(null); }

  function toggleRole(r: ApproverRole) {
    setForm((f) => ({
      ...f,
      roles: f.roles.includes(r) ? f.roles.filter((x) => x !== r) : [...f.roles, r],
    }));
  }
  function toggleSite(id: string) {
    setForm((f) => ({
      ...f,
      siteIds: f.siteIds.includes(id) ? f.siteIds.filter((x) => x !== id) : [...f.siteIds, id],
    }));
  }

  function save() {
    if (!form.name.trim() || !form.email.trim()) return;
    if (adding)       { addUser(form); }
    else if (editing) { updateUser(editing, form); }
    close();
  }

  const FormArea = (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4 space-y-3">
      <p className="text-sm font-medium text-white">{adding ? 'New User' : 'Edit User'}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Full Name *">
          <input className="input-field w-full" placeholder="First Last"
            value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </Field>
        <Field label="Email *">
          <input type="email" className="input-field w-full" placeholder="user@company.com"
            value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        </Field>
        <Field label="Phone">
          <input className="input-field w-full" placeholder="(555) 000-0000"
            value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        </Field>
        <Field label="Status">
          <label className="flex cursor-pointer items-center gap-2 pt-1.5">
            <div onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={`relative h-5 w-9 cursor-pointer rounded-full transition-colors ${form.isActive ? 'bg-ok-500' : 'bg-ink-600'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-slate-300">{form.isActive ? 'Active' : 'Inactive'}</span>
          </label>
        </Field>
      </div>
      <Field label="Approver Roles">
        <div className="flex flex-wrap gap-2 pt-1">
          {APPROVER_ROLES.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" className="accent-accent-500"
                checked={form.roles.includes(r)} onChange={() => toggleRole(r)} />
              <span className="text-sm text-slate-300">{ROLE_LABELS[r]}</span>
            </label>
          ))}
        </div>
      </Field>
      {siteConfigs.length > 0 && (
        <Field label="Site Access">
          <div className="flex flex-wrap gap-2 pt-1">
            {siteConfigs.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" className="accent-accent-500"
                  checked={form.siteIds.includes(s.id)} onChange={() => toggleSite(s.id)} />
                <span className="text-sm text-slate-300">{s.name}</span>
              </label>
            ))}
          </div>
        </Field>
      )}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={save} className="btn-primary text-sm">
          <Save className="h-3.5 w-3.5" /> Save User
        </button>
        <button type="button" onClick={close} className="btn-ghost text-sm">Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <SectionHeader title="Users"
        action={<button type="button" onClick={openAdd} className="btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add User</button>} />
      {adding && FormArea}
      {userConfigs.length === 0 && !adding && (
        <p className="text-sm text-slate-500 italic">No users configured yet.</p>
      )}
      {userConfigs.map((u) => (
        <div key={u.id} className="space-y-2">
          <div className="panel p-4 flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-white">{u.name}</p>
                {!u.isActive && <span className="pill bg-ink-700 text-slate-500 text-[10px]">Inactive</span>}
              </div>
              <p className="text-xs text-slate-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {u.roles.map((r) => (
                  <span key={r} className="pill border border-ink-600 bg-ink-800 text-slate-400 text-[10px]">
                    {ROLE_LABELS[r]}
                  </span>
                ))}
                {u.roles.length === 0 && <span className="text-xs text-slate-600 italic">No roles assigned</span>}
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => openEdit(u)}
                className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => removeUser(u.id)}
                className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-danger-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {editing === u.id && FormArea}
        </div>
      ))}
    </div>
  );
}

// ── Email templates tab ───────────────────────────────────────────────────────

function EmailTemplatesTab() {
  const { emailTemplates, updateTemplate, resetTemplate } = useAdminStore();
  const [open, setOpen]     = useState<EmailEventType | null>(null);
  const [draft, setDraft]   = useState({ subject: '', body: '' });
  const [dirty, setDirty]   = useState(false);

  function expand(event: EmailEventType) {
    const t = emailTemplates[event];
    setDraft({ subject: t.subject, body: t.body });
    setDirty(false);
    setOpen((prev) => prev === event ? null : event);
  }

  function save(event: EmailEventType) {
    updateTemplate(event, draft);
    setDirty(false);
  }

  function reset(event: EmailEventType) {
    resetTemplate(event);
    const t = emailTemplates[event];
    setDraft({ subject: t.subject, body: t.body });
    setDirty(false);
  }

  const events = Object.keys(EMAIL_EVENT_LABELS) as EmailEventType[];

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500 mb-3">
        Email Templates
      </p>
      <p className="text-xs text-slate-500 mb-3">
        Variables: <code className="text-slate-300 text-[11px]">{'{{site}}'}</code>{' '}
        <code className="text-slate-300 text-[11px]">{'{{startDate}}'}</code>{' '}
        <code className="text-slate-300 text-[11px]">{'{{vendorEngineer}}'}</code>{' '}
        <code className="text-slate-300 text-[11px]">{'{{approvalLink}}'}</code>{' '}
        <code className="text-slate-300 text-[11px]">{'{{changeNumber}}'}</code>{' '}
        <code className="text-slate-300 text-[11px]">{'{{approvalPercent}}'}</code>
      </p>
      {events.map((event) => {
        const isOpen = open === event;
        const t = emailTemplates[event];
        return (
          <div key={event} className="rounded-lg border border-ink-700 overflow-hidden">
            <button type="button" onClick={() => expand(event)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-ink-800/40 transition-colors text-left">
              <div>
                <p className="text-sm font-medium text-slate-200">{EMAIL_EVENT_LABELS[event]}</p>
                <p className="text-xs text-slate-500 truncate max-w-md">{t.subject}</p>
              </div>
              {isOpen ? <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
                       : <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />}
            </button>
            {isOpen && (
              <div className="border-t border-ink-700 bg-ink-900/50 px-4 pb-4 pt-3 space-y-3">
                <Field label="Subject">
                  <input className="input-field w-full text-sm" value={draft.subject}
                    onChange={(e) => { setDraft((d) => ({ ...d, subject: e.target.value })); setDirty(true); }} />
                </Field>
                <Field label="Body">
                  <textarea className="input-field w-full resize-none text-sm font-mono" rows={6}
                    value={draft.body}
                    onChange={(e) => { setDraft((d) => ({ ...d, body: e.target.value })); setDirty(true); }} />
                </Field>
                <div className="flex gap-2">
                  <button type="button" onClick={() => save(event)}
                    disabled={!dirty}
                    className={`btn text-xs ${dirty ? 'btn-primary' : 'bg-ink-700 text-slate-500 cursor-not-allowed'}`}>
                    <Check className="h-3.5 w-3.5" /> Save
                  </button>
                  <button type="button" onClick={() => reset(event)}
                    className="btn-ghost text-xs border border-ink-600">
                    <RotateCcw className="h-3.5 w-3.5" /> Reset to Default
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── ServiceNow tab ────────────────────────────────────────────────────────────

function ServiceNowTab() {
  const { snowConfig, updateSnowConfig } = useAdminStore();
  const [form, setForm]   = useState(snowConfig);
  const [saved, setSaved] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [apiToken, setApiToken]   = useState('');

  function save() {
    updateSnowConfig(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-5 max-w-xl">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        ServiceNow Integration
      </p>
      <div className="rounded-lg border border-warn-800/40 bg-warn-950/20 px-4 py-2 text-xs text-warn-300">
        API credentials are stored locally in your browser. Do not enter production credentials
        on a shared device.
      </div>
      <div className="space-y-3">
        <Field label="Instance URL">
          <input className="input-field w-full" placeholder="https://yourcompany.service-now.com"
            value={form.instanceUrl} onChange={(e) => setForm((f) => ({ ...f, instanceUrl: e.target.value }))} />
        </Field>
        <Field label="Username / Service Account">
          <input className="input-field w-full" placeholder="svc-patchdesk"
            value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
        </Field>
        <Field label="API Token (session only — not persisted)">
          <div className="relative">
            <input type={showToken ? 'text' : 'password'} className="input-field w-full pr-10"
              placeholder="Paste token…" value={apiToken}
              onChange={(e) => setApiToken(e.target.value)} />
            <button type="button" onClick={() => setShowToken((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
              {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <Field label="Default Assignment Group">
          <input className="input-field w-full" placeholder="OT-Controls"
            value={form.assignmentGroup}
            onChange={(e) => setForm((f) => ({ ...f, assignmentGroup: e.target.value }))} />
        </Field>
        <Field label="Change Type">
          <select className="input-field w-full" value={form.changeType}
            onChange={(e) => setForm((f) => ({ ...f, changeType: e.target.value as 'standard' | 'normal' }))}>
            <option value="standard">Standard</option>
            <option value="normal">Normal</option>
          </select>
        </Field>
        <Field label="Short Description Template">
          <input className="input-field w-full font-mono text-sm"
            value={form.shortDescriptionTemplate}
            onChange={(e) => setForm((f) => ({ ...f, shortDescriptionTemplate: e.target.value }))} />
          <p className="mt-1 text-[11px] text-slate-500">
            Variables: {'{{site}}'} {'{{startDate}}'} {'{{systemType}}'}
          </p>
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} className="btn-primary text-sm">
          {saved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> Save Configuration</>}
        </button>
        <button type="button" disabled
          className="btn bg-ink-700 text-slate-500 cursor-not-allowed text-sm opacity-60">
          <Link2 className="h-4 w-4" /> Test Connection
        </button>
        <span className="text-xs text-slate-600 italic">Test connection — coming soon</span>
      </div>
    </div>
  );
}

// ── Escalation rules tab ──────────────────────────────────────────────────────

function EscalationTab() {
  const { escalationConfig, updateEscalation } = useAdminStore();
  const [form, setForm]   = useState(escalationConfig);
  const [saved, setSaved] = useState(false);

  function save() {
    updateEscalation(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-5 max-w-xl">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        Reminder & Escalation Timing
      </p>
      <p className="text-sm text-slate-400">
        These rules apply to all six approver roles. Reminders and escalation emails
        are sent automatically when approvers have not responded within the configured windows.
      </p>

      <div className="panel divide-y divide-ink-800">
        {[
          {
            key: 'reminderHours' as const,
            label: 'Send reminder after',
            description: 'Email sent to pending approvers if no response within this many hours.',
          },
          {
            key: 'escalationHours' as const,
            label: 'Escalate to manager after',
            description: 'Email sent to the approver\'s manager if still no response.',
          },
        ].map(({ key, label, description }) => (
          <div key={key} className="flex items-center justify-between px-4 py-4 gap-4">
            <div>
              <p className="text-sm font-medium text-white">{label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="number" min={1} max={720}
                className="input-field w-20 text-center text-sm tabular-nums"
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: Number(e.target.value) }))}
              />
              <span className="text-sm text-slate-400">hours</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-3 text-xs text-slate-400 space-y-1">
        <p className="font-medium text-slate-300">Current settings</p>
        <p>Reminder sent after <strong className="text-white">{form.reminderHours}h</strong> of no response</p>
        <p>Manager escalation after <strong className="text-white">{form.escalationHours}h</strong> of no response</p>
        <p className="text-slate-600">Note: Email delivery requires SMTP configuration and a server-side scheduler. In the current client-only build, timing rules are saved for future backend integration.</p>
      </div>

      <button type="button" onClick={save} className="btn-primary text-sm">
        {saved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> Save Rules</>}
      </button>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export function AdminPage() {
  const initialize = useAdminStore((s) => s.initialize);
  const [activeTab, setActiveTab] = useState<Tab>('sites');
  useEffect(() => { void initialize(); }, [initialize]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Admin</h1>
        <p className="mt-1 text-sm text-slate-400">
          Sites, users, email templates, ServiceNow integration, and escalation configuration.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-ink-700 pb-0">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 rounded-t-md px-3 py-2 text-sm font-medium transition-colors -mb-px ${
              activeTab === id
                ? 'border border-b-ink-950 border-ink-700 bg-ink-950 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="min-h-[400px]">
        {activeTab === 'sites'      && <SitesTab />}
        {activeTab === 'users'      && <UsersTab />}
        {activeTab === 'vendors'    && <VendorGroupsTab />}
        {activeTab === 'email'      && <EmailTemplatesTab />}
        {activeTab === 'servicenow' && <ServiceNowTab />}
        {activeTab === 'escalation' && <EscalationTab />}
      </div>
    </div>
  );
}
