import { useDLDAStore } from '../stores/useDLDAStore';
import type { AssignmentTask, TaskType, OptimizationProfile } from '../types';
import { Play, CheckCircle, XCircle, Loader2, AlertTriangle } from 'lucide-react';

const TASK_COLORS: Record<TaskType, string> = {
  pretrip:  'bg-ink-600',
  posttrip: 'bg-ink-600',
  deadhead: 'bg-amber-600/50',
  load:     'bg-accent/70',
  drive:    'bg-accent/90',
  unload:   'bg-ok/70',
  swap:     'bg-purple-500/60',
  preload:  'bg-purple-500/60',
};

function TaskBlock({ task, windowStartMs, windowDurationMs }: { task: AssignmentTask; windowStartMs: number; windowDurationMs: number }) {
  const startMs = new Date(task.startTime).getTime();
  const endMs   = new Date(task.endTime).getTime();
  const left  = Math.max(0, (startMs - windowStartMs) / windowDurationMs * 100);
  const width = Math.max(0.3, (endMs - startMs) / windowDurationMs * 100);
  const clipped = left + width > 100;
  const actualWidth = clipped ? 100 - left : width;
  const label = `${task.type} · ${task.locationName} (${new Date(task.startTime).toUTCString().slice(17, 22)}–${new Date(task.endTime).toUTCString().slice(17, 22)})`;

  return (
    <div
      className={`absolute top-1 h-[calc(100%-8px)] rounded-sm text-[10px] font-mono text-white/80 overflow-hidden ${TASK_COLORS[task.type]}`}
      style={{ left: `${left}%`, width: `${actualWidth}%` }}
      title={label}
    >
      <span className="px-1 truncate leading-none select-none">{task.type}</span>
    </div>
  );
}

function HourTicks({ windowStartMs, windowDurationMs }: { windowStartMs: number; windowDurationMs: number }) {
  const ticks: number[] = [];
  const startHour = Math.ceil(windowStartMs / 3_600_000);
  const endHour   = Math.floor((windowStartMs + windowDurationMs) / 3_600_000);
  for (let h = startHour; h <= endHour; h++) ticks.push(h);
  return (
    <div className="relative h-6 border-b border-ink-700 ml-40">
      {ticks.map((h) => {
        const pos = ((h * 3_600_000 - windowStartMs) / windowDurationMs) * 100;
        if (pos < 0 || pos > 100) return null;
        return (
          <span
            key={h}
            className="absolute text-[10px] text-slate-400 font-mono -translate-x-1/2"
            style={{ left: `${pos}%` }}
          >
            {String(h % 24).padStart(2, '0')}:00
          </span>
        );
      })}
    </div>
  );
}

