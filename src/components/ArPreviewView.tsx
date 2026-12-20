import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Crosshair,
  Layers,
  MessageSquarePlus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {
  DEMO_PROJECT,
  STATUS_META,
  type CameraPresetId,
  type ComponentId,
  type CoordinationIssue,
  type Discipline,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import {
  formatCoordTuple,
  getReadableElevation,
  getWorkerArGuidance,
  type DisciplineFilters,
} from '../utils/siteLogic';
import type { ProjectedArScenePoints } from '../three/kitchenScene';
import { KitchenViewport } from './KitchenViewport';

type ArMode = 'guidance' | 'verification';

interface ArPreviewViewProps {
  components: ProjectComponent[];
  selectedId: ComponentId;
  disciplines: DisciplineFilters;
  role: UserRole;
  onToggleDiscipline: (d: Discipline) => void;
  onSelectComponent: (id: ComponentId) => void;
  onCreateClarification: (input: {
    component: ProjectComponent;
    topic: string;
    message: string;
    senderName?: string;
  }) => CoordinationIssue;
  onLogFieldCheck: (component: ProjectComponent, note: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onNavigate: (route: RouteId, focusComponentId?: ComponentId) => void;
}

const DEFAULT_TOPICS: Record<ComponentId, string[]> = {
  'E-03': [
    'Confirm relocate vs. keep current box',
    'Check backsplash & appliance clearance',
    'Verify horizontal offset from west wall',
  ],
  'P-02': [
    'Confirm manifold clearance under sink',
    'Verify valve height above finished floor',
    'Record visual rough-in acceptance',
  ],
  'H-01': [
    'Request East wall height reference',
    'Clarify sleeve diameter & flange offset',
    'Confirm inspection window before framing',
  ],
};

const DISCIPLINE_COLORS: Record<Discipline, string> = {
  Electrical: '#B91C1C',
  Plumbing: '#15803D',
  HVAC: '#B45309',
};

const PRESET_LABELS: Array<{ id: CameraPresetId; label: string; componentId?: ComponentId }> = [
  { id: 'isometric', label: 'Room' },
  { id: 'northEastWall', label: 'E-03', componentId: 'E-03' },
  { id: 'northWestWall', label: 'P-02', componentId: 'P-02' },
  { id: 'eastWall', label: 'H-01', componentId: 'H-01' },
];

export function ArPreviewView({
  components,
  selectedId,
  disciplines,
  role,
  onToggleDiscipline,
  onSelectComponent,
  onCreateClarification,
  onLogFieldCheck,
  onSwitchRole,
  onNavigate,
}: ArPreviewViewProps) {
  const [arMode, setArMode] = useState<ArMode>('guidance');
  const [preset, setPreset] = useState<CameraPresetId>('isometric');
  const [resetSignal, setResetSignal] = useState(0);
  const [showPlanned, setShowPlanned] = useState(true);
  const [showObserved, setShowObserved] = useState(true);
  const [showPlannedModel, setShowPlannedModel] = useState(true);

  // Ask engineer form state
  const [askOpen, setAskOpen] = useState(false);
  const [topic, setTopic] = useState(DEFAULT_TOPICS[selectedId][0]);
  const [message, setMessage] = useState('');
  const [senderName, setSenderName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdIssue, setCreatedIssue] = useState<CoordinationIssue | null>(null);
  const [fieldCheckNote, setFieldCheckNote] = useState<string | null>(null);

  // Direct DOM refs for frame-locked 3D-to-2D AR overlays (zero React re-renders during drag)
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Partial<Record<ComponentId, HTMLButtonElement | null>>>({});
  const plannedDotRefs = useRef<Partial<Record<ComponentId, HTMLDivElement | null>>>({});
  const observedDotRefs = useRef<Partial<Record<ComponentId, HTMLDivElement | null>>>({});
  const vectorLineRefs = useRef<Partial<Record<ComponentId, SVGLineElement | null>>>({});

  const selected = components.find((c) => c.id === selectedId) ?? components[0];
  const meta = STATUS_META[selected.status];
  const guidanceText = getWorkerArGuidance(selected.id);

  // Keep refs to current toggle state so projection callback always stays fresh without remounting
  const stateRef = useRef({ disciplines, showPlanned, showObserved, arMode, selectedId });
  stateRef.current = { disciplines, showPlanned, showObserved, arMode, selectedId };

  useEffect(() => {
    setTopic(DEFAULT_TOPICS[selected.id][0]);
    setFormError(null);
  }, [selected.id]);

  const applyProjectedPoints = useCallback(
    (pts: ProjectedArScenePoints) => {
      const { disciplines: dVis, showPlanned: pVis, showObserved: oVis } = stateRef.current;

      const aEl = anchorRef.current;
      if (aEl) {
        if (pts.anchor.visible && pVis) {
          aEl.style.display = 'flex';
          aEl.style.left = `${pts.anchor.xPct}%`;
          aEl.style.top = `${pts.anchor.yPct}%`;
        } else {
          aEl.style.display = 'none';
        }
      }

      components.forEach((c) => {
        const compPts = pts.components[c.id];
        const discVisible = dVis[c.discipline];
        const primary =
          c.id === 'H-01'
            ? compPts.planned
            : oVis && compPts.observed
              ? compPts.observed
              : compPts.planned;
        const inCompassZone =
          c.id !== stateRef.current.selectedId &&
          primary.xPct < 36 &&
          primary.yPct > 80;
        const canShowPin =
          discVisible &&
          (c.id === 'H-01' ? pVis : pVis || oVis) &&
          primary.visible &&
          !inCompassZone;

        const pin = pinRefs.current[c.id];
        if (pin) {
          if (canShowPin) {
            const clampedX = Math.min(Math.max(primary.xPct, 11), 89);
            pin.style.display = 'inline-flex';
            pin.style.left = `${clampedX}%`;
            pin.style.top = `${primary.yPct}%`;
          } else {
            pin.style.display = 'none';
          }
        }

        const pDot = plannedDotRefs.current[c.id];
        if (pDot) {
          if (discVisible && pVis && compPts.planned.visible) {
            pDot.style.display = 'block';
            pDot.style.left = `${compPts.planned.xPct}%`;
            pDot.style.top = `${compPts.planned.yPct}%`;
          } else {
            pDot.style.display = 'none';
          }
        }

        const oDot = observedDotRefs.current[c.id];
        if (oDot) {
          // H-01 has observedPosition === null — never render a false observed dot
          if (discVisible && oVis && compPts.observed && compPts.observed.visible) {
            oDot.style.display = 'block';
            oDot.style.left = `${compPts.observed.xPct}%`;
            oDot.style.top = `${compPts.observed.yPct}%`;
          } else {
            oDot.style.display = 'none';
          }
        }

        const vLine = vectorLineRefs.current[c.id];
        if (vLine) {
          if (
            discVisible &&
            pVis &&
            oVis &&
            compPts.observed &&
            compPts.planned.visible &&
            compPts.observed.visible
          ) {
            vLine.style.display = 'block';
            vLine.setAttribute('x1', String(compPts.planned.xPct));
            vLine.setAttribute('y1', String(compPts.planned.yPct));
            vLine.setAttribute('x2', String(compPts.observed.xPct));
            vLine.setAttribute('y2', String(compPts.observed.yPct));
          } else {
            vLine.style.display = 'none';
          }
        }
      });
    },
    [components],
  );

  const handleSelectTarget = (id: ComponentId, focusCamera = false) => {
    onSelectComponent(id);
    setCreatedIssue(null);
    setFieldCheckNote(null);
    if (focusCamera) {
      const target = components.find((c) => c.id === id);
      if (target) setPreset(target.cameraPreset);
    }
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!message.trim()) {
      setFormError('Enter a brief question so the Design Engineer knows what to clarify.');
      return;
    }
    try {
      const issue = onCreateClarification({
        component: selected,
        topic,
        message,
        senderName,
      });
      setCreatedIssue(issue);
      setAskOpen(false);
      setMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit clarification.');
    }
  };

  const handleQuickFieldCheck = () => {
    onLogFieldCheck(
      selected,
      `${arMode === 'guidance' ? 'Guidance' : 'Verification'} preview check on ${selected.id} (${selected.deviationLabel}).`,
    );
    setFieldCheckNote(`Check logged for ${selected.id} in activity timeline.`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold tracking-[0.06em] text-[#6B8FFF]">
            <span>AR PREVIEW · SIMULATED</span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span className="font-normal tracking-normal text-[#6B7587]">
              Hardcoded 3D room & predefined anchors · No camera access
            </span>
          </div>
          <h1 className="mt-0.5 text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Field AR
          </h1>
        </div>

        {/* Guidance / Verification mode switch */}
        <div
          role="group"
          aria-label="Field AR mode"
          className="inline-flex items-center p-0.5 bg-[#0D1018]/90 border border-white/[0.09] rounded-md"
        >
          {(['guidance', 'verification'] as ArMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setArMode(mode)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                arMode === mode
                  ? 'bg-[#2E5CFF] text-white'
                  : 'text-[#A1AAB8] hover:text-[#F5F7FA]'
              }`}
            >
              {mode === 'guidance' ? 'Guidance' : 'Verification'}
            </button>
          ))}
        </div>
      </div>

      {/* Main split: Handheld AR viewfinder + Worker guidance panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-3">
          {/* Device-framed simulated AR viewport (live interactive 3D scene, no static phone image) */}
          <div className="rounded-2xl bg-[#090B11] border border-white/[0.1] p-2.5 shadow-[0_6px_20px_rgba(16,23,34,0.14)]">
            {/* Compact viewfinder camera chrome header */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pb-2 text-[11px] text-[#CBD5E1]">
              <div className="inline-flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-[#0E7490]/25 border border-[#22D3EE]/50 text-[#67E8F9] font-mono text-[10px] font-semibold tracking-[0.06em] whitespace-nowrap">
                  AR PREVIEW · SIMULATED
                </span>
                <span className="hidden sm:inline font-mono text-[10px] text-[#94A3B8] truncate">
                  {DEMO_PROJECT.unit} · {DEMO_PROJECT.sheetPackage}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {PRESET_LABELS.map((p) => {
                  const active = preset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPreset(p.id);
                        if (p.componentId) handleSelectTarget(p.componentId, false);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#06070B]'
                          : 'text-[#98A6B8] hover:text-white hover:bg-[#1E47E6]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-label="Reset AR view"
                  onClick={() => {
                    setPreset('isometric');
                    setResetSignal((n) => n + 1);
                  }}
                  className="p-1 text-[#98A6B8] hover:text-white hover:bg-[#1E47E6] rounded cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Interactive AR Viewport Canvas */}
            <div className="relative h-[430px] sm:h-[490px] w-full rounded-xl overflow-hidden bg-[#0B0E17] border border-white/[0.1]">
              <KitchenViewport
                arCameraMode
                showMarkers={false}
                preset={preset}
                showPlannedGhost={showPlanned}
                showObservedGeometry={showObserved}
                showPlannedModelOverlay={showPlannedModel}
                showWalls
                showMeasurements={
                  arMode === 'verification' && disciplines.Electrical && showObserved && showPlanned
                }
                visibleDisciplines={disciplines}
                selectedId={selectedId}
                onSelectComponent={(id) => {
                  if (id) handleSelectTarget(id, false);
                }}
                onProjectPoints={applyProjectedPoints}
                resetSignal={resetSignal}
              />

              {/* Subtle corner viewfinder framing brackets (visual design element only) */}
              <div className="pointer-events-none absolute inset-3" aria-hidden="true">
                <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#2E5CFF]/55" />
                <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#2E5CFF]/55" />
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#2E5CFF]/55" />
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#2E5CFF]/55" />
              </div>

              {/* Subtle center alignment reticle (decorative visual cue, not real tracking) */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#6B8FFF]/50"
                aria-hidden="true"
              >
                <Crosshair className="w-8 h-8 stroke-[1.25]" />
              </div>

              {/* Projected deviation connector vectors (SVG overlay) */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {components.map((c) => (
                  <line
                    key={`vec-${c.id}`}
                    ref={(el) => {
                      vectorLineRefs.current[c.id] = el;
                    }}
                    style={{ display: 'none' }}
                    stroke={STATUS_META[c.status].hex}
                    strokeWidth="0.45"
                    strokeDasharray={c.status === 'deviation' ? 'none' : '1.2 0.8'}
                  />
                ))}
              </svg>

              {/* Projected planned & observed anchor dots */}
              {components.map((c) => (
                <div key={`dots-${c.id}`} className="pointer-events-none">
                  <div
                    ref={(el) => {
                      plannedDotRefs.current[c.id] = el;
                    }}
                    style={{ display: 'none' }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#0891B2] bg-[#ECFEFF]/80"
                    aria-hidden="true"
                  />
                  {c.observedPosition && (
                    <div
                      ref={(el) => {
                        observedDotRefs.current[c.id] = el;
                      }}
                      style={{ display: 'none', backgroundColor: STATUS_META[c.status].hex }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}

              {/* Reference anchor indicator locked to SW floor corner (0, 0, 0) */}
              <div
                ref={anchorRef}
                style={{ display: 'none' }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 items-center gap-1.5"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#0E7490] ring-2 ring-white/90" />
                <span className="px-1.5 py-0.5 rounded bg-[#06070B]/85 text-[9px] font-mono text-[#E2E8F0] whitespace-nowrap">
                  ANCHOR · SW (0,0,0)
                </span>
              </div>

              {/* Frame-locked interactive component pins */}
              {components.map((c) => {
                const isSel = c.id === selected.id;
                const cMeta = STATUS_META[c.status];
                const subline =
                  arMode === 'guidance'
                    ? `H: ${c.plannedPosition.y.toFixed(2)} m`
                    : c.deviationLabel;
                return (
                  <button
                    key={c.id}
                    ref={(el) => {
                      pinRefs.current[c.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectTarget(c.id, false)}
                    style={{
                      display: 'none',
                      borderColor: isSel ? cMeta.hex : '#94A3B8',
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-[145%] items-center gap-1.5 px-2.5 py-1 rounded-md border text-left shadow-sm cursor-pointer whitespace-nowrap transition-colors ${
                      isSel
                        ? 'bg-[#2E5CFF] text-white z-20'
                        : 'bg-[#0D1018]/92 text-[#F5F7FA] hover:bg-white/[0.08] z-10'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: c.id === 'H-01' ? '#0E7490' : cMeta.hex }}
                    />
                    <span className="font-mono text-[11px] font-semibold">{c.id}</span>
                    <span
                      className={`hidden sm:inline text-[10px] font-mono ${
                        isSel ? 'text-[#CBD5E1]' : 'text-[#8E98AB]'
                      }`}
                    >
                      {subline}
                    </span>
                  </button>
                );
              })}

              {/* Top-left subtle orientation / anchor note */}
              <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-[#06070B]/80 text-[#F2F4F7]">
                  {arMode === 'guidance' ? 'GUIDANCE VIEW' : 'VERIFICATION VIEW'}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0D1018]/90 text-[#CBD5E1] border border-white/[0.14]">
                  Drag to orbit · Tap marker
                </span>
              </div>

              {/* Bottom-left orientation cue (visual design element) */}
              <div
                className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#06070B]/85 text-[#F2F4F7] text-[10px] font-mono"
                aria-hidden="true"
              >
                <Compass className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>+Z North</span>
                <span className="text-[#8E98AB]">·</span>
                <span>+X East</span>
                <span className="text-[#8E98AB]">·</span>
                <span>+Y Up</span>
              </div>

              {/* Bottom-right compact legend */}
              <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-md bg-[#0D1018]/90 border border-white/[0.14] text-[10px] text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full border border-[#0891B2] bg-[#ECFEFF]" />
                  Planned
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
                  Observed
                </span>
                <span className="font-mono text-[#6B7587]">H-01: no obs.</span>
              </div>
            </div>
          </div>

          {/* Discipline chips + overlay toggles */}
          <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7587] mr-1">
                <Layers className="w-3.5 h-3.5" />
                Layers:
              </span>
              {(['Electrical', 'Plumbing', 'HVAC'] as Discipline[]).map((d) => {
                const active = disciplines[d];
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleDiscipline(d)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                        : 'bg-white/[0.03] text-[#6B7587] border-white/[0.08] hover:text-[#F5F7FA]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: active ? '#22D3EE' : DISCIPLINE_COLORS[d],
                        opacity: active ? 1 : 0.45,
                      }}
                    />
                    {d}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#A1AAB8]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showPlanned}
                  onChange={(e) => setShowPlanned(e.target.checked)}
                  className="accent-[#2E5CFF]"
                />
                Planned overlays
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showObserved}
                  onChange={(e) => setShowObserved(e.target.checked)}
                  className="accent-[#B45309]"
                />
                Observed overlays
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showPlannedModel}
                  onChange={(e) => setShowPlannedModel(e.target.checked)}
                  className="accent-[#2E5CFF]"
                />
                Planned model overlay
              </label>
            </div>
          </div>
        </div>

        {/* Right column: Worker guidance panel */}
        <aside className="xl:col-span-4 space-y-3.5">
          {/* Quick target switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg">
            {components.map((c) => {
              const active = c.id === selected.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectTarget(c.id, true)}
                  className={`py-2 px-2 rounded text-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E5CFF] text-white'
                      : 'text-[#A1AAB8] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{c.id}</div>
                  <div className={`text-[10px] ${active ? 'text-[#CBD5E1]' : 'text-[#6B7587]'}`}>
                    {c.discipline}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active component guidance card */}
          <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-5 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-semibold text-[#F5F7FA]">
                    {selected.id}
                  </span>
                  <span className="text-xs font-medium text-[#6B7587]">
                    {selected.discipline}
                  </span>
                </div>
                <span className={`text-xs font-medium ${meta.textClass}`}>
                  {meta.label}
                </span>
              </div>
              <h2 className="mt-1 text-sm font-semibold text-[#F5F7FA]">{selected.name}</h2>
              <p className="text-xs text-[#6B7587] mt-0.5">
                {selected.sheetRef} · {selected.type}
              </p>
            </div>

            {/* Coordinates & observation readout */}
            <div className="border-t border-white/[0.08] pt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-[#6B7587]">Planned point</span>
                <span className="font-mono text-[#6B8FFF] font-medium tabular-nums">
                  {formatCoordTuple(selected.plannedPosition)}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#A1AAB8] bg-white/[0.03] border border-white/[0.08] rounded px-2.5 py-1.5">
                {getReadableElevation(selected.plannedPosition)}
              </div>
              {arMode === 'verification' && (
                <>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#6B7587]">Observed (demo)</span>
                    <span className="font-mono text-[#F5F7FA] tabular-nums">
                      {formatCoordTuple(selected.observedPosition)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#6B7587]">Demo variance</span>
                    <span className="font-mono font-medium text-[#F5F7FA]">
                      {selected.deviationLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#6B7587]">Demo threshold</span>
                    <span className="font-mono text-[#A1AAB8]">
                      {selected.demoToleranceMm !== null
                        ? `${selected.demoToleranceMm} mm`
                        : 'Pending inspection'}
                    </span>
                  </div>
                </>
              )}
              {arMode === 'guidance' && (
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7587]">Observation status</span>
                  <span className={`font-medium ${meta.textClass}`}>
                    {meta.label} ({selected.deviationLabel})
                  </span>
                </div>
              )}
            </div>

            {/* Required plain-language worker guidance */}
            <div className="border-t border-white/[0.08] pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7587] mb-1.5">
                Worker guidance
              </div>
              <p className="text-xs leading-relaxed text-[#F5F7FA]">{guidanceText}</p>
            </div>

            {/* Ask engineer CTA & inline clarification form */}
            {!askOpen && !createdIssue && (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAskOpen(true);
                    setFieldCheckNote(null);
                    setFormError(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Ask engineer
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleQuickFieldCheck}
                    className="py-2 text-[11px] font-medium text-[#A1AAB8] border border-white/[0.08] rounded-md hover:bg-white/[0.06] cursor-pointer"
                  >
                    Log quick check
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('verification', selected.id)}
                    className="inline-flex items-center justify-center gap-1 py-2 text-[11px] font-medium text-[#A1AAB8] border border-white/[0.08] rounded-md hover:bg-white/[0.06] cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Verification
                  </button>
                </div>
                {fieldCheckNote && (
                  <p className="inline-flex items-start gap-1.5 text-[11px] text-[#4ADE80]" role="status">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{fieldCheckNote}</span>
                  </p>
                )}
              </div>
            )}

            {askOpen && (
              <form
                onSubmit={handleAskSubmit}
                className="border-t border-white/[0.08] pt-3.5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F5F7FA]">
                    Ask engineer · <span className="font-mono text-[#6B8FFF]">{selected.id}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Cancel clarification form"
                    onClick={() => setAskOpen(false)}
                    className="p-1 text-[#6B7587] hover:text-[#F5F7FA] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label htmlFor="ar-topic" className="block text-[11px] font-medium text-[#A1AAB8] mb-1">
                    Topic
                  </label>
                  <select
                    id="ar-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs text-[#F5F7FA] bg-[#0D1018] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                  >
                    {DEFAULT_TOPICS[selected.id].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="General field clarification">General field clarification</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ar-message" className="block text-[11px] font-medium text-[#A1AAB8] mb-1">
                    Question for Design Engineer
                  </label>
                  <textarea
                    id="ar-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Describe what you see at ${selected.id} and what confirmation is needed...`}
                    className="w-full px-2.5 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                  />
                </div>

                <div>
                  <label htmlFor="ar-sender" className="block text-[11px] font-medium text-[#A1AAB8] mb-1">
                    Submitted by (optional)
                  </label>
                  <input
                    id="ar-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Site Supervisor (Unit 204)"
                    className="w-full px-2.5 py-1.5 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                  />
                </div>

                {formError && (
                  <p className="text-[11px] text-[#F87171]" role="alert">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send clarification
                </button>
              </form>
            )}

            {createdIssue && (
              <div
                role="status"
                className="border border-[#4ADE80]/30 bg-[#4ADE80]/10 rounded-md p-3.5 space-y-2.5 text-xs"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#86EFAC]">
                      Clarification sent ({createdIssue.id})
                    </div>
                    <p className="mt-0.5 text-[#BBF7D0] leading-relaxed">
                      Recorded locally for <span className="font-mono font-semibold">{createdIssue.componentId}</span> and visible in the Design Engineer Issues register.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchRole('Design Engineer');
                      onNavigate('issues', createdIssue.componentId);
                    }}
                    className="px-3 py-1.5 text-[11px] font-medium text-white bg-[#101722] rounded hover:bg-[#1E47E6] cursor-pointer"
                  >
                    View as Design Engineer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedIssue(null);
                      setAskOpen(true);
                    }}
                    className="px-3 py-1.5 text-[11px] font-medium text-[#86EFAC] border border-[#4ADE80]/30 bg-[#0D1018] rounded hover:bg-[#4ADE80]/10 cursor-pointer"
                  >
                    Ask another
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-[#6B7587]">
            Simulated preview only — no live camera, ARKit, ARCore, or real-world tracking ({role} perspective). Measurements and thresholds are illustrative demo data.
          </p>
        </aside>
      </div>
    </div>
  );
}
