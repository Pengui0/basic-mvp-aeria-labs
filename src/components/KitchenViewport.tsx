import { useEffect, useRef, useState } from 'react';
import type { ComponentId } from '../data/demoProject';
import type { CaptureTransform, WorkspaceViewMode } from '../data/spatialModel';
import type { DisciplineFilters } from '../utils/siteLogic';
import {
  mountKitchenScene,
  type CaptureAssetStatus,
  type CeilingDisplayMode,
  type ExtendedCameraPresetId,
  type GeometryInspectOptions,
  type KitchenSceneController,
  type KitchenSceneStats,
  type MepLayerVisibility,
  type ProjectedArScenePoints,
  type RenderQuality,
  type SceneMode,
  type WallDisplayMode,
  type WallOverrides,
  type WallVisibility,
} from '../three/kitchenScene';

interface KitchenViewportProps {
  compact?: boolean;
  arCameraMode?: boolean;
  mode?: SceneMode;
  viewMode?: WorkspaceViewMode;
  useGlbModel?: boolean;
  captureTransform?: CaptureTransform;
  geometryInspect?: Partial<GeometryInspectOptions>;
  renderQuality?: RenderQuality;
  showMarkers?: boolean;
  preset?: ExtendedCameraPresetId;
  showPlannedGhost?: boolean;
  showObservedGeometry?: boolean;
  showPlannedModelOverlay?: boolean;
  showWalls?: boolean;
  showMeasurements?: boolean;
  wallMode?: WallDisplayMode;
  wallVisibility?: WallVisibility;
  wallOverrides?: Partial<WallOverrides>;
  ceilingMode?: CeilingDisplayMode;
  layerVisibility?: Partial<MepLayerVisibility>;
  explodedAmount?: number;
  visibleDisciplines?: DisciplineFilters;
  selectedId?: ComponentId | null;
  onSelectComponent?: (id: ComponentId | null) => void;
  onProjectPoints?: (points: ProjectedArScenePoints) => void;
  onStats?: (stats: KitchenSceneStats) => void;
  onAssetStatus?: (status: CaptureAssetStatus) => void;
  resetSignal?: number;
  fitSignal?: number;
  className?: string;
}

export function KitchenViewport({
  compact = false,
  arCameraMode = false,
  mode = 'interior',
  viewMode,
  useGlbModel = false,
  captureTransform,
  geometryInspect,
  renderQuality = 'performance',
  showMarkers,
  preset = 'perspective',
  showPlannedGhost = true,
  showObservedGeometry = true,
  showPlannedModelOverlay = false,
  showWalls = true,
  showMeasurements = !compact,
  wallMode,
  wallVisibility,
  wallOverrides,
  ceilingMode = 'hidden',
  layerVisibility,
  explodedAmount = 0,
  visibleDisciplines,
  selectedId = null,
  onSelectComponent,
  onProjectPoints,
  onStats,
  onAssetStatus,
  resetSignal = 0,
  fitSignal = 0,
  className = '',
}: KitchenViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<KitchenSceneController | null>(null);
  const onSelectRef = useRef(onSelectComponent);
  onSelectRef.current = onSelectComponent;
  const onProjectRef = useRef(onProjectPoints);
  onProjectRef.current = onProjectPoints;
  const onStatsRef = useRef(onStats);
  onStatsRef.current = onStats;
  const onAssetStatusRef = useRef(onAssetStatus);
  onAssetStatusRef.current = onAssetStatus;
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let statsTimer: number | undefined;
    try {
      const ctrl = mountKitchenScene(el, {
        compact,
        arCameraMode,
        mode,
        viewMode,
        useGlbModel,
        captureTransform,
        geometryInspect,
        renderQuality,
        initialPreset: preset,
        showMarkers,
        showPlannedGhost,
        showObservedGeometry,
        showPlannedModelOverlay,
        showWalls,
        showMeasurements,
        wallMode,
        wallVisibility,
        wallOverrides,
        ceilingMode,
        layerVisibility,
        explodedAmount,
        visibleDisciplines,
        selectedId,
        onSelectComponent: (id) => onSelectRef.current?.(id),
        onProjectPoints: (pts) => onProjectRef.current?.(pts),
        onAssetStatus: (st) => onAssetStatusRef.current?.(st),
      });
      ctrlRef.current = ctrl;
      if (onStatsRef.current) {
        statsTimer = window.setTimeout(() => {
          if (ctrlRef.current) onStatsRef.current?.(ctrlRef.current.getStats());
        }, 120);
      }
    } catch {
      setWebglError(true);
    }

    return () => {
      if (statsTimer !== undefined) window.clearTimeout(statsTimer);
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
    // Mount WebGL canvas once per viewport instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl) return;
    ctrl.setOptions({
      mode,
      viewMode,
      useGlbModel,
      captureTransform,
      geometryInspect,
      renderQuality,
      showMarkers,
      showPlannedGhost,
      showObservedGeometry,
      showPlannedModelOverlay,
      showWalls,
      showMeasurements,
      wallMode,
      wallVisibility,
      wallOverrides,
      ceilingMode,
      layerVisibility,
      explodedAmount,
      visibleDisciplines,
      selectedId,
    });
    if (onStatsRef.current) {
      const id = window.setTimeout(() => {
        if (ctrlRef.current) onStatsRef.current?.(ctrlRef.current.getStats());
      }, 80);
      return () => window.clearTimeout(id);
    }
  }, [
    mode,
    viewMode,
    useGlbModel,
    captureTransform,
    geometryInspect,
    renderQuality,
    showMarkers,
    showPlannedGhost,
    showObservedGeometry,
    showPlannedModelOverlay,
    showWalls,
    showMeasurements,
    wallMode,
    wallVisibility,
    wallOverrides,
    ceilingMode,
    layerVisibility,
    explodedAmount,
    visibleDisciplines,
    selectedId,
  ]);

  useEffect(() => {
    if (resetSignal > 0) {
      ctrlRef.current?.resetView();
    }
  }, [resetSignal]);

  useEffect(() => {
    if (fitSignal > 0) {
      ctrlRef.current?.fitToModel();
    }
  }, [fitSignal]);

  const initialPresetSkipped = useRef(true);
  useEffect(() => {
    if (initialPresetSkipped.current) {
      initialPresetSkipped.current = false;
      return;
    }
    ctrlRef.current?.setPreset(preset);
  }, [preset]);

  if (webglError) {
    return (
      <div className={`flex items-center justify-center bg-[#090B11] text-sm text-[#A1AAB8] ${className}`}>
        <div className="text-center px-4">
          <p className="font-medium text-white">3D preview unavailable in this browser</p>
          <p className="mt-1 text-xs text-[#6B7587]">
            4.20 m × 3.60 m × 2.80 m · Origin SW floor corner · E-03, P-02, H-01
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid={compact ? 'overview-3d-canvas' : 'model-3d-canvas'}
      className={`relative w-full h-full overflow-hidden bg-[#0F131C] ${className}`}
    />
  );
}
