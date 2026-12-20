import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Compass,
  Eye,
  Focus,
  Layers,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import {
  DEMO_PROJECT,
  STATUS_META,
  type CameraPresetId,
  type ComponentId,
  type Discipline,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import {
  CAPTURE_ASSETS,
  DEFAULT_CAPTURE_TRANSFORM,
  DEFAULT_LANDMARK_PAIRS,
  buildSpatialEntities,
  computeLandmarkAlignment,
  type CaptureTransform,
  type LandmarkPair,
  type UpAxisMode,
  type WorkspaceViewMode,
} from '../data/spatialModel';
import { formatCoordTuple, type DisciplineFilters } from '../utils/siteLogic';
import {
  DEFAULT_GEOMETRY_INSPECT,
  DEFAULT_MEP_LAYERS,
  DEFAULT_WALL_VISIBILITY,
  MEP_LEGEND_ITEMS,
  type CaptureAssetStatus,
  type CeilingDisplayMode,
  type ExtendedCameraPresetId,
  type GeometryInspectOptions,
  type KitchenSceneStats,
  type MepLayerVisibility,
  type ProjectedArScenePoints,
  type RenderQuality,
  type WallDisplayMode,
  type WallOverrideMode,
  type WallOverrides,
  type WallVisibility,
} from '../three/sceneTypes';
import { KitchenViewport } from './KitchenViewport';

interface Model3DViewProps {
  components: ProjectComponent[];
  selectedId: ComponentId;
  disciplines: DisciplineFilters;
  role: UserRole;
  presetOverride?: CameraPresetId;
  presetRequestId?: number;
  initialViewMode?: WorkspaceViewMode;
  viewModeRequestId?: number;
  captureTransform?: CaptureTransform;
  onUpdateCaptureTransform?: (t: CaptureTransform) => void;
  onToggleDiscipline: (d: Discipline) => void;
  onSelectComponent: (id: ComponentId) => void;
  onNavigate: (route: RouteId, focusComponentId?: ComponentId) => void;
}

type InspectorTab = 'inspector' | 'layers' | 'align' | 'legend';

const VIEW_PRESETS: Array<{ id: ExtendedCameraPresetId; label: string }> = [
  { id: 'perspective', label: 'Perspective' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
  { id: 'isometric', label: 'Isometric' },
];

const COMPONENT_PRESETS: Array<{ id: ExtendedCameraPresetId; componentId: ComponentId; label: string }> = [
  { id: 'northEastWall', componentId: 'E-03', label: 'E-03' },
  { id: 'northWestWall', componentId: 'P-02', label: 'P-02' },
  { id: 'eastWall', componentId: 'H-01', label: 'H-01' },
];

export function Model3DView({
  components,
  selectedId,
  disciplines,
  role,
  presetOverride,
  presetRequestId = 0,
  initialViewMode,
  viewModeRequestId = 0,
  captureTransform: propCaptureTransform,
  onUpdateCaptureTransform,
  onToggleDiscipline,
  onSelectComponent,
  onNavigate,
}: Model3DViewProps) {
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>(initialViewMode ?? 'reality');
  const [useGlbModel, setUseGlbModel] = useState(true);
  const pinRefs = useRef<Record<ComponentId, HTMLButtonElement | null>>({
    'E-03': null,
    'P-02': null,
    'H-01': null,
  });
  const [localTransform, setLocalTransform] = useState<CaptureTransform>(DEFAULT_CAPTURE_TRANSFORM);
  const captureTransform = propCaptureTransform ?? localTransform;
  const setCaptureTransform = (next: CaptureTransform) => {
    setLocalTransform(next);
    onUpdateCaptureTransform?.(next);
  };
  const [geometryInspect, setGeometryInspect] = useState<GeometryInspectOptions>({
    ...DEFAULT_GEOMETRY_INSPECT,
  });
  const [assetStatus, setAssetStatus] = useState<CaptureAssetStatus | null>(null);
  const [landmarks, setLandmarks] = useState<LandmarkPair[]>(() =>
    DEFAULT_LANDMARK_PAIRS.map((l) => ({
      ...l,
      canonicalCorner: { ...l.canonicalCorner },
      capturePoint: { ...l.capturePoint },
    })),
  );
  const [alignError, setAlignError] = useState<string | null>(null);
  const [alignNote, setAlignNote] = useState<string | null>(null);
  const [renderQuality, setRenderQuality] = useState<RenderQuality>('balanced');
  const [sceneStats, setSceneStats] = useState<KitchenSceneStats | null>(null);
  const [preset, setPreset] = useState<ExtendedCameraPresetId>(
    presetOverride ?? 'perspective',
  );
  const [wallMode, setWallMode] = useState<WallDisplayMode>('cutaway');
  const [wallVisibility, setWallVisibility] = useState<WallVisibility>({
    ...DEFAULT_WALL_VISIBILITY,
  });
  const [wallOverrides, setWallOverrides] = useState<Partial<WallOverrides>>({});
  const [ceilingMode, setCeilingMode] = useState<CeilingDisplayMode>('hidden');
  const [layers, setLayers] = useState<MepLayerVisibility>({ ...DEFAULT_MEP_LAYERS });
  const [explodedPct, setExplodedPct] = useState(0);
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [activeTab, setActiveTab] = useState<InspectorTab>('inspector');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [fitSignal, setFitSignal] = useState(0);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const spatialEntities = useMemo(() => buildSpatialEntities(components), [components]);

  useEffect(() => {
    if (viewModeRequestId > 0 && initialViewMode) {
      handleModeSwitch(initialViewMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewModeRequestId, initialViewMode]);

  useEffect(() => {
    if (presetRequestId > 0 && presetOverride) {
      setPreset(presetOverride);
    }
  }, [presetRequestId, presetOverride]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);

  return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const nativeFsEnteredRef = useRef(false);
  const handleToggleFullscreen = () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (next && shellRef.current?.requestFullscreen && !document.fullscreenElement) {
        void shellRef.current
          .requestFullscreen()
          .then(() => {
            nativeFsEnteredRef.current = true;
          })
          .catch(() => {
            nativeFsEnteredRef.current = false;
          });
      } else if (!next && document.fullscreenElement) {
        nativeFsEnteredRef.current = false;
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      nativeFsEnteredRef.current = false;
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && nativeFsEnteredRef.current) {
        nativeFsEnteredRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);

  return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const selected = components.find((c) => c.id === selectedId) ?? components[0];
  const selectedEntity =
    spatialEntities.find((se) => se.componentId === selected.id) ?? spatialEntities[0];

  const handleModeSwitch = (nextMode: WorkspaceViewMode) => {
    setViewMode(nextMode);
    setWallOverrides({});
    if (nextMode === 'engineering') {
      setWallMode('translucent');
      setWallVisibility({ north: true, east: true, south: false, west: true });
      setCeilingMode('hidden');
      setLayers((prev) => ({
        ...prev,
        hvac: true,
        electrical: true,
        waterSupply: true,
        drainage: true,
        exhaust: true,
        plannedMarkers: true,
        observedMarkers: true,
        issueMarkers: true,
      }));
    } else if (nextMode === 'geometry') {
      setWallMode('cutaway');
      setWallVisibility({ ...DEFAULT_WALL_VISIBILITY });
      setExplodedPct(0);
    } else {
      setWallMode('cutaway');
      setWallVisibility({ ...DEFAULT_WALL_VISIBILITY });
      setExplodedPct(0);
    }
  };

  const updateTransformField = (
    patch: Partial<CaptureTransform>,
    markManual = true,
  ) => {
    setAlignError(null);
    setAlignNote(null);
    setCaptureTransform({
      ...captureTransform,
      ...patch,
      calibrationStatus: markManual ? 'manual_aligned' : captureTransform.calibrationStatus,
      lastUpdatedLabel: markManual ? 'Manually adjusted (local session)' : captureTransform.lastUpdatedLabel,
    });
  };

  const handleRunLandmarkAlign = () => {
    setAlignError(null);
    setAlignNote(null);
    const result = computeLandmarkAlignment(landmarks, captureTransform.upAxis);
    if (!result.ok) {
      setAlignError(result.error);
      return;
    }
    setCaptureTransform(result.transform);
    setAlignNote(
      `Aligned: scale ${result.transform.scale}×, yaw ${result.transform.rotationDeg.y}°, offset (${result.transform.translation.x}, ${result.transform.translation.y}, ${result.transform.translation.z}) m.`,
    );
  };

  const handleResetTransform = () => {
    setAlignError(null);
    setAlignNote('Transform reset to uncalibrated defaults.');
    setCaptureTransform(DEFAULT_CAPTURE_TRANSFORM);
  };

  const handleWallModeChange = (wm: WallDisplayMode) => {
    setWallMode(wm);
    setWallOverrides({});
    if (wm === 'all') {
      setWallVisibility({ north: true, east: true, south: true, west: true });
    } else if (wm === 'translucent') {
      setWallVisibility((prev) =>
        !prev.north && !prev.east && !prev.south && !prev.west
          ? { north: true, east: true, south: false, west: true }
          : prev,
      );
    } else if (wm === 'cutaway') {
      setWallVisibility({ north: true, east: true, south: false, west: false });
    }
  };

  const getWallEffectiveState = (w: keyof WallVisibility): WallOverrideMode => {
    if (wallOverrides[w]) return wallOverrides[w]!;
    if (wallMode === 'hidden') return 'hidden';
    if (wallMode === 'cutaway') return w === 'north' || w === 'east' ? 'solid' : 'hidden';
    if (!wallVisibility[w]) return 'hidden';
    return wallMode === 'translucent' ? 'translucent' : 'solid';
  };

  const cycleWallState = (wall: keyof WallVisibility) => {
    const current = getWallEffectiveState(wall);
    const next: WallOverrideMode =
      current === 'solid' ? 'translucent' : current === 'translucent' ? 'hidden' : 'solid';
    setWallOverrides((prev) => ({ ...prev, [wall]: next }));
    setWallVisibility((prev) => ({ ...prev, [wall]: next !== 'hidden' }));
  };

  const toggleLayer = (key: keyof MepLayerVisibility) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      const next = { ...prev, [key]: nextVal };

      // Keep shared app discipline filters aligned
      if (key === 'electrical' && disciplines.Electrical !== nextVal) {
        onToggleDiscipline('Electrical');
      }
      if ((key === 'hvac' || key === 'exhaust')) {
        const anyHvac = next.hvac || next.exhaust;
        if (disciplines.HVAC !== anyHvac) onToggleDiscipline('HVAC');
      }
      if (key === 'waterSupply' || key === 'drainage') {
        const anyPlumb = next.waterSupply || next.drainage;
        if (disciplines.Plumbing !== anyPlumb) onToggleDiscipline('Plumbing');
      }

      return next;
    });
  };

  const effectiveLayers: MepLayerVisibility = useMemo(
    () => ({
      ...layers,
      electrical: layers.electrical && disciplines.Electrical,
      hvac: layers.hvac && disciplines.HVAC,
      exhaust: layers.exhaust && disciplines.HVAC,
      waterSupply: layers.waterSupply && disciplines.Plumbing,
      drainage: layers.drainage && disciplines.Plumbing,
    }),
    [layers, disciplines],
  );

  const handlePreset = (p: ExtendedCameraPresetId, id?: ComponentId) => {
    setPreset(p);
    if (id) onSelectComponent(id);
  };

  const handleReset = () => {
    setPreset(viewMode === 'engineering' ? 'isometric' : 'perspective');
    setExplodedPct(0);
    setResetSignal((n) => n + 1);
  };

  const shellClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-[#06070B] p-4 flex flex-col gap-3 overflow-hidden'
    : 'space-y-4';

  const bodyGridClass = isFullscreen
    ? 'flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] gap-4'
    : 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] gap-4 items-stretch';

  const viewportHeightClass = isFullscreen
    ? 'h-full min-h-[380px]'
    : 'h-[calc(100vh-165px)] min-h-[420px] max-h-[780px]';

  const applyProjectedPins = useCallback(
    (pts: ProjectedArScenePoints) => {
      const showPins = viewMode !== 'geometry' && layers.issueMarkers;
      (['E-03', 'P-02', 'H-01'] as ComponentId[]).forEach((id) => {
        const el = pinRefs.current[id];
        if (!el) return;
        const comp = components.find((c) => c.id === id);
        const discOn = comp ? disciplines[comp.discipline] : true;
        const pt = pts.components[id]?.observed ?? pts.components[id]?.planned;
        const visible =
          showPins &&
          discOn &&
          Boolean(pt?.visible) &&
          pt.xPct >= 2 &&
          pt.xPct <= 98 &&
          pt.yPct >= 4 &&
          pt.yPct <= 96;
        if (!visible) {
          el.style.display = 'none';
          return;
        }
        el.style.display = 'inline-flex';
        el.style.left = `${pt.xPct}%`;
        el.style.top = `${pt.yPct}%`;
      });
    },
    [components, disciplines, layers.issueMarkers, viewMode],
  );

  return (
    <div ref={shellRef} className={shellClass}>
      {/* Top header + Instant Mode A / Mode B Segmented Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.03em] text-[#F5F7FA] leading-tight">
            3D Site Model
          </h1>
          <p className="mt-0.5 text-xs text-[#A1AAB8]">
            {DEMO_PROJECT.name} · {DEMO_PROJECT.room.widthM.toFixed(2)} m ×{' '}
            {DEMO_PROJECT.room.depthM.toFixed(2)} m × {DEMO_PROJECT.room.heightM.toFixed(2)} m ·
            Origin SW floor corner
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Prominent 3-Mode Segmented Control: 3D INTERIOR (or REALITY if splat supplied) | GEOMETRY | ENGINEERING */}
          <div
            role="group"
            aria-label="Spatial view mode"
            className="inline-flex items-center p-0.5 bg-white/[0.04] border border-white/[0.1] rounded-full"
          >
            {(
              [
                {
                  id: 'reality',
                  label: assetStatus?.hasRealSplat ? 'REALITY' : '3D INTERIOR',
                  activeClass: 'bg-white text-[#06070B]',
                },
                { id: 'geometry', label: 'GEOMETRY', activeClass: 'bg-white text-[#06070B]' },
                { id: 'engineering', label: 'ENGINEERING', activeClass: 'bg-[#2E5CFF] text-white' },
              ] as Array<{ id: WorkspaceViewMode; label: string; activeClass: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleModeSwitch(opt.id)}
                className={`px-3.5 py-1.5 text-[11px] font-mono font-semibold tracking-[0.06em] rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === opt.id
                    ? `${opt.activeClass} shadow-sm`
                    : 'text-[#8E98AB] hover:text-[#F5F7FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Expand 3D viewer'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A1AAB8] bg-white/[0.04] border border-white/[0.1] rounded-full hover:bg-white/[0.08] hover:text-white cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Dominant 3D Viewport (~72%+) + Sleek Right Inspector */}
      <div className={bodyGridClass}>
        <div
          className={`relative rounded-2xl border border-white/[0.1] overflow-hidden bg-[#090B11] ${viewportHeightClass}`}
        >
          <KitchenViewport
            mode={viewMode === 'engineering' ? 'mep' : 'interior'}
            viewMode={viewMode}
            useGlbModel={useGlbModel}
            showMarkers={false}
            captureTransform={captureTransform}
            geometryInspect={geometryInspect}
            renderQuality={renderQuality}
            preset={preset}
            wallMode={wallMode}
            wallVisibility={wallVisibility}
            wallOverrides={wallOverrides}
            ceilingMode={ceilingMode}
            layerVisibility={effectiveLayers}
            explodedAmount={explodedPct / 100}
            showPlannedGhost={layers.plannedMarkers}
            showObservedGeometry={layers.observedMarkers}
            showMeasurements={showMeasurements}
            visibleDisciplines={disciplines}
            selectedId={selectedId}
            onSelectComponent={(id) => {
              if (id) onSelectComponent(id);
            }}
            onProjectPoints={applyProjectedPins}
            onStats={setSceneStats}
            onAssetStatus={setAssetStatus}
            resetSignal={resetSignal}
            fitSignal={fitSignal}
          />

          {/* Razor-sharp HTML/DOM projected component pins (zero WebGL sprite blur, zero rerenders during drag) */}
          {components.map((c) => {
            const isSel = c.id === selectedId;
            const dotColor =
              c.status === 'deviation'
                ? '#F87171'
                : c.status === 'within_demo_tolerance'
                  ? '#4ADE80'
                  : '#FBBF24';
            const shortMetric =
              c.id === 'E-03' ? '180 mm' : c.id === 'P-02' ? '≈22 mm' : 'Inspect';
            return (
              <button
                key={c.id}
                ref={(el) => {
                  pinRefs.current[c.id] = el;
                }}
                type="button"
                onClick={() => onSelectComponent(c.id)}
                style={{ display: 'none' }}
                className={`absolute -translate-x-1/2 -translate-y-[150%] items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono shadow-lg cursor-pointer whitespace-nowrap transition-colors ${
                  isSel
                    ? 'bg-white text-[#06070B] border-white font-semibold z-20'
                    : 'bg-[#090B11]/92 text-[#F5F7FA] border-white/[0.18] hover:border-white/[0.45] z-10'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{c.id}</span>
                <span className={isSel ? 'text-[#475569]' : 'text-[#8E98AB]'}>
                  {shortMetric}
                </span>
              </button>
            );
          })}

          {/* Clean single top-left provenance micro-pill */}
          <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-1 text-[10px] font-mono font-medium tracking-[0.06em] uppercase bg-[#06070B]/82 border border-white/[0.12] text-[#E2E8F0] rounded-full">
              {useGlbModel
                ? assetStatus?.geometryState === 'loading'
                  ? 'Loading GLB…'
                  : 'Imported GLB'
                : 'Architectural Model'}
            </span>
            {viewMode === 'engineering' && explodedPct > 0 && (
              <span className="px-2.5 py-1 text-[10px] font-mono font-medium bg-[#2E5CFF] text-white rounded-full">
                Exploded {explodedPct}%
              </span>
            )}
          </div>

          {/* Sleek single floating bottom camera pill (no awkward tab sticking into viewport) */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 max-w-[calc(100%-24px)] bg-[#06070B]/88 border border-white/[0.12] rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1 overflow-x-auto">
            {VIEW_PRESETS.map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => handlePreset(vp.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-full cursor-pointer whitespace-nowrap transition-colors ${
                  preset === vp.id
                    ? 'bg-white text-[#06070B]'
                    : 'text-[#8E98AB] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {vp.label}
              </button>
            ))}
            <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-white/[0.12] shrink-0" />
            {COMPONENT_PRESETS.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => handlePreset(cp.id, cp.componentId)}
                className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-full cursor-pointer whitespace-nowrap transition-colors ${
                  preset === cp.id
                    ? 'bg-[#2E5CFF] text-white'
                    : 'text-[#93B4FF] hover:bg-[#2E5CFF]/20'
                }`}
              >
                {cp.label}
              </button>
            ))}
            <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-white/[0.12] shrink-0" />
            <button
              type="button"
              onClick={() => {
                setPreset('isometric');
                setFitSignal((n) => n + 1);
              }}
              title="Fit model in view"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#A1AAB8] rounded-full hover:text-white hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
            >
              <Focus className="w-3 h-3" />
              Fit
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset camera view"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#A1AAB8] rounded-full hover:text-white hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </div>

        {/* Right Engineering Inspector Panel */}
        <aside
          className={`bg-[#0D1018]/95 border border-white/[0.1] rounded-2xl flex flex-col overflow-hidden ${
            isFullscreen ? 'h-full min-h-0' : 'lg:h-[calc(100vh-165px)] lg:min-h-[420px] lg:max-h-[780px]'
          }`}
        >
          {/* Inspector Tabs */}
          <div className="grid grid-cols-4 border-b border-white/[0.08] bg-white/[0.03] shrink-0">
            {[
              { id: 'inspector' as InspectorTab, label: 'Inspect', icon: Eye },
              { id: 'layers' as InspectorTab, label: 'Layers', icon: Layers },
              { id: 'align' as InspectorTab, label: 'Align', icon: Compass },
              { id: 'legend' as InspectorTab, label: 'Legend', icon: List },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 text-[11px] font-medium border-b-2 transition-colors cursor-pointer ${
                  activeTab === id
                    ? 'border-[#2E5CFF] text-[#F5F7FA] bg-[#0D1018]'
                    : 'border-transparent text-[#6B7587] hover:text-[#F5F7FA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* TAB 1: INSPECTOR */}
            {activeTab === 'inspector' && (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Canonical Components
                  </div>
                  <div className="space-y-1.5">
                    {components.map((c) => {
                      const active = c.id === selected.id;

  return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handlePreset(c.cameraPreset, c.id)}
                          className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#2E5CFF] bg-[#2E5CFF]/12'
                              : 'border-white/[0.08] bg-[#0D1018] hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#F5F7FA]">{c.id}</span>
                            <span className={`text-[11px] font-medium ${STATUS_META[c.status].textClass}`}>
                              {STATUS_META[c.status].shortLabel}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#A1AAB8] truncate">{c.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-[#F5F7FA]">
                      {selected.id}
                    </span>
                    <span className="text-[11px] font-medium text-[#6B7587]">
                      {selected.discipline}
                    </span>
                  </div>
                  <div className="font-medium text-[#F5F7FA]">{selected.name}</div>

                  <div className="p-2.5 rounded-md bg-white/[0.03] border border-white/[0.08] space-y-1.5 font-mono text-[11px] tabular-nums">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#6B7587]">Planned</span>
                      <span className="text-[#6B8FFF] font-medium">
                        {formatCoordTuple(selected.plannedPosition)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#6B7587]">Observed</span>
                      <span className="text-[#F5F7FA]">
                        {formatCoordTuple(selected.observedPosition)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1 border-t border-white/[0.08]">
                      <span className="text-[#6B7587]">Offset</span>
                      <span className={`font-semibold ${STATUS_META[selected.status].textClass}`}>
                        {selected.deviationLabel}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#6B7587]">Demo tolerance</span>
                      <span className="text-[#A1AAB8]">
                        {selected.demoToleranceMm !== null ? `${selected.demoToleranceMm} mm` : '—'}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-[#A1AAB8]">
                    {selected.explanation}
                  </p>

                  {selected.id === 'H-01' && (
                    <div className="p-2 rounded bg-[#2E5CFF]/12 border border-[#22D3EE]/30 text-[11px] text-[#6B8FFF]">
                      No observed marker is plotted for H-01 — site inspection is still required.
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(role === 'Site Engineer' ? 'ar' : 'verification', selected.id)
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#2E5CFF] text-white rounded-md hover:bg-[#1E47E6] cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      {role === 'Site Engineer' ? 'Open Field AR' : 'Verify site'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleModeSwitch(viewMode === 'engineering' ? 'reality' : 'engineering')
                      }
                      className="px-2.5 py-2 text-xs font-medium text-[#6B8FFF] border border-[#2E5CFF]/45 rounded-md hover:bg-[#2E5CFF]/12 cursor-pointer whitespace-nowrap"
                    >
                      {viewMode === 'engineering'
                        ? assetStatus?.hasRealSplat
                          ? 'Reality'
                          : '3D Interior'
                        : 'Engineer'}
                    </button>
                  </div>

                  {/* Spatial Entity Metadata & Provenance */}
                  <div className="pt-3 border-t border-white/[0.08] space-y-2 text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                        Spatial Entity
                      </span>
                      <span className="font-mono text-[#6B8FFF]">{selectedEntity.id}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[#A1AAB8] bg-white/[0.03] border border-white/[0.08] rounded p-2">
                      <span>Ref: {selectedEntity.geometryRef.sceneGroup}</span>
                      <span>
                        {selectedEntity.dimensions.widthMm}×{selectedEntity.dimensions.heightMm}×
                        {selectedEntity.dimensions.depthMm} mm
                      </span>
                      <span className="col-span-2 text-[#6B7587]">
                        Provenance: Hardcoded demo (not auto-segmented)
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="font-medium text-[#A1AAB8]">Relationships</div>
                      {selectedEntity.relationships.map((rel) => (
                        <div key={`${rel.type}-${rel.targetId}`} className="text-[#6B7587]">
                          <span className="font-mono text-[#F5F7FA]">{rel.targetId}</span> —{' '}
                          {rel.description}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: LAYERS & CUTAWAY */}
            {activeTab === 'layers' && (
              <>
                {/* 3D Environment Source Toggle */}
                <div className="space-y-2 pb-3 border-b border-white/[0.08]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Model Source
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-full bg-white/[0.04] border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setUseGlbModel(false)}
                      className={`py-1 text-[11px] font-medium rounded-full transition-colors cursor-pointer ${
                        !useGlbModel ? 'bg-white text-[#06070B]' : 'text-[#8E98AB] hover:text-white'
                      }`}
                    >
                      Architectural
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseGlbModel(true)}
                      className={`py-1 text-[11px] font-medium rounded-full transition-colors cursor-pointer ${
                        useGlbModel ? 'bg-white text-[#06070B]' : 'text-[#8E98AB] hover:text-white'
                      }`}
                    >
                      Imported GLB
                    </button>
                  </div>
                  <p className="text-[10px] leading-snug text-[#6B7587]">
                    {useGlbModel
                      ? 'Showing the optimized textured mesh (single material, backface culled).'
                      : 'True-to-scale 4.20 × 3.60 × 2.80 m architectural room (faster & cleaner).'}
                  </p>
                </div>

                {/* Geometry Inspection Controls */}
                <div className="space-y-2 pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                      Geometry Inspection
                    </span>
                    {viewMode !== 'geometry' && (
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('geometry')}
                        className="text-[10px] font-medium text-[#6B8FFF] hover:underline cursor-pointer"
                      >
                        Open Geometry
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['showSurface', 'Surface'],
                        ['showWireframe', 'Wireframe'],
                        ['showPointCloud', 'Point cloud'],
                        ['showDimensions', 'Dimensions'],
                      ] as Array<[keyof GeometryInspectOptions, string]>
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between px-2 py-1 rounded bg-white/[0.03] border border-white/[0.08] cursor-pointer select-none"
                      >
                        <span className="text-[11px] text-[#F5F7FA]">{label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(geometryInspect[key])}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setGeometryInspect((prev) => ({ ...prev, [key]: checked }));
                            if (viewMode !== 'geometry') setViewMode('geometry');
                          }}
                          className="accent-[#2E5CFF]"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#F5F7FA] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={geometryInspect.sectionCutEnabled}
                          onChange={(e) => {
                            setGeometryInspect((prev) => ({
                              ...prev,
                              sectionCutEnabled: e.target.checked,
                            }));
                            if (e.target.checked && viewMode !== 'geometry') setViewMode('geometry');
                          }}
                          className="accent-[#2E5CFF]"
                        />
                        Section cut (Y)
                      </label>
                      <span className="font-mono text-[10px] text-[#6B8FFF]">
                        {geometryInspect.sectionCutY.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.85}
                      step={0.05}
                      value={geometryInspect.sectionCutY}
                      aria-label="Horizontal section cut height"
                      onChange={(e) =>
                        setGeometryInspect((prev) => ({
                          ...prev,
                          sectionCutEnabled: true,
                          sectionCutY: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#2E5CFF] cursor-pointer"
                    />
                  </div>
                  {/* Kitchen GLB Shell Opacity (Engineering Mode) */}
                  <div className="space-y-1 pt-2 border-t border-white/[0.08]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#F5F7FA]">Kitchen shell opacity</span>
                      <span className="font-mono text-[10px] text-[#6B8FFF]">
                        {Math.round(geometryInspect.glbOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      step={5}
                      value={Math.round(geometryInspect.glbOpacity * 100)}
                      aria-label="Kitchen GLB shell opacity in Engineering view"
                      onChange={(e) =>
                        setGeometryInspect((prev) => ({
                          ...prev,
                          glbOpacity: Number(e.target.value) / 100,
                        }))
                      }
                      className="w-full accent-[#2E5CFF] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Wall Visibility */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Wall Display
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['all', 'cutaway', 'translucent', 'hidden'] as WallDisplayMode[]).map((wm) => (
                      <button
                        key={wm}
                        type="button"
                        onClick={() => handleWallModeChange(wm)}
                        className={`py-1.5 text-[11px] font-medium capitalize rounded border cursor-pointer ${
                          wallMode === wm
                            ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                            : 'bg-white/[0.03] text-[#A1AAB8] border-white/[0.08] hover:bg-white/[0.08]'
                        }`}
                      >
                        {wm}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-0.5">
                    {(['north', 'east', 'south', 'west'] as Array<keyof WallVisibility>).map((w) => {
                      const state = getWallEffectiveState(w);
                      const stateLabel = state === 'solid' ? 'Solid' : state === 'translucent' ? 'Glass' : 'Off';

  return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => cycleWallState(w)}
                          title={`Click to cycle ${w} wall (Solid → Glass → Off)`}
                          aria-label={`${w} wall: ${stateLabel}`}
                          className={`flex flex-col items-center justify-center py-1 px-1 rounded border text-[10px] leading-tight cursor-pointer transition-colors ${
                            state === 'solid'
                              ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                              : state === 'translucent'
                                ? 'bg-[#2E5CFF]/18 text-[#6B8FFF] border-[#2E5CFF]/55'
                                : 'bg-white/[0.03] text-[#94A3B8] border-white/[0.08]'
                          }`}
                        >
                          <span className="font-semibold uppercase">{w[0]}</span>
                          <span className="text-[9px] opacity-90">{stateLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-[#6B7587]">
                    Tap N / E / S / W to cycle any single wall: Solid → Glass → Off.
                  </p>
                </div>

                {/* Ceiling Visibility */}
                <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Ceiling Display
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['visible', 'transparent', 'hidden'] as CeilingDisplayMode[]).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => setCeilingMode(cm)}
                        className={`py-1.5 text-[11px] font-medium capitalize rounded border cursor-pointer ${
                          ceilingMode === cm
                            ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                            : 'bg-white/[0.03] text-[#A1AAB8] border-white/[0.08] hover:bg-white/[0.08]'
                        }`}
                      >
                        {cm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exploded Coordination View Slider */}
                <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                      Exploded Coordination
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#6B8FFF]">
                      {explodedPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={explodedPct}
                    aria-label="Exploded coordination layer separation"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setExplodedPct(val);
                      if (val > 0 && viewMode !== 'engineering') {
                        setViewMode('engineering');
                        setWallMode('translucent');
                        setCeilingMode('hidden');
                      }
                    }}
                    className="w-full accent-[#2E5CFF] cursor-pointer"
                  />
                  <div className="flex gap-1.5">
                    {[0, 60, 100].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setExplodedPct(v);
                          if (v > 0 && viewMode !== 'engineering') {
                            setViewMode('engineering');
                            setWallMode('translucent');
                            setCeilingMode('hidden');
                          }
                        }}
                        className="flex-1 py-1 text-[11px] font-mono bg-white/[0.03] border border-white/[0.08] rounded hover:bg-white/[0.08] cursor-pointer"
                      >
                        {v}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Independent System & Layer Toggles */}
                <div className="space-y-1.5 pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    System & Scene Layers
                  </div>
                  {(
                    [
                      ['architecture', 'Architecture (walls & floor)'],
                      ['cabinetry', 'Cabinetry & Fixtures'],
                      ['hvac', 'HVAC / Ventilation'],
                      ['exhaust', 'Kitchen Exhaust & H-01'],
                      ['electrical', 'Electrical & Conduits'],
                      ['waterSupply', 'Water Supply (Hot / Cold)'],
                      ['drainage', 'Drainage & P-trap'],
                      ['plannedMarkers', 'Planned markers (design)'],
                      ['observedMarkers', 'Observed markers (site)'],
                      ['issueMarkers', 'Issue / tolerance markers'],
                    ] as Array<[keyof MepLayerVisibility, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/[0.06] cursor-pointer select-none"
                    >
                      <span className="text-[#F5F7FA]">{label}</span>
                      <input
                        type="checkbox"
                        checked={effectiveLayers[key]}
                        onChange={() => toggleLayer(key)}
                        className="accent-[#2E5CFF]"
                      />
                    </label>
                  ))}
                  <label className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/[0.06] cursor-pointer select-none">
                    <span className="text-[#F5F7FA]">SW origin axes & floor datum</span>
                    <input
                      type="checkbox"
                      checked={showMeasurements}
                      onChange={(e) => setShowMeasurements(e.target.checked)}
                      className="accent-[#2E5CFF]"
                    />
                  </label>
                </div>

                {/* Local Render Quality Setting */}
                <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Render Quality
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(['balanced', 'performance'] as RenderQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setRenderQuality(q)}
                        className={`py-1.5 text-[11px] font-medium capitalize rounded border cursor-pointer ${
                          renderQuality === q
                            ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                            : 'bg-white/[0.03] text-[#A1AAB8] border-white/[0.08] hover:bg-white/[0.08]'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  {sceneStats && (
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 p-2 rounded bg-white/[0.03] border border-white/[0.08] font-mono text-[10px] text-[#A1AAB8] tabular-nums">
                      <span>Calls: {sceneStats.drawCalls}</span>
                      <span>Tris: {sceneStats.triangles.toLocaleString()}</span>
                      <span>DPR: {sceneStats.pixelRatio.toFixed(2)}×</span>
                      <span>Shadows: {sceneStats.shadowsEnabled ? 'PCF' : 'Off'}</span>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 3: SPATIAL ALIGNMENT & CAPTURE TRANSFORM */}
            {activeTab === 'align' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                      Capture Calibration
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-semibold rounded border ${
                        captureTransform.calibrationStatus === 'uncalibrated'
                          ? 'bg-[#FBBF24]/12 text-[#FCD34D] border-[#FBBF24]/30'
                          : 'bg-[#DCFCE7] text-[#4ADE80] border-[#4ADE80]/30'
                      }`}
                    >
                      {captureTransform.calibrationStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#6B7587] leading-relaxed">
                    Shared transform applied to both <span className="font-mono">room-scan.ply</span>{' '}
                    and <span className="font-mono">room-mesh.glb</span>. Expected paths under{' '}
                    <span className="font-mono">/public/assets/aeria/</span>.
                  </p>
                  <div className="p-2 rounded bg-white/[0.03] border border-white/[0.08] font-mono text-[10px] text-[#A1AAB8] space-y-0.5">
                    <div>Primary GLB: {CAPTURE_ASSETS.geometryMeshUrl}</div>
                    <div>
                      Status:{' '}
                      {assetStatus?.geometryLoaded
                        ? `Loaded (${assetStatus.geometrySizeM?.x ?? '?'}×${assetStatus.geometrySizeM?.z ?? '?'}×${assetStatus.geometrySizeM?.y ?? '?'} m)`
                        : assetStatus?.geometryMessage ?? 'Loading…'}
                    </div>
                    <div>Optional Splat: {assetStatus?.hasRealSplat ? 'Loaded' : 'Not supplied (Spark skipped)'}</div>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    {[-90, 90, 180].map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() =>
                          updateTransformField({
                            rotationDeg: {
                              ...captureTransform.rotationDeg,
                              y: ((captureTransform.rotationDeg.y + deg + 540) % 360) - 180,
                            },
                          })
                        }
                        className="flex-1 py-1 text-[10px] font-mono bg-white/[0.03] border border-white/[0.08] rounded hover:bg-white/[0.08] cursor-pointer"
                      >
                        {deg > 0 ? `+${deg}° Y` : `${deg}° Y`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Up-axis & Uniform Scale */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.08]">
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase text-[#6B7587]">Up Axis</span>
                    <div className="grid grid-cols-2 gap-1">
                      {(['Y-up', 'Z-up'] as UpAxisMode[]).map((axis) => (
                        <button
                          key={axis}
                          type="button"
                          onClick={() => updateTransformField({ upAxis: axis })}
                          className={`py-1 text-[10px] font-mono rounded border cursor-pointer ${
                            captureTransform.upAxis === axis
                              ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                              : 'bg-white/[0.03] text-[#A1AAB8] border-white/[0.08]'
                          }`}
                        >
                          {axis}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="align-scale" className="block text-[10px] font-semibold uppercase text-[#6B7587]">
                      Scale
                    </label>
                    <input
                      id="align-scale"
                      type="number"
                      step={0.01}
                      min={0.05}
                      max={20}
                      value={captureTransform.scale}
                      onChange={(e) =>
                        updateTransformField({ scale: Math.max(0.05, Number(e.target.value) || 1) })
                      }
                      className="w-full px-2 py-1 text-[11px] font-mono border border-white/[0.14] rounded"
                    />
                  </div>
                </div>

                {/* Translation X/Y/Z */}
                <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                  <div className="text-[10px] font-semibold uppercase text-[#6B7587]">
                    Translation (m)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['x', 'y', 'z'] as const).map((axis) => (
                      <label key={`tr-${axis}`} className="space-y-0.5">
                        <span className="text-[10px] font-mono uppercase text-[#6B7587]">{axis}</span>
                        <input
                          type="number"
                          step={0.05}
                          value={captureTransform.translation[axis]}
                          onChange={(e) =>
                            updateTransformField({
                              translation: {
                                ...captureTransform.translation,
                                [axis]: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 text-[11px] font-mono border border-white/[0.14] rounded"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Rotation X/Y/Z */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase text-[#6B7587]">
                    Rotation (deg)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['x', 'y', 'z'] as const).map((axis) => (
                      <label key={`rot-${axis}`} className="space-y-0.5">
                        <span className="text-[10px] font-mono uppercase text-[#6B7587]">{axis}</span>
                        <input
                          type="number"
                          step={1}
                          value={captureTransform.rotationDeg[axis]}
                          onChange={(e) =>
                            updateTransformField({
                              rotationDeg: {
                                ...captureTransform.rotationDeg,
                                [axis]: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 text-[11px] font-mono border border-white/[0.14] rounded"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Corner-Landmark Registration Tool */}
                <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                    Corner-Landmark Alignment
                  </div>
                  <p className="text-[10px] text-[#6B7587] leading-relaxed">
                    Match at least 2 identifiable room corners in capture coordinates to canonical
                    room bounds. ICP should only be used later for fine refinement, never to replace
                    initial scale or coordinate alignment.
                  </p>
                  <div className="space-y-1.5">
                    {landmarks.map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="p-2 rounded bg-white/[0.03] border border-white/[0.08] space-y-1"
                      >
                        <label className="flex items-center justify-between text-[10px] font-medium text-[#F5F7FA] cursor-pointer">
                          <span>{pair.label}</span>
                          <input
                            type="checkbox"
                            checked={pair.enabled}
                            onChange={(e) =>
                              setLandmarks((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, enabled: e.target.checked } : it,
                                ),
                              )
                            }
                            className="accent-[#2E5CFF]"
                          />
                        </label>
                        <div className="grid grid-cols-3 gap-1">
                          {(['x', 'y', 'z'] as const).map((ax) => (
                            <input
                              key={`${pair.id}-${ax}`}
                              type="number"
                              step={0.05}
                              aria-label={`${pair.label} capture ${ax}`}
                              value={pair.capturePoint[ax]}
                              onChange={(e) =>
                                setLandmarks((prev) =>
                                  prev.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          capturePoint: {
                                            ...it.capturePoint,
                                            [ax]: Number(e.target.value) || 0,
                                          },
                                        }
                                      : it,
                                  ),
                                )
                              }
                              className="w-full px-1 py-0.5 text-[10px] font-mono bg-[#0D1018] border border-white/[0.14] rounded"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {alignError && (
                    <p className="text-[10px] text-[#F87171]" role="alert">
                      {alignError}
                    </p>
                  )}
                  {alignNote && (
                    <p className="text-[10px] text-[#4ADE80]" role="status">
                      {alignNote}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleRunLandmarkAlign}
                      className="flex-1 py-1.5 text-[11px] font-medium bg-[#2E5CFF] text-white rounded hover:bg-[#1E47E6] cursor-pointer"
                    >
                      Compute Alignment
                    </button>
                    <button
                      type="button"
                      onClick={handleResetTransform}
                      className="px-2.5 py-1.5 text-[11px] font-medium text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: LEGEND & TRUTHFULNESS */}
            {activeTab === 'legend' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7587]">
                  Visualization Color Key
                </div>
                <div className="space-y-2">
                  {MEP_LEGEND_ITEMS.map((item) => (
                    <div key={item.label} className="flex items-start gap-2.5">
                      <span
                        className="mt-0.5 w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#F5F7FA]">{item.label}</div>
                        <div className="text-[10px] text-[#6B7587]">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-2.5 rounded-md bg-white/[0.03] border border-white/[0.08] text-[10px] leading-relaxed text-[#A1AAB8] space-y-1.5">
                  <p>
                    <strong className="text-[#F5F7FA]">Identifiers only:</strong> Colours above are
                    visualization identifiers for readability, not a claim of compliance with any
                    regional engineering colour standard.
                  </p>
                  <p>
                    <strong className="text-[#F5F7FA]">Illustrative routing:</strong> Ducts, cable
                    trays, conduits, water headers, and drainage runs beyond canonical components{' '}
                    <span className="font-mono">E-03</span>, <span className="font-mono">P-02</span>,
                    and <span className="font-mono">H-01</span> are pre-authored illustrative design
                    geometry, not measured site data.
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
