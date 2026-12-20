import type { ComponentId } from '../data/demoProject';
import type { AssetLoadState, CaptureTransform, WorkspaceViewMode } from '../data/spatialModel';
import type { DisciplineFilters } from '../utils/siteLogic';

export type SceneMode = 'interior' | 'mep';

export type RenderQuality = 'balanced' | 'performance';

export interface GeometryInspectOptions {
  showSurface: boolean;
  showWireframe: boolean;
  showPointCloud: boolean;
  showDimensions: boolean;
  sectionCutEnabled: boolean;
  sectionCutY: number; // meters (0.2 to 2.9)
  glbOpacity: number; // 0.1 to 1.0 (Engineering / Cutaway transparency)
}

export interface CaptureAssetStatus {
  realityState: AssetLoadState;
  realityMessage: string;
  realityProgressPct: number | null;
  hasRealSplat: boolean;
  geometryState: AssetLoadState;
  geometryMessage: string;
  geometryLoaded: boolean;
  geometrySizeM: { x: number; y: number; z: number } | null;
  usingRealityFallback: boolean;
  usingGeometryFallback: boolean;
}

export type ExtendedCameraPresetId =
  | 'perspective'
  | 'front'
  | 'side'
  | 'top'
  | 'isometric'
  | 'northEastWall'
  | 'northWestWall'
  | 'eastWall';

export type WallDisplayMode = 'all' | 'cutaway' | 'translucent' | 'hidden';
export type WallOverrideMode = 'solid' | 'translucent' | 'hidden';
export type CeilingDisplayMode = 'visible' | 'transparent' | 'hidden';

export interface WallVisibility {
  north: boolean;
  east: boolean;
  south: boolean;
  west: boolean;
}

export interface WallOverrides {
  north: WallOverrideMode;
  east: WallOverrideMode;
  south: WallOverrideMode;
  west: WallOverrideMode;
}

export interface KitchenSceneStats {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
  quality: RenderQuality;
  shadowsEnabled: boolean;
  isSoftwareGl: boolean;
}

export interface MepLayerVisibility {
  architecture: boolean;
  cabinetry: boolean;
  hvac: boolean;
  electrical: boolean;
  waterSupply: boolean;
  drainage: boolean;
  exhaust: boolean;
  plannedMarkers: boolean;
  observedMarkers: boolean;
  issueMarkers: boolean;
}

export interface ProjectedPoint {
  xPct: number;
  yPct: number;
  visible: boolean;
}

export interface ProjectedArScenePoints {
  anchor: ProjectedPoint;
  components: Record<
    ComponentId,
    {
      planned: ProjectedPoint;
      observed: ProjectedPoint | null;
    }
  >;
}

export interface KitchenSceneOptions {
  compact?: boolean;
  arCameraMode?: boolean;
  mode?: SceneMode;
  viewMode?: WorkspaceViewMode;
  useGlbModel?: boolean;
  captureTransform?: CaptureTransform;
  geometryInspect?: Partial<GeometryInspectOptions>;
  renderQuality?: RenderQuality;
  initialPreset?: ExtendedCameraPresetId;
  showMarkers?: boolean;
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
  explodedAmount?: number; // 0 to 1
  visibleDisciplines?: DisciplineFilters;
  selectedId?: ComponentId | null;
  onSelectComponent?: (id: ComponentId | null) => void;
  onProjectPoints?: (points: ProjectedArScenePoints) => void;
  onAssetStatus?: (status: CaptureAssetStatus) => void;
}

export interface KitchenSceneController {
  setPreset: (preset: ExtendedCameraPresetId) => void;
  fitToModel: () => void;
  setOptions: (opts: Partial<KitchenSceneOptions>) => void;
  resetView: () => void;
  getStats: () => KitchenSceneStats;
  dispose: () => void;
}

export const DEFAULT_GEOMETRY_INSPECT: GeometryInspectOptions = {
  showSurface: true,
  showWireframe: false,
  showPointCloud: false,
  showDimensions: true,
  sectionCutEnabled: false,
  sectionCutY: 2.2,
  glbOpacity: 0.38,
};

export const DEFAULT_WALL_VISIBILITY: WallVisibility = {
  north: true,
  east: true,
  south: false,
  west: false,
};

export const DEFAULT_MEP_LAYERS: MepLayerVisibility = {
  architecture: true,
  cabinetry: true,
  hvac: true,
  electrical: true,
  waterSupply: true,
  drainage: true,
  exhaust: true,
  plannedMarkers: true,
  observedMarkers: true,
  issueMarkers: true,
};

export const MEP_LEGEND_ITEMS: Array<{ label: string; color: string; desc: string }> = [
  { label: 'Supply Air (HVAC)', color: '#4A7C9B', desc: 'Overhead rectangular duct & diffusers' },
  { label: 'Return Air (HVAC)', color: '#5A8F89', desc: 'Parallel return pathway & grille' },
  { label: 'Exhaust / H-01', color: '#7D8B99', desc: 'Hood duct terminating at H-01 sleeve' },
  { label: 'Electrical / E-03', color: '#C47A2C', desc: 'DB panel, conduits, trays & outlets' },
  { label: 'Cold Water / P-02', color: '#2D6DA3', desc: 'Supply main & P-02 inlet branch' },
  { label: 'Hot Water Supply', color: '#B85D3B', desc: 'Copper-toned hot supply riser' },
  { label: 'Wastewater Drainage', color: '#3B434F', desc: 'Sink P-trap, branch & vent stack' },
  { label: 'Design Intent (Planned)', color: '#0E7490', desc: 'Canonical planned position marker' },
  { label: 'Deviation (E-03)', color: '#B91C1C', desc: '180 mm east (> 50 mm demo tol.)' },
  { label: 'Within Tolerance (P-02)', color: '#15803D', desc: '≈ 22 mm offset (≤ 50 mm demo tol.)' },
];
