import { useEffect, useState } from 'react';
import { Box, CheckCircle2, Play, RotateCcw, ScanLine, StepForward } from 'lucide-react';
import {
  SIMULATION_STEPS,
  STATUS_META,
  type ComponentId,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import {
  filterComponents,
  formatCoordTuple,
  getRoleNextAction,
  type ComponentFilter,
  type SummaryCounts,
} from '../utils/siteLogic';

interface VerificationViewProps {
  components: ProjectComponent[];
  counts: SummaryCounts;
  selectedId: ComponentId;
  role: UserRole;
  onSelectComponent: (id: ComponentId) => void;
  onAddIssue: (input: {
    component: ProjectComponent;
    title: string;
    owner: string;
    nextAction: string;
  }) => void;
  onNavigate: (route: RouteId, focusComponentId?: ComponentId) => void;
}

export function VerificationView({
  components,
  counts,
  selectedId,
  role,
  onSelectComponent,
  onAddIssue,
  onNavigate,
}: VerificationViewProps) {
  const [filter, setFilter] = useState<ComponentFilter>('all');
  const [simStep, setSimStep] = useState(SIMULATION_STEPS.length - 1);
  const [running, setRunning] = useState(false);

  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('Electrical & Millwork Coord.');
  const [nextAction, setNextAction] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    if (simStep >= SIMULATION_STEPS.length - 1) {
      setRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSimStep((s) => Math.min(s + 1, SIMULATION_STEPS.length - 1));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [running, simStep]);

  const filtered = filterComponents(components, filter);
  const selected = components.find((c) => c.id === selectedId) ?? components[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(null);
    if (!title.trim()) {
      setError('Enter an issue title.');
      return;
    }
    if (!nextAction.trim()) {
      setError('Enter a next action.');
      return;
    }
    onAddIssue({ component: selected, title, owner, nextAction });
    setTitle('');
    setNextAction('');
    setSaved(`Issue created for ${selected.id}. Reflected in Issues and Reports.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Site Verification
          </h1>
          <p className="mt-1 text-sm text-[#A1AAB8]">
            {role} perspective · Comparing design intent vs. illustrative observed coordinates (50 mm demo tolerance).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('model3d', selected.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1AAB8] bg-[#0D1018]/90 border border-white/[0.09] rounded-md hover:bg-white/[0.06] cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" />
            3D view
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ar', selected.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1AAB8] bg-[#0D1018]/90 border border-white/[0.09] rounded-md hover:bg-white/[0.06] cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            Field AR
          </button>
        </div>
      </div>

      {/* Simulation strip */}
      <section className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F7FA]">
              Simulated comparison sequence
            </h2>
            <p className="text-xs text-[#6B7587] mt-0.5">
              Hardcoded illustrative sequence — no live photogrammetry, COLMAP, or ToF reconstruction.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSimStep(0);
                setRunning(true);
              }}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] disabled:opacity-60 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Running…' : 'Replay'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSimStep((s) => Math.min(s + 1, SIMULATION_STEPS.length - 1));
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#A1AAB8] border border-white/[0.08] rounded-md hover:bg-white/[0.06] cursor-pointer"
            >
              <StepForward className="w-3.5 h-3.5" />
              Next
            </button>
            <button
              type="button"
              aria-label="Reset sequence"
              onClick={() => {
                setRunning(false);
                setSimStep(0);
              }}
              className="p-1.5 text-[#A1AAB8] border border-white/[0.08] rounded-md hover:bg-white/[0.06] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SIMULATION_STEPS.map((st, idx) => {
            const done = idx <= simStep;
            const active = idx === simStep;
            return (
              <div
                key={st.id}
                className={`p-3.5 rounded-md border ${
                  active
                    ? 'border-[#2E5CFF] bg-[#2E5CFF]/12'
                    : done
                      ? 'border-white/[0.08] bg-[#0D1018]'
                      : 'border-white/[0.06] bg-white/[0.03] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#6B7587]">
                  <span>0{idx + 1}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#6B8FFF]" />}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-[#F5F7FA]">{st.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#A1AAB8]">
                  {done ? st.resultNote : st.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#F5F7FA]">Design vs. site comparison</h2>
            <div className="flex flex-wrap gap-1 p-1 bg-white/[0.05] rounded-md">
              {(
                [
                  { id: 'all', label: `All (${counts.totalComponents})` },
                  { id: 'deviation', label: `Deviation (${counts.deviations})` },
                  { id: 'within_demo_tolerance', label: `Tolerance (${counts.withinDemoTolerance})` },
                  { id: 'requires_inspection', label: `Inspection (${counts.requiresInspection})` },
                ] as Array<{ id: ComponentFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                    filter === tab.id ? 'bg-[#0D1018] text-[#F5F7FA] shadow-xs' : 'text-[#A1AAB8]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-xs font-medium text-[#6B7587]">
                  <th className="py-2.5 pl-5 pr-3">ID</th>
                  <th className="py-2.5 px-3">Component</th>
                  <th className="py-2.5 px-3">Planned / Observed</th>
                  <th className="py-2.5 pl-3 pr-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((item) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      className={item.id === selected.id ? 'bg-[#2E5CFF]/12' : 'hover:bg-white/[0.06]'}
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectComponent(item.id)}
                          className="font-mono font-semibold text-[#6B8FFF] hover:underline cursor-pointer"
                        >
                          {item.id}
                        </button>
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectComponent(item.id)}
                          className="text-left cursor-pointer"
                        >
                          <div className="font-medium text-[#F5F7FA]">{item.name}</div>
                          <div className="text-xs text-[#6B7587]">{item.discipline} · {item.type}</div>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 font-mono tabular-nums text-[11px] text-[#A1AAB8] whitespace-nowrap">
                        <div className="text-[#6B8FFF]">P {formatCoordTuple(item.plannedPosition)}</div>
                        <div>O {formatCoordTuple(item.observedPosition)}</div>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 whitespace-nowrap">
                        <span className={`text-xs font-medium ${meta.textClass}`}>{meta.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Component Inspector + Issue creation */}
        <aside className="lg:col-span-5 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-semibold text-[#F5F7FA]">{selected.id}</span>
              <span className={`text-xs font-medium ${STATUS_META[selected.status].textClass}`}>
                {STATUS_META[selected.status].label}
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold text-[#F5F7FA]">{selected.name}</h2>
            <p className="text-xs text-[#6B7587] mt-0.5">{selected.wallLabel} · {selected.sheetRef}</p>
          </div>

          <div className="text-xs space-y-2.5 text-[#A1AAB8] leading-relaxed border-t border-white/[0.08] pt-4">
            <p>
              <span className="font-semibold text-[#F5F7FA]">Explanation: </span>
              {selected.explanation}
            </p>
            <p>
              <span className="font-semibold text-[#F5F7FA]">{role} next action: </span>
              {getRoleNextAction(selected, role)}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="border-t border-white/[0.08] pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F7FA]">
              Log coordination issue ({selected.id})
            </h3>
            <div>
              <label htmlFor="ver-title" className="block text-xs font-medium text-[#A1AAB8] mb-1">
                Issue title
              </label>
              <input
                id="ver-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Action needed for ${selected.id}`}
                className="w-full px-3 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
              />
            </div>
            <div>
              <label htmlFor="ver-owner" className="block text-xs font-medium text-[#A1AAB8] mb-1">
                Assigned owner
              </label>
              <select
                id="ver-owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-3 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
              >
                <option>Electrical & Millwork Coord.</option>
                <option>Plumbing Contractor</option>
                <option>HVAC Site Supervisor</option>
                <option>Design Engineer</option>
              </select>
            </div>
            <div>
              <label htmlFor="ver-next" className="block text-xs font-medium text-[#A1AAB8] mb-1">
                Next action
              </label>
              <textarea
                id="ver-next"
                rows={2}
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Describe required verification or revision step..."
                className="w-full px-3 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
              />
            </div>
            {error && <p className="text-xs text-[#F87171]" role="alert">{error}</p>}
            {saved && <p className="text-xs text-[#4ADE80]" role="status">{saved}</p>}
            <button
              type="submit"
              className="w-full py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer"
            >
              Add to Issues & Reports
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
