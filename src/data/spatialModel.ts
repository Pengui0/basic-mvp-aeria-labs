import type { ComponentId, ComponentStatus, Discipline, ProjectComponent, RoomCoord } from './demoProject';
import { DEMO_PROJECT } from './demoProject';
import { roomToWorldCoords } from '../utils/siteLogic';

export type WorkspaceViewMode = 'reality' | 'geometry' | 'engineering';

export type AssetLoadState = 'idle' | 'checking' | 'loading' | 'loaded' | 'missing' | 'error';

export type UpAxisMode = 'Y-up' | 'Z-up';

export type CalibrationStatus = 'uncalibrated' | 'manual_aligned' | 'landmark_aligned';

export interface CaptureAssetManifest {
  realitySplatUrl: string;
  geometryMeshUrl: string;
  posterImageUrl: string;
  captureSourceLabel: string;
  isPreCaptured: true;
}

export const CAPTURE_ASSETS: CaptureAssetManifest = {
  realitySplatUrl: '/assets/aeria/reality/room-scan.ply',
  geometryMeshUrl: '/assets/aeria/geometry/room-mesh.glb',
  posterImageUrl: '/assets/aeria/reference/room-poster.webp',
  captureSourceLabel: 'Sample pre-built 3D kitchen GLB (not a reconstructed site or live scan)',
  isPreCaptured: true,
};

export interface CaptureTransform {
  translation: { x: number; y: number; z: number };
  rotationDeg: { x: number; y: number; z: number };
  scale: number;
  upAxis: UpAxisMode;
  coordinateReference: string;
  calibrationStatus: CalibrationStatus;
  lastUpdatedLabel: string;
  notes: string;
}

export const DEFAULT_CAPTURE_TRANSFORM: CaptureTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotationDeg: { x: 0, y: 0, z: 0 },
  scale: 1,
  upAxis: 'Y-up',
  coordinateReference: `${DEMO_PROJECT.room.origin} · ${DEMO_PROJECT.room.axes}`,
  calibrationStatus: 'uncalibrated',
  lastUpdatedLabel: 'Auto-fitted to canonical room envelope (manual fine-tune available)',
  notes:
    'The sample GLB is auto-fitted to the 4.20 × 3.60 × 2.80 m room bounds. Adjust translation, rotation, scale, or corner landmarks to refine alignment with illustrative MEP routing.',
};

export interface LandmarkPair {
  id: string;
  label: string;
  canonicalCorner: RoomCoord;
  capturePoint: RoomCoord;
  enabled: boolean;
}

export const DEFAULT_LANDMARK_PAIRS: LandmarkPair[] = [
  {
    id: 'corner-sw',
    label: 'SW floor corner',
    canonicalCorner: { x: 0, y: 0, z: 0 },
    capturePoint: { x: 0, y: 0, z: 0 },
    enabled: true,
  },
  {
    id: 'corner-se',
    label: 'SE floor corner',
    canonicalCorner: { x: DEMO_PROJECT.room.widthM, y: 0, z: 0 },
    capturePoint: { x: DEMO_PROJECT.room.widthM, y: 0, z: 0 },
    enabled: true,
  },
  {
    id: 'corner-nw',
    label: 'NW floor corner',
    canonicalCorner: { x: 0, y: 0, z: DEMO_PROJECT.room.depthM },
    capturePoint: { x: 0, y: 0, z: DEMO_PROJECT.room.depthM },
    enabled: false,
  },
  {
    id: 'corner-ne',
    label: 'NE floor corner',
    canonicalCorner: { x: DEMO_PROJECT.room.widthM, y: 0, z: DEMO_PROJECT.room.depthM },
    capturePoint: { x: DEMO_PROJECT.room.widthM, y: 0, z: DEMO_PROJECT.room.depthM },
    enabled: false,
  },
];

export interface SpatialRelationship {
  type: 'mounted_on' | 'served_by' | 'adjacent_to' | 'intersects_envelope';
  targetId: string;
  description: string;
}

