import { Settings } from 'lucide-react';

const SECTIONS = [
  { label: 'Sites',            description: 'Manage compressor stations and gas plants' },
  { label: 'Users & Roles',    description: 'Assign approver roles and site access' },
  { label: 'Email Templates',  description: 'Customize notification email content' },
  { label: 'ServiceNow',       description: 'CHG auto-creation credentials and field mapping' },
  { label: 'Escalation Rules', description: 'Reminder and escalation timing per role' },
];

export function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Admin</h1>
        <p className="mt-1 text-sm text-slate-400">
          Sites, users, email templates, ServiceNow integration, and escalation configuration.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map(({ label, description }) => (
          <div key={label} className="panel panel-hover flex items-start gap-3 p-4 opacity-60">
            <Settings className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <p className="font-medium text-slate-200">{label}</p>
              <p className="text-xs text-slate-400">{description}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500">
        Admin configuration coming in the next build phase.
      </p>
    </div>
  );
}