export function DispatchPage() {
  const store = useDLDAStore();
  const {
    drivers, driverSchedules, orders, currentPlan,
    optimizerStatus, optimizerProgress, optimizationProfiles, selectedProfile,
    selectedMarket, planningWindow,
    runOptimization, acceptPlan, rejectPlan,
    setSelectedDriver, setSelectedOrder,
    setProfile, setMarket, setPlanningWindow,
  } = store;

  const windowStartMs = new Date(planningWindow.start).getTime();
  const windowEndMs   = new Date(planningWindow.end).getTime();
  const windowDurationMs = windowEndMs - windowStartMs;
  const today = planningWindow.start.split('T')[0];

  const visibleDrivers = drivers.filter((d) => {
    if (selectedMarket !== 'ALL' && d.region !== selectedMarket) return false;
    const sched = driverSchedules.find((s) => s.driverId === d.driverId && s.date === today);
    return sched?.onDuty ?? false;
  });

  const unassigned = currentPlan
    ? currentPlan.unassignedOrders
    : orders.filter((o) => o.status === 'available').map((o) => ({
        orderId: o.orderId,
        reasonCode: 'no_driver' as const,
        reason: 'Not yet optimized',
      }));

  function handleRun() {
    void runOptimization({
      market: selectedMarket,
      planningWindow,
      profile: selectedProfile,
      selectedOrderIds: [],
      selectedDriverIds: [],
    });
  }

  const isPending  = currentPlan?.status === 'pending';
  const isRunning  = optimizerStatus === 'running';
  const profileCfg = optimizationProfiles.find((p) => p.profile === selectedProfile);

  return (
    <div className="flex h-screen flex-col bg-ink-950 text-white overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 border-b border-ink-700 bg-ink-900/60 px-4 py-2 shrink-0">
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400">Market</label>
          <select
            value={selectedMarket}
            onChange={(e) => setMarket(e.target.value)}
            className="rounded bg-ink-800 px-2 py-1 text-sm text-white border border-ink-600"
          >
            <option value="NORTH">NORTH</option>
            <option value="SOUTH">SOUTH</option>
            <option value="ALL">ALL</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <label className="text-xs text-slate-400">Window</label>
          <input
            type="datetime-local"
            value={planningWindow.start.slice(0, 16)}
            onChange={(e) => setPlanningWindow({ ...planningWindow, start: e.target.value + ':00.000Z' })}
            className="rounded bg-ink-800 px-2 py-1 text-xs text-white border border-ink-600"
          />
          <span className="text-slate-400">–</span>
          <input
            type="datetime-local"
            value={planningWindow.end.slice(0, 16)}
            onChange={(e) => setPlanningWindow({ ...planningWindow, end: e.target.value + ':00.000Z' })}
            className="rounded bg-ink-800 px-2 py-1 text-xs text-white border border-ink-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400">Profile</label>
          <select
            value={selectedProfile}
            onChange={(e) => setProfile(e.target.value as OptimizationProfile)}
            className="rounded bg-ink-800 px-2 py-1 text-sm text-white border border-ink-600"
          >
            {optimizationProfiles.map((p) => (
              <option key={p.profile} value={p.profile}>{p.label}</option>
            ))}
          </select>
        </div>

        <button
          onClick={handleRun}
          disabled={isRunning}
          className="ml-auto flex items-center gap-2 rounded bg-accent/80 px-3 py-1.5 text-sm font-semibold text-ink-950 hover:bg-accent disabled:opacity-50"
        >
          {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {isRunning ? 'Optimizing…' : 'Run Optimization'}
        </button>

        {isPending && (
          <>
            <button
              onClick={() => currentPlan && acceptPlan(currentPlan.planId)}
              className="flex items-center gap-1 rounded bg-ok/80 px-3 py-1.5 text-sm font-semibold text-ink-950 hover:bg-ok"
            >
              <CheckCircle className="h-4 w-4" /> Accept Plan
            </button>
            <button
              onClick={() => currentPlan && rejectPlan(currentPlan.planId)}
              className="flex items-center gap-1 rounded bg-danger/80 px-3 py-1.5 text-sm font-semibold text-white hover:bg-danger"
            >
              <XCircle className="h-4 w-4" /> Reject
            </button>
          </>
        )}
      </div>

      {/* Progress bar */}
      {isRunning && (
        <div className="h-1 bg-ink-800 shrink-0">
          <div className="h-full bg-accent transition-all duration-500" style={{ width: `${optimizerProgress}%` }} />
        </div>
      )}

      {/* Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Gantt */}
        <div className="flex min-w-0 flex-1 flex-col overflow-auto">
          <HourTicks windowStartMs={windowStartMs} windowDurationMs={windowDurationMs} />
          {visibleDrivers.length === 0 && (
            <div className="flex flex-1 items-center justify-center text-slate-400 text-sm">
              No on-duty drivers for {selectedMarket} on this shift.
            </div>
          )}
          {visibleDrivers.map((driver) => {
            const assignment = currentPlan?.driverAssignments.find((da) => da.driverId === driver.driverId);
            const plannedTasks: AssignmentTask[] = assignment?.tasks ?? [];
            return (
              <div
                key={driver.driverId}
                className="flex border-b border-ink-800 hover:bg-ink-900/40 cursor-pointer"
                onClick={() => setSelectedDriver(driver.driverId)}
              >
                <div className="flex w-40 shrink-0 items-center px-3 text-xs text-slate-300 truncate border-r border-ink-800">
                  {driver.name}
                </div>
                <div className="relative flex-1 h-14">
                  {plannedTasks.map((task) => (
                    <TaskBlock
                      key={task.taskId}
                      task={task}
                      windowStartMs={windowStartMs}
                      windowDurationMs={windowDurationMs}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right sidebar */}
        <div className="flex w-72 shrink-0 flex-col border-l border-ink-700 overflow-y-auto">
          {/* Optimization status */}
          <div className="border-b border-ink-700 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Optimizer</p>
            {profileCfg && (
              <p className="text-sm text-white mb-1">{profileCfg.label}</p>
            )}
            {profileCfg && (
              <p className="text-xs text-slate-400 mb-2">{profileCfg.description}</p>
            )}
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                optimizerStatus === 'completed' ? 'bg-ok/20 text-ok' :
                optimizerStatus === 'running'   ? 'bg-accent/20 text-accent' :
                optimizerStatus === 'failed'    ? 'bg-danger/20 text-danger' :
                'bg-ink-700 text-slate-400'
              }`}>{optimizerStatus}</span>
            </div>
          </div>

          {/* KPIs */}
          {currentPlan && (
            <div className="border-b border-ink-700 p-3 grid grid-cols-2 gap-2">
              <KpiChip label="Loaded Mi%" value={`${(currentPlan.kpis.loadedMilesPct * 100).toFixed(0)}%`} />
              <KpiChip label="Avg Util" value={`${(currentPlan.kpis.avgUtilization * 100).toFixed(0)}%`} />
              <KpiChip label="Revenue" value={`$${currentPlan.kpis.totalRevenue.toLocaleString()}`} />
              <KpiChip label="Runout Risk" value={String(currentPlan.kpis.runoutRiskOrders)} warn={currentPlan.kpis.runoutRiskOrders > 0} />
              <KpiChip label="Assigned" value={`${currentPlan.kpis.assignedOrders}/${currentPlan.kpis.totalOrders}`} />
              <KpiChip label="Overflow" value={String(currentPlan.kpis.overflowOrders)} />
            </div>
          )}

          {/* Unassigned orders */}
          <div className="flex-1 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Unassigned ({unassigned.length})
            </p>
            <div className="flex flex-col gap-1">
              {unassigned.map((u) => {
                const order = orders.find((o) => o.orderId === u.orderId);
                return (
                  <button
                    key={u.orderId}
                    onClick={() => setSelectedOrder(u.orderId)}
                    className="flex items-start gap-2 rounded bg-ink-800 px-2 py-1.5 text-left hover:bg-ink-700 w-full"
                  >
                    <AlertTriangle className={`h-3 w-3 mt-0.5 shrink-0 ${order && order.priority.runoutHours < 4 ? 'text-danger' : 'text-warn'}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-white">{u.orderId}</p>
                      <p className="text-[10px] text-slate-400 truncate">{u.reason}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiChip({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded bg-ink-800 px-2 py-1.5">
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className={`text-sm font-semibold ${warn ? 'text-danger' : 'text-white'}`}>{value}</p>
    </div>
  );
}