export interface SpatialEntity {
  id: string;
  componentId: ComponentId;
  name: string;
  discipline: Discipline;
  geometryRef: {
    drawingRef: string;
    sceneGroup: string;
    sceneObjectId: string;
    source: 'hardcoded_procedural_demo';
  };
  worldCoordinates: { x: number; y: number; z: number };
  plannedPosition: RoomCoord;
  observedPosition: RoomCoord | null;
  relationships: SpatialRelationship[];
  dimensions: { widthMm: number; heightMm: number; depthMm: number };
  toleranceMm: number | null;
  verificationStatus: ComponentStatus;
  confidence: 'illustrative_demo';
  evidenceProvenance: {
    sourceType: 'hardcoded_demo_dataset';
    automatedSegmentation: false;
    scanMeasured: false;
    note: string;
  };
}

const COMPONENT_METADATA: Record<
  ComponentId,
  {
    sceneGroup: string;
    dimensions: { widthMm: number; heightMm: number; depthMm: number };
    relationships: SpatialRelationship[];
  }
> = {
  'E-03': {
    sceneGroup: 'electricalGroup',
    dimensions: { widthMm: 180, heightMm: 140, depthMm: 60 },
    relationships: [
      { type: 'mounted_on', targetId: 'WALL-NORTH', description: 'North wall backsplash zone (Z = 3.60 m)' },
      { type: 'served_by', targetId: 'DB-K204', description: 'Twin vertical conduits from overhead cable tray' },
      { type: 'adjacent_to', targetId: 'HOB-01', description: 'East counter appliance zone near cooktop' },
    ],
  },
  'P-02': {
    sceneGroup: 'plumbingGroup',
    dimensions: { widthMm: 140, heightMm: 140, depthMm: 90 },
    relationships: [
      { type: 'mounted_on', targetId: 'WALL-NORTH', description: 'Under-sink manifold zone (Z = 3.60 m)' },
      { type: 'served_by', targetId: 'COLD-MAIN', description: 'Domestic cold supply header with isolation valve' },
      { type: 'adjacent_to', targetId: 'SINK-01', description: 'Centered under stainless sink bowl (X = 1.20 m)' },
    ],
  },
  'H-01': {
    sceneGroup: 'exhaustGroup',
    dimensions: { widthMm: 280, heightMm: 280, depthMm: 180 },
    relationships: [
      { type: 'mounted_on', targetId: 'WALL-EAST', description: 'East exterior wall penetration (X = 4.20 m)' },
      { type: 'served_by', targetId: 'HOOD-01', description: 'Galvanized rectangular exhaust duct from chimney hood' },
      { type: 'intersects_envelope', targetId: 'CEILING-01', description: 'Requires verification prior to ceiling framing' },
    ],
  },
};

export function buildSpatialEntities(components: ProjectComponent[]): SpatialEntity[] {
  return components.map((c) => {
    const [wx, wy, wz] = roomToWorldCoords(
      c.plannedPosition,
      DEMO_PROJECT.room.widthM,
      DEMO_PROJECT.room.depthM,
    );
    const meta = COMPONENT_METADATA[c.id];
    return {
      id: `SE-${c.id}`,
      componentId: c.id,
      name: c.name,
      discipline: c.discipline,
      geometryRef: {
        drawingRef: c.sheetRef,
        sceneGroup: meta.sceneGroup,
        sceneObjectId: `component-${c.id}`,
        source: 'hardcoded_procedural_demo',
      },
      worldCoordinates: { x: Number(wx.toFixed(3)), y: Number(wy.toFixed(3)), z: Number(wz.toFixed(3)) },
      plannedPosition: c.plannedPosition,
      observedPosition: c.observedPosition,
      relationships: meta.relationships,
      dimensions: meta.dimensions,
      toleranceMm: c.demoToleranceMm,
      verificationStatus: c.status,
      confidence: 'illustrative_demo',
      evidenceProvenance: {
        sourceType: 'hardcoded_demo_dataset',
        automatedSegmentation: false,
        scanMeasured: false,
        note: 'Hardcoded illustrative demo record — not automatically segmented or measured from the imported scan.',
      },
    };
  });
}

export function getUpAxisRotationXRad(upAxis: UpAxisMode): number {
  return upAxis === 'Z-up' ? -Math.PI / 2 : 0;
}

/**
 * Computes a manual corner-landmark similarity alignment (uniform scale, yaw around Y, translation)
 * from two or more enabled landmark pairs. ICP is intentionally NOT used as a substitute for
 * initial scale and coordinate-frame alignment.
 */
export function computeLandmarkAlignment(
  pairs: LandmarkPair[],
  currentUpAxis: UpAxisMode,
): { ok: true; transform: CaptureTransform } | { ok: false; error: string } {
  const active = pairs.filter((p) => p.enabled);
  if (active.length < 2) {
    return { ok: false, error: 'Enable at least 2 room-corner landmark pairs to compute alignment.' };
  }

  const avg = (pts: RoomCoord[]): RoomCoord => ({
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    z: pts.reduce((s, p) => s + p.z, 0) / pts.length,
  });

  const capMean = avg(active.map((p) => p.capturePoint));
  const canMean = avg(active.map((p) => p.canonicalCorner));

  let capSpreadSq = 0;
  let canSpreadSq = 0;
  let dotXZ = 0;
  let crossXZ = 0;

  for (const p of active) {
    const cx = p.capturePoint.x - capMean.x;
    const cy = p.capturePoint.y - capMean.y;
    const cz = p.capturePoint.z - capMean.z;
    const tx = p.canonicalCorner.x - canMean.x;
    const ty = p.canonicalCorner.y - canMean.y;
    const tz = p.canonicalCorner.z - canMean.z;

    capSpreadSq += cx * cx + cy * cy + cz * cz;
    canSpreadSq += tx * tx + ty * ty + tz * tz;

    dotXZ += cx * tx + cz * tz;
    crossXZ += cz * tx - cx * tz;
  }

  if (capSpreadSq < 1e-6 || canSpreadSq < 1e-6) {
    return {
      ok: false,
      error: 'Landmark points are identical or degenerate. Provide distinct corner coordinates.',
    };
  }

  const scale = Number(Math.sqrt(canSpreadSq / capSpreadSq).toFixed(4));
  const yawRad = Math.atan2(crossXZ, dotXZ);
  const yawDeg = Number(((yawRad * 180) / Math.PI).toFixed(2));

  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rotCapX = (capMean.x * cosY + capMean.z * sinY) * scale;
  const rotCapZ = (-capMean.x * sinY + capMean.z * cosY) * scale;
  const rotCapY = capMean.y * scale;

  return {
    ok: true,
    transform: {
      translation: {
        x: Number((canMean.x - rotCapX).toFixed(3)),
        y: Number((canMean.y - rotCapY).toFixed(3)),
        z: Number((canMean.z - rotCapZ).toFixed(3)),
      },
      rotationDeg: { x: 0, y: yawDeg, z: 0 },
      scale,
      upAxis: currentUpAxis,
      coordinateReference: `${DEMO_PROJECT.room.origin} · ${DEMO_PROJECT.room.axes}`,
      calibrationStatus: 'landmark_aligned',
      lastUpdatedLabel: `Aligned from ${active.length} corner landmarks`,
      notes:
        'Manual landmark registration applied (scale + yaw + translation). Verify fit visually against canonical room corners before relying on overlays.',
    },
  };
}

/**
 * Checks whether an HTTP response is a real binary/image asset and NOT a Vite SPA HTML fallback.
 */
export function isValidAssetResponse(ok: boolean, contentType: string | null): boolean {
  if (!ok) return false;
  const ct = (contentType ?? '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml')) return false;
  return true;
}

const probeCache = new Map<string, boolean>();

export async function probeAssetAvailable(url: string): Promise<boolean> {
  if (probeCache.has(url)) return probeCache.get(url)!;
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    const valid = isValidAssetResponse(res.ok, res.headers.get('content-type'));
    probeCache.set(url, valid);
    return valid;
  } catch {
    probeCache.set(url, false);
    return false;
  }
}

export function clearAssetProbeCache() {
  probeCache.clear();
}
