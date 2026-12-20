import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DEMO_PROJECT, INITIAL_COMPONENTS, type ComponentId } from '../data/demoProject';
import {
  CAPTURE_ASSETS,
  DEFAULT_CAPTURE_TRANSFORM,
  getUpAxisRotationXRad,
  probeAssetAvailable,
  type AssetLoadState,
  type CaptureTransform,
  type WorkspaceViewMode,
} from '../data/spatialModel';
import { roomToWorldCoords } from '../utils/siteLogic';
import {
  DEFAULT_GEOMETRY_INSPECT,
  DEFAULT_MEP_LAYERS,
  DEFAULT_WALL_VISIBILITY,
  type CaptureAssetStatus,
  type ExtendedCameraPresetId,
  type GeometryInspectOptions,
  type KitchenSceneController,
  type KitchenSceneOptions,
  type MepLayerVisibility,
  type ProjectedPoint,
  type RenderQuality,
  type WallDisplayMode,
  type WallOverrideMode,
  type WallOverrides,
} from './sceneTypes';
import { createKitchenMaterials } from './texturesAndMaterials';
import { buildKitchenModel } from './buildKitchenArchitecture';

export type {
  CaptureAssetStatus,
  CeilingDisplayMode,
  ExtendedCameraPresetId,
  GeometryInspectOptions,
  KitchenSceneController,
  KitchenSceneOptions,
  KitchenSceneStats,
  MepLayerVisibility,
  ProjectedArScenePoints,
  ProjectedPoint,
  RenderQuality,
  SceneMode,
  WallDisplayMode,
  WallOverrideMode,
  WallOverrides,
  WallVisibility,
} from './sceneTypes';
export {
  DEFAULT_GEOMETRY_INSPECT,
  DEFAULT_MEP_LAYERS,
  DEFAULT_WALL_VISIBILITY,
  MEP_LEGEND_ITEMS,
} from './sceneTypes';

const W = DEMO_PROJECT.room.widthM; // 4.20 m (X: east)
const D = DEMO_PROJECT.room.depthM; // 3.60 m (Z: north)
const H = DEMO_PROJECT.room.heightM; // 2.80 m (Y: up)

const CAMERA_PRESETS: Record<
  ExtendedCameraPresetId,
  { pos: [number, number, number]; target: [number, number, number]; fov?: number }
> = {
  perspective: {
    pos: [-1.58, 2.22, 5.25],
    target: [0.24, 1.08, -0.52],
    fov: 38,
  },
  isometric: {
    pos: [-2.45, 3.22, 6.05],
    target: [0.2, 1.18, -0.32],
    fov: 38,
  },
  front: {
    pos: [0.0, 1.38, 3.05],
    target: [0.0, 1.2, -1.78],
    fov: 48,
  },
  side: {
    pos: [-3.25, 1.65, 0.08],
    target: [1.85, 1.25, -0.18],
    fov: 44,
  },
  top: {
    pos: [0.0, 9.2, 0.01],
    target: [0.0, 0.0, 0.0],
    fov: 38,
  },
  northEastWall: {
    pos: [0.95, 1.48, -0.05],
    target: [1.34, 1.18, -1.76],
    fov: 38,
  },
  northWestWall: {
    pos: [-0.32, 0.92, 0.25],
    target: [-0.95, 0.45, -1.74],
    fov: 40,
  },
  eastWall: {
    pos: [0.15, 2.08, 0.48],
    target: [2.04, 2.26, -0.35],
    fov: 40,
  },
};

function makeLabelSprite(
  text: string,
  subtext: string,
  accentHex: string,
  darkBg = false,
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = darkBg ? 'rgba(16, 23, 34, 0.96)' : 'rgba(255, 255, 255, 0.98)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(6, 6, 408, 100, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(20, 22, 8, 68);

  ctx.fillStyle = darkBg ? '#F8FAFC' : '#0F172A';
  ctx.font = '700 34px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 44, 41);

  ctx.fillStyle = darkBg ? '#E2E8F0' : '#334155';
  ctx.font = '600 24px "Inter", system-ui, sans-serif';
  ctx.fillText(subtext, 44, 78);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.76, 0.203, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function mountKitchenScene(
  container: HTMLElement,
  initialOptions: KitchenSceneOptions = {},
): KitchenSceneController {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 260);

  let opts: Required<
    Pick<
      KitchenSceneOptions,
      | 'compact'
      | 'arCameraMode'
      | 'mode'
      | 'renderQuality'
      | 'showMarkers'
      | 'showPlannedGhost'
      | 'showObservedGeometry'
      | 'showPlannedModelOverlay'
      | 'showWalls'
      | 'showMeasurements'
      | 'ceilingMode'
      | 'explodedAmount'
      | 'selectedId'
    >
  > & {
    viewMode: WorkspaceViewMode;
    useGlbModel: boolean;
    captureTransform: CaptureTransform;
    geometryInspect: GeometryInspectOptions;
    wallMode: WallDisplayMode;
    wallVisibility: KitchenSceneOptions['wallVisibility'];
    wallOverrides: Partial<WallOverrides>;
    layerVisibility: MepLayerVisibility;
    visibleDisciplines: KitchenSceneOptions['visibleDisciplines'];
  } = {
    compact: initialOptions.compact ?? false,
    arCameraMode: initialOptions.arCameraMode ?? false,
    mode: initialOptions.mode ?? 'interior',
    viewMode:
      initialOptions.viewMode ??
      (initialOptions.mode === 'mep' ? 'engineering' : 'reality'),
    useGlbModel: initialOptions.useGlbModel ?? false,
    captureTransform: initialOptions.captureTransform ?? DEFAULT_CAPTURE_TRANSFORM,
    geometryInspect: {
      ...DEFAULT_GEOMETRY_INSPECT,
      ...(initialOptions.geometryInspect ?? {}),
    },
    renderQuality: initialOptions.renderQuality ?? 'performance',
    showMarkers: initialOptions.showMarkers ?? !initialOptions.arCameraMode,
    showPlannedGhost: initialOptions.showPlannedGhost ?? true,
    showObservedGeometry: initialOptions.showObservedGeometry ?? true,
    showPlannedModelOverlay: initialOptions.showPlannedModelOverlay ?? false,
    showWalls: initialOptions.showWalls ?? true,
    showMeasurements: initialOptions.showMeasurements ?? !(initialOptions.compact ?? false),
    wallMode:
      initialOptions.wallMode ?? (initialOptions.showWalls === false ? 'hidden' : 'cutaway'),
    wallVisibility: initialOptions.wallVisibility ?? { ...DEFAULT_WALL_VISIBILITY },
    wallOverrides: initialOptions.wallOverrides ?? {},
    ceilingMode: initialOptions.ceilingMode ?? 'hidden',
    layerVisibility: { ...DEFAULT_MEP_LAYERS, ...(initialOptions.layerVisibility ?? {}) },
    explodedAmount: initialOptions.explodedAmount ?? 0,
    visibleDisciplines: initialOptions.visibleDisciplines,
    selectedId: initialOptions.selectedId ?? null,
  };

  let explicitWallMode = initialOptions.wallMode !== undefined;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.arCameraMode ? '#141722' : '#131620');

  const initialPresetId: ExtendedCameraPresetId =
    initialOptions.initialPreset ?? (opts.compact ? 'perspective' : 'isometric');
  const initialPreset = CAMERA_PRESETS[initialPresetId] ?? CAMERA_PRESETS.perspective;
  // Widen vertical FOV automatically on narrow portrait viewports so the full kitchen width stays framed
  const computeResponsiveFov = (baseFov: number, aspect: number) => {
    if (aspect >= 1) return baseFov;
    const clamped = Math.max(aspect, 0.55);
    return Math.min(62, Math.round(baseFov / Math.pow(clamped, 0.58)));
  };

  let baseTargetFov = opts.arCameraMode ? 50 : initialPreset.fov ?? 38;
  const camera = new THREE.PerspectiveCamera(
    computeResponsiveFov(baseTargetFov, width / height),
    width / height,
    0.05,
    40,
  );
  if (opts.arCameraMode) {
    camera.position.set(-0.72, 1.56, 1.48);
  } else {
    camera.position.set(...initialPreset.pos);
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  const gl = renderer.getContext();
  const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)) : '';
  const isSoftwareGl = /swiftshader|llvmpipe|software|mesa|microsoft basic render|warp|subzero/i.test(
    rendererName,
  );
  const maxAniso = isSoftwareGl ? 0 : Math.min(renderer.capabilities.getMaxAnisotropy(), 2);

  const computePixelRatio = (quality: RenderQuality) => {
    if (isSoftwareGl) return 1;
    const raw = window.devicePixelRatio || 1;
    if (quality === 'performance') return 1;
    // Balanced cap at 1.25x avoids excess HiDPI fill-rate load during orbiting
    return Math.min(raw, opts.compact ? 1.0 : 1.25);
  };

  let currentPixelRatio = computePixelRatio(opts.renderQuality);
  renderer.setPixelRatio(currentPixelRatio);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isSoftwareGl ? 0.94 : 0.9;
  // Use PCFShadowMap (PCFSoftShadowMap was removed in Three.js r182+)
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.enabled = !isSoftwareGl && opts.renderQuality === 'balanced';
  // Static-scene optimization: update shadow map on demand only when visibility/mode changes
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D kitchen site model');
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
  const envTex = envRenderTarget.texture;
  scene.environment = envTex;
  scene.environmentIntensity = opts.arCameraMode ? 0.42 : 0.5;
  roomEnv.dispose();
  pmrem.dispose();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.2;
  controls.minDistance = 0.9;
  controls.maxDistance = 12.5;
  controls.minPolarAngle = 0.01;
  controls.maxPolarAngle = Math.PI * 0.485;
  if (opts.arCameraMode) {
    controls.target.set(0.95, 1.15, -1.65);
  } else {
    controls.target.set(...initialPreset.target);
  }
  controls.update();

  // Balanced architectural lighting rig — rich contrast on light GLB walls & cabinetry (no washout)
  const hemi = new THREE.HemisphereLight('#DCE9F5', '#8E8272', isSoftwareGl ? 0.68 : 0.58);
  hemi.position.set(0, 6, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFEED6', isSoftwareGl ? 1.35 : 1.55);
  keyLight.position.set(-2.9, 5.2, 4.1);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.radius = 2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const sc = 4.0;
    keyLight.shadow.camera.left = -sc;
    keyLight.shadow.camera.right = sc;
    keyLight.shadow.camera.top = sc;
    keyLight.shadow.camera.bottom = -sc;
    keyLight.shadow.bias = -0.0008;
    keyLight.shadow.normalBias = 0.03;
  }
  scene.add(keyLight);

  // Gentle cool fill from East side for clean bevel definition
  const eastFill = new THREE.DirectionalLight('#C8E0F5', 0.36);
  eastFill.position.set(5.5, 2.35, 0.65);
  scene.add(eastFill);

  // Resource tracking
  const trackedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    trackedGeos.push(g);
    return g;
  };
  const trackedMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    trackedMats.push(m);
    return m;
  };

  // Build procedural materials + complete multi-part kitchen model
  const mats = createKitchenMaterials(maxAniso, isSoftwareGl, W, D, H);
  const built = buildKitchenModel(W, D, H, mats, trackGeo);

  scene.add(
    built.architecturalGroup,
    built.cabinetryGroup,
    built.applianceGroup,
    built.stagingPropsGroup,
    built.hvacGroup,
    built.exhaustGroup,
    built.electricalGroup,
    built.plumbingGroup,
    built.drainageGroup,
    built.plannedMarkersGroup,
    built.observedMarkersGroup,
    built.issueMarkersGroup,
  );

  // Optional transparent planned-model wireframe overlay (Field AR mode)
  const plannedModelOverlayGroup = new THREE.Group();
  plannedModelOverlayGroup.name = 'plannedModelOverlayGroup';
  const overlayLineMat = trackMat(
    new THREE.LineBasicMaterial({ color: '#06B6D4', transparent: true, opacity: 0.85 }),
  );
  const overlayFillMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#06B6D4',
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const roomBoxGeo = trackGeo(new THREE.BoxGeometry(W - 0.02, H - 0.02, D - 0.02));
  const roomWire = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(roomBoxGeo)), overlayLineMat);
  roomWire.position.set(0, H / 2, 0);
  plannedModelOverlayGroup.add(roomWire);

  const counterGhostGeo = trackGeo(new THREE.BoxGeometry(3.3, 0.9, 0.62));
  const counterWire = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(counterGhostGeo)),
    overlayLineMat,
  );
  counterWire.position.set(-W / 2 + 2.45, 0.45, -D / 2 + 0.31);
  plannedModelOverlayGroup.add(counterWire);

  const northPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W - 0.04, H - 0.04)), overlayFillMat);
  northPlane.position.set(0, H / 2, -D / 2 + 0.025);
  plannedModelOverlayGroup.add(northPlane);
  scene.add(plannedModelOverlayGroup);

  // SW Origin Axis Triad & Datum Floor Outline
  const measurementsGroup = new THREE.Group();
  measurementsGroup.name = 'measurementsGroup';
  const originSW = roomToWorldCoords({ x: 0, y: 0, z: 0 });
  const axisX = new THREE.Line(
    trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(originSW[0], 0.014, originSW[2]),
      new THREE.Vector3(originSW[0] + 0.95, 0.014, originSW[2]),
    ])),
    trackMat(new THREE.LineBasicMaterial({ color: '#B91C1C' })),
  );
  const axisY = new THREE.Line(
    trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(originSW[0], 0.014, originSW[2]),
      new THREE.Vector3(originSW[0], 0.96, originSW[2]),
    ])),
    trackMat(new THREE.LineBasicMaterial({ color: '#15803D' })),
  );
  const axisZ = new THREE.Line(
    trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(originSW[0], 0.014, originSW[2]),
      new THREE.Vector3(originSW[0], 0.014, originSW[2] - 0.95),
    ])),
    trackMat(new THREE.LineBasicMaterial({ color: '#0E7490' })),
  );
  const swRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.055, 0.095, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#101722', side: THREE.DoubleSide })),
  );
  swRing.rotation.x = -Math.PI / 2;
  swRing.position.set(originSW[0], 0.012, originSW[2]);
  const floorOutline = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(trackGeo(new THREE.PlaneGeometry(W, D)))),
    trackMat(new THREE.LineBasicMaterial({ color: '#64748B', transparent: true, opacity: 0.45 })),
  );
  floorOutline.rotation.x = -Math.PI / 2;
  floorOutline.position.set(0, 0.008, 0);
  measurementsGroup.add(axisX, axisY, axisZ, swRing, floorOutline);
  scene.add(measurementsGroup);

  // Canonical coordinates derived directly from INITIAL_COMPONENTS (single source of truth)
  const e03Comp = INITIAL_COMPONENTS.find((c) => c.id === 'E-03')!;
  const p02Comp = INITIAL_COMPONENTS.find((c) => c.id === 'P-02')!;
  const h01Comp = INITIAL_COMPONENTS.find((c) => c.id === 'H-01')!;
  const e03P = roomToWorldCoords(e03Comp.plannedPosition, W, D);
  const e03O = roomToWorldCoords(e03Comp.observedPosition!, W, D);
  const p02P = roomToWorldCoords(p02Comp.plannedPosition, W, D);
  const p02O = roomToWorldCoords(p02Comp.observedPosition!, W, D);
  const h01P = roomToWorldCoords(h01Comp.plannedPosition, W, D);

  const componentMarkers: Record<
    ComponentId,
    { label: THREE.Sprite; ring: THREE.Mesh; discipline: 'Electrical' | 'Plumbing' | 'HVAC' }
  > = {
    'E-03': {
      label: makeLabelSprite('E-03', '180 mm east (demo)', '#B91C1C', true),
      ring: new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.185, 0.2, 40)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#B91C1C', side: THREE.DoubleSide, transparent: true, opacity: 0.8 })),
      ),
      discipline: 'Electrical',
    },
    'P-02': {
      label: makeLabelSprite('P-02', 'Within tol. (≈22 mm)', '#15803D', false),
      ring: new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.13, 0.142, 36)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#15803D', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })),
      ),
      discipline: 'Plumbing',
    },
    'H-01': {
      label: makeLabelSprite('H-01', 'Inspection needed', '#0E7490', false),
      ring: new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.255, 0.27, 40)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#0E7490', side: THREE.DoubleSide, transparent: true, opacity: 0.82 })),
      ),
      discipline: 'HVAC',
    },
  };

  componentMarkers['E-03'].label.position.set((e03P[0] + e03O[0]) / 2 + 0.06, e03O[1] + 0.34, e03O[2] + 0.22);
  componentMarkers['E-03'].ring.position.set(e03O[0], e03O[1], e03O[2] + 0.088);

  componentMarkers['P-02'].label.position.set(p02O[0] + 0.08, p02O[1] + 0.26, p02O[2] + 0.56);
  componentMarkers['P-02'].ring.position.set(p02O[0], p02O[1], p02O[2] + 0.12);

  componentMarkers['H-01'].label.position.set(h01P[0] - 0.58, h01P[1] + 0.32, h01P[2] - 0.12);
  componentMarkers['H-01'].ring.rotation.y = -Math.PI / 2;
  componentMarkers['H-01'].ring.position.set(h01P[0] - 0.17, h01P[1], h01P[2]);

  const labelsGroup = new THREE.Group();
  labelsGroup.name = 'labelsGroup';
  (['E-03', 'P-02', 'H-01'] as ComponentId[]).forEach((id) => {
    labelsGroup.add(componentMarkers[id].label, componentMarkers[id].ring);
  });
  scene.add(labelsGroup);

  // Build projected AR points helper
  const projVec = new THREE.Vector3();
  const projectWorld = (p: [number, number, number]): ProjectedPoint => {
    projVec.set(p[0], p[1], p[2]).project(camera);
    const visible = projVec.z >= -1 && projVec.z <= 1;
    return {
      xPct: (projVec.x * 0.5 + 0.5) * 100,
      yPct: (-projVec.y * 0.5 + 0.5) * 100,
      visible,
    };
  };

  const emitProjections = () => {
    if (!initialOptions.onProjectPoints) return;
    const anchor = projectWorld([0.05, 0.08, -D / 2 + 0.12]);
    const components = {} as Record<
      ComponentId,
      { planned: ProjectedPoint; observed: ProjectedPoint | null }
    >;
    for (const c of INITIAL_COMPONENTS) {
      components[c.id] = {
        planned: projectWorld(roomToWorldCoords(c.plannedPosition)),
        observed: c.observedPosition ? projectWorld(roomToWorldCoords(c.observedPosition)) : null,
      };
    }
    initialOptions.onProjectPoints({ anchor, components });
  };

  // Visibility & Mode application
  // Shared capture transform root (Reality SplatMesh + Geometry GLB share this exact transform)
  const captureRoot = new THREE.Group();
  captureRoot.name = 'captureRoot';
  scene.add(captureRoot);

  const sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), opts.geometryInspect.sectionCutY);

  const applyCaptureTransform = () => {
    const t = opts.captureTransform;
    captureRoot.position.set(t.translation.x, t.translation.y, t.translation.z);
    const upRotX = getUpAxisRotationXRad(t.upAxis);
    captureRoot.rotation.set(
      upRotX + THREE.MathUtils.degToRad(t.rotationDeg.x),
      THREE.MathUtils.degToRad(t.rotationDeg.y),
      THREE.MathUtils.degToRad(t.rotationDeg.z),
    );
    const s = Math.max(0.01, t.scale || 1);
    captureRoot.scale.set(s, s, s);
  };
  applyCaptureTransform();

  // Geometry View inspection materials & derived helper groups (built lazily on demand)
  const geoSurfaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D5DAE0',
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const geoWireMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#0E7490',
      wireframe: true,
      transparent: true,
      opacity: 0.48,
    }),
  );
  const geoPointMat = trackMat(
    new THREE.PointsMaterial({
      color: '#0E7490',
      size: 0.028,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
    }),
  );

  // Dimension annotation sprites for Geometry View (4.20 × 3.60 × 2.80 m room bounds)
  const makeDimSprite = (text: string): THREE.Sprite => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 56;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(16, 23, 34, 0.88)';
    ctx.beginPath();
    ctx.roundRect(4, 4, 232, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 120, 28);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.68, 0.16, 1);
    sp.renderOrder = 9;
    return sp;
  };
  const dimGroup = new THREE.Group();
  dimGroup.name = 'geometryDimensionsGroup';
  const dimX = makeDimSprite(`${W.toFixed(2)} m (X east)`);
  dimX.position.set(0.2, 0.16, D / 2 - 0.18);
  const dimZ = makeDimSprite(`${D.toFixed(2)} m (Z north)`);
  dimZ.position.set(-W / 2 + 0.58, 0.16, 0.45);
  const dimY = makeDimSprite(`${H.toFixed(2)} m (Y up)`);
  dimY.position.set(-W / 2 + 0.65, H - 0.35, -D / 2 + 0.25);
  dimGroup.add(dimX, dimZ, dimY);
  scene.add(dimGroup);

  // Lazy-loaded GLB primary environment + optional future Spark Splat state
  let sparkRenderer: { dispose?: () => void } | null = null;
  let splatMesh: THREE.Object3D & { dispose?: () => void } | null = null;
  let glbRoot: THREE.Object3D | null = null;
  let glbAutoFitGroup: THREE.Group | null = null;
  let glbCeilingCap: THREE.Mesh | null = null;
  let glbFittedSizeM: { x: number; y: number; z: number } | null = null;
  const glbMatRecords: Array<{
    mat: THREE.MeshStandardMaterial;
    origTransparent: boolean;
    origOpacity: number;
    origDepthWrite: boolean;
    origSide: THREE.Side;
  }> = [];
  let glbWireGroup: THREE.Group | null = null;
  let glbPointCloud: THREE.Points | null = null;
  let procPointCloud: THREE.Points | null = null;
  let procWireGroup: THREE.Group | null = null;

  // Clipping planes for wall cutaway on single-mesh GLB imports
  const northCutPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), D / 2 - 0.22);
  const southCutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), D / 2 - 0.22);
  const eastCutPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), W / 2 - 0.22);
  const westCutPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), W / 2 - 0.22);

  let realityState: AssetLoadState = 'idle';
  let realityMessage = 'Optional Gaussian Splat not supplied — using sample GLB interior';
  let realityProgressPct: number | null = null;
  let hasRealSplat = false;
  let geometryState: AssetLoadState = 'idle';
  let geometryMessage = 'Loading sample kitchen GLB...';

  const emitAssetStatus = () => {
    if (!initialOptions.onAssetStatus) return;
    initialOptions.onAssetStatus({
      realityState,
      realityMessage,
      realityProgressPct,
      hasRealSplat,
      geometryState,
      geometryMessage,
      geometryLoaded: geometryState === 'loaded',
      geometrySizeM: glbFittedSizeM,
      usingRealityFallback: !hasRealSplat,
      usingGeometryFallback: geometryState !== 'loaded',
    });
  };

  // Sample vertex positions from a hierarchy into a lightweight THREE.Points cloud (max 12k pts)
  // Computes matrices relative to `root` so nested GLB nodes stay aligned under captureRoot transforms.
  const buildPointCloudFromRoot = (root: THREE.Object3D, maxPts = 10000): THREE.Points => {
    const samples: number[] = [];
    const tmpV = new THREE.Vector3();
    const rootInv = new THREE.Matrix4();
    const relMat = new THREE.Matrix4();
    root.updateMatrixWorld(true);
    rootInv.copy(root.matrixWorld).invert();
    let totalVerts = 0;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry?.attributes?.position) {
        totalVerts += obj.geometry.attributes.position.count;
      }
    });
    const stride = Math.max(1, Math.floor(totalVerts / maxPts));
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.geometry?.attributes?.position) return;
      if (obj.userData?.componentId) return;
      relMat.multiplyMatrices(rootInv, obj.matrixWorld);
      const pos = obj.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += stride) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(relMat);
        samples.push(tmpV.x, tmpV.y, tmpV.z);
      }
    });
    const ptGeo = trackGeo(new THREE.BufferGeometry());
    ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(samples, 3));
    return new THREE.Points(ptGeo, geoPointMat);
  };

  // Build wireframe mirror helper relative to an optional ancestor (avoids double-applying captureRoot transform)
  const buildWireframeOverlay = (roots: THREE.Object3D[], relativeTo?: THREE.Object3D): THREE.Group => {
    const wg = new THREE.Group();
    const inv = new THREE.Matrix4();
    const relMat = new THREE.Matrix4();
    if (relativeTo) {
      relativeTo.updateMatrixWorld(true);
      inv.copy(relativeTo.matrixWorld).invert();
    }
    roots.forEach((root) => {
      root.updateMatrixWorld(true);
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
        if (obj.userData?.componentId) return;
        if (Array.isArray(obj.material) && obj.material.includes(mats.windowGlass)) return;
        const wm = new THREE.Mesh(obj.geometry, geoWireMat);
        if (relativeTo) {
          relMat.multiplyMatrices(inv, obj.matrixWorld);
          wm.applyMatrix4(relMat);
        } else {
          wm.applyMatrix4(obj.matrixWorld);
        }
        wg.add(wm);
      });
    });
    return wg;
  };

  const ensureRealitySplatLoaded = async () => {
    if (realityState !== 'idle') return;
    realityState = 'checking';
    realityMessage = `Checking ${CAPTURE_ASSETS.realitySplatUrl}...`;
    emitAssetStatus();

    const exists = await probeAssetAvailable(CAPTURE_ASSETS.realitySplatUrl);
    if (destroyed) return;
    if (!exists) {
      hasRealSplat = false;
      realityState = 'missing';
      realityMessage = 'No Gaussian Splat supplied — using sample 3D kitchen GLB';
      emitAssetStatus();
      applyVisibilityAndMode();
      requestRender();
      return;
    }
    hasRealSplat = true;

    realityState = 'loading';
    realityMessage = 'Loading Spark Gaussian Splat...';
    realityProgressPct = 0;
    emitAssetStatus();

    try {
      const sparkMod = await import('@sparkjsdev/spark');
      if (destroyed) return;
      const sr = new sparkMod.SparkRenderer({
        renderer,
        onDirty: () => requestRender(),
      });
      sparkRenderer = sr;
      scene.add(sr);

      let markedLoaded = false;
      const finalizeLoaded = () => {
        if (destroyed || markedLoaded) return;
        markedLoaded = true;
        realityState = 'loaded';
        realityProgressPct = 100;
        realityMessage = 'Pre-captured Polycam Gaussian Splat loaded';
        emitAssetStatus();
        applyVisibilityAndMode();
        requestRender();
      };

      const sm = new sparkMod.SplatMesh({
        url: CAPTURE_ASSETS.realitySplatUrl,
        lod: true,
        onProgress: (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            realityProgressPct = Math.round((ev.loaded / ev.total) * 100);
            realityMessage = `Loading Gaussian Splat (${realityProgressPct}%)`;
            emitAssetStatus();
          }
        },
        onLoad: finalizeLoaded,
      });
      splatMesh = sm;
      captureRoot.add(sm);
      await sm.initialized;
      finalizeLoaded();
    } catch (err) {
      if (destroyed) return;
      realityState = 'error';
      realityMessage = `Splat load failed (${err instanceof Error ? err.message : 'unknown'}) — procedural fallback active`;
      emitAssetStatus();
      applyVisibilityAndMode();
      requestRender();
    }
  };

  const ensureGeometryGlbLoaded = async () => {
    if (geometryState !== 'idle') return;
    geometryState = 'checking';
    geometryMessage = `Checking ${CAPTURE_ASSETS.geometryMeshUrl}...`;
    emitAssetStatus();

    const exists = await probeAssetAvailable(CAPTURE_ASSETS.geometryMeshUrl);
    if (destroyed) return;
    if (!exists) {
      geometryState = 'missing';
      geometryMessage = `Missing ${CAPTURE_ASSETS.geometryMeshUrl} — showing procedural fallback`;
      emitAssetStatus();
      applyVisibilityAndMode();
      requestRender();
      return;
    }

    geometryState = 'loading';
    geometryMessage = 'Loading sample kitchen GLB...';
    emitAssetStatus();

    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      if (destroyed) return;
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(CAPTURE_ASSETS.geometryMeshUrl);
      if (destroyed) return;
      glbRoot = gltf.scene;

      // The supplied modular-kitchen-interior.glb is an L-shaped cutaway diorama whose
      // back walls sit on -X (short) and -Z (long). Rotating -90° around Y maps:
      //   -X wall -> North (-Z, facing +Z South toward camera)
      //   -Z wall -> East  (+X, facing -X West toward camera)
      // so the open tiled floor faces SW right into the default camera & matches room aspect!
      glbRoot.rotation.y = -Math.PI / 2;
      glbRoot.updateMatrixWorld(true);

      const rawBox = new THREE.Box3().setFromObject(glbRoot);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);
      const fitScale =
        rawSize.x > 0 && rawSize.y > 0 && rawSize.z > 0
          ? Math.min(W / rawSize.x, H / rawSize.y, D / rawSize.z)
          : 1;

      glbAutoFitGroup = new THREE.Group();
      glbAutoFitGroup.name = 'glbAutoFitGroup';
      // Seat floor at Y = 0 and hug the canonical North-East corner (+W/2, -D/2) so
      // canonical wall markers (E-03/P-02 on North wall, H-01 on East wall) stay flush!
      glbRoot.scale.setScalar(fitScale);
      glbRoot.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(glbRoot);
      glbRoot.position.set(
        W / 2 - scaledBox.max.x,
        -scaledBox.min.y,
        -D / 2 - scaledBox.min.z,
      );
      glbAutoFitGroup.add(glbRoot);
      glbAutoFitGroup.updateMatrixWorld(true);

      const fittedBox = new THREE.Box3().setFromObject(glbAutoFitGroup);
      const fittedSize = new THREE.Vector3();
      fittedBox.getSize(fittedSize);
      glbFittedSizeM = {
        x: Number(fittedSize.x.toFixed(2)),
        y: Number(fittedSize.y.toFixed(2)),
        z: Number(fittedSize.z.toFixed(2)),
      };

      // Compute cutaway clip planes from the ACTUAL fitted GLB bounds (with generous slice depth so hiding a wall visibly opens it)
      northCutPlane.constant = -fittedBox.min.z - 0.45;
      southCutPlane.constant = fittedBox.max.z - 0.45;
      eastCutPlane.constant = fittedBox.max.x - 0.45;
      westCutPlane.constant = -fittedBox.min.x - 0.45;

      // Subtle architectural ceiling cap mesh toggled by Ceiling Display (never decapitates GLB walls!)
      if (!glbCeilingCap) {
        const capGeo = trackGeo(new THREE.BoxGeometry(fittedSize.x, 0.06, fittedSize.z));
        const capCenter = new THREE.Vector3();
        fittedBox.getCenter(capCenter);
        glbCeilingCap = new THREE.Mesh(capGeo, mats.ceilingMat);
        glbCeilingCap.position.set(capCenter.x, fittedBox.max.y + 0.03, capCenter.z);
        glbCeilingCap.receiveShadow = true;
        glbCeilingCap.visible = false;
        captureRoot.add(glbCeilingCap);
      }

      glbMatRecords.length = 0;
      glbRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.receiveShadow = true;
          obj.castShadow = !isSoftwareGl;
          if (obj.geometry) trackGeo(obj.geometry);
          const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
          matsArr.forEach((m) => {
            if (m instanceof THREE.MeshStandardMaterial) {
              m.envMapIntensity = 0.55;
              // Force FrontSide on opaque GLB walls so orbiting behind the room never hits a flat grey slab
              m.side = THREE.FrontSide;
              if (m.map) m.map.anisotropy = maxAniso;
              if (m.normalMap) m.normalMap.anisotropy = maxAniso;
              if (m.roughnessMap) m.roughnessMap.anisotropy = maxAniso;
              glbMatRecords.push({
                mat: m,
                origTransparent: m.transparent,
                origOpacity: m.opacity,
                origDepthWrite: m.depthWrite,
                origSide: THREE.FrontSide,
              });
            }
          });
        }
      });

      captureRoot.add(glbAutoFitGroup);
      glbWireGroup = buildWireframeOverlay([glbAutoFitGroup], captureRoot);
      glbWireGroup.visible = false;
      captureRoot.add(glbWireGroup);
      glbPointCloud = buildPointCloudFromRoot(glbAutoFitGroup, 14000);
      glbPointCloud.visible = false;
      captureRoot.add(glbPointCloud);
      geometryState = 'loaded';
      geometryMessage = `Sample 3D kitchen GLB loaded (${glbFittedSizeM.x.toFixed(2)}×${glbFittedSizeM.z.toFixed(2)}×${glbFittedSizeM.y.toFixed(2)} m fitted)`;
      emitAssetStatus();
      applyVisibilityAndMode();
      requestRender();
    } catch (err) {
      if (destroyed) return;
      geometryState = 'error';
      geometryMessage = `GLB load failed (${err instanceof Error ? err.message : 'unknown'}) — procedural fallback active`;
      emitAssetStatus();
      applyVisibilityAndMode();
      requestRender();
    }
  };

  const applyClipPlanes = (planes: THREE.Plane[]) => {
    const enabled = planes.length > 0;
    renderer.localClippingEnabled = enabled;
    const applyToMat = (m: THREE.Material | THREE.Material[]) => {
      if (Array.isArray(m)) m.forEach((sub) => (sub.clippingPlanes = planes));
      else m.clippingPlanes = planes;
    };
    built.wallSolidMeshes.forEach(({ mesh, original }) => {
      applyToMat(mesh.material);
      applyToMat(original);
    });
    built.cabinetSolidMeshes.forEach(({ mesh, original }) => {
      applyToMat(mesh.material);
      applyToMat(original);
    });
    built.applianceSolidMeshes.forEach(({ mesh, original }) => {
      applyToMat(mesh.material);
      applyToMat(original);
    });
    applyToMat(geoSurfaceMat);
    applyToMat(geoWireMat);
    glbMatRecords.forEach(({ mat }) => {
      mat.clippingPlanes = planes;
    });
  };

  const applyVisibilityAndMode = () => {
    const viewMode = opts.viewMode;
    const isReality = viewMode === 'reality';
    const isGeometry = viewMode === 'geometry';
    const isEngineering = viewMode === 'engineering' || opts.mode === 'mep';
    const isMep = isEngineering && !isReality && !isGeometry;
    const hasLoadedSplat = hasRealSplat && realityState === 'loaded' && splatMesh !== null;
    const hasLoadedGlb = opts.useGlbModel && geometryState === 'loaded' && glbAutoFitGroup !== null;
    const gInspect = opts.geometryInspect;
    const layers = opts.layerVisibility;
    const disc = opts.visibleDisciplines;

    const discElec = disc ? disc.Electrical : true;
    const discPlumb = disc ? disc.Plumbing : true;
    const discHvac = disc ? disc.HVAC : true;

    // Only fetch optional GLB / Spark assets when the user switches to Imported GLB mode.
    // Default Architectural model renders instantaneously with zero 404 probes or heavy shader cost.
    if (!opts.compact && opts.useGlbModel) {
      if (geometryState === 'idle') void ensureGeometryGlbLoaded();
      if (isReality && realityState === 'idle') void ensureRealitySplatLoaded();
    }

    // Resolve wall/ceiling display state first (shared between GLB clipping planes & procedural fallback)
    const wm: WallDisplayMode = opts.wallMode;
    const wVis = opts.wallVisibility ?? DEFAULT_WALL_VISIBILITY;
    const wOver = opts.wallOverrides ?? {};

    const resolveWallState = (w: 'north' | 'east' | 'south' | 'west'): WallOverrideMode => {
      if (wOver[w]) return wOver[w]!;
      if (wm === 'hidden') return 'hidden';
      if (wm === 'cutaway') {
        return w === 'north' || w === 'east' ? 'solid' : 'hidden';
      }
      if (!wVis[w]) return 'hidden';
      return wm === 'translucent' ? 'translucent' : 'solid';
    };

    const wallStates: Record<'north' | 'east' | 'south' | 'west', WallOverrideMode> = {
      north: resolveWallState('north'),
      east: resolveWallState('east'),
      south: resolveWallState('south'),
      west: resolveWallState('west'),
    };

    // Build active GPU clip planes for GLB cutaway + explicit wall-hide + Y section cut.
    // Note: The supplied GLB is already an open cutaway diorama (no ceiling, open S/W sides),
    // so we NEVER slice off walls in default 'cutaway' mode — only when explicitly overridden or hidden!
    const activePlanes: THREE.Plane[] = [];
    if (isGeometry && gInspect.sectionCutEnabled) {
      sectionPlane.constant = gInspect.sectionCutY;
      activePlanes.push(sectionPlane);
    }
    if (hasLoadedGlb && !(isReality && hasLoadedSplat)) {
      const explicitWallHide = (w: 'north' | 'east' | 'south' | 'west') =>
        wOver[w] === 'hidden' || (wm === 'all' && !wVis[w]);
      if (explicitWallHide('north')) activePlanes.push(northCutPlane);
      if (explicitWallHide('south')) activePlanes.push(southCutPlane);
      if (explicitWallHide('east')) activePlanes.push(eastCutPlane);
      if (explicitWallHide('west')) activePlanes.push(westCutPlane);
    }
    applyClipPlanes(activePlanes);

    // Toggle GLB architectural ceiling cap cleanly without slicing wall tops
    if (glbCeilingCap) {
      const showCap =
        hasLoadedGlb &&
        !(isReality && hasLoadedSplat) &&
        layers.architecture &&
        opts.ceilingMode !== 'hidden';
      glbCeilingCap.visible = showCap;
      glbCeilingCap.material =
        opts.ceilingMode === 'transparent' ? mats.ceilingTranslucent : mats.ceilingMat;
    }

    // Toggle real GLB / optional Splat layers
    if (splatMesh) {
      splatMesh.visible = isReality && hasLoadedSplat;
    }
    if (sparkRenderer && sparkRenderer instanceof THREE.Object3D) {
      sparkRenderer.visible = isReality && hasLoadedSplat;
    }
    if (glbAutoFitGroup) {
      const showGlb =
        hasLoadedGlb &&
        !(isReality && hasLoadedSplat) &&
        wm !== 'hidden' &&
        ((isReality && layers.architecture) ||
          (isGeometry && gInspect.showSurface) ||
          (isEngineering && layers.architecture));
      glbAutoFitGroup.visible = showGlb;

      // Adjust GLB opacity cleanly for Engineering cutaway / translucent walls / ceiling transparent
      const anyWallTranslucent =
        wm === 'translucent' ||
        wOver.north === 'translucent' ||
        wOver.east === 'translucent' ||
        wOver.south === 'translucent' ||
        wOver.west === 'translucent';
      const wantTranslucent = isMep || anyWallTranslucent;
      const targetOpacity = isMep
        ? THREE.MathUtils.clamp(gInspect.glbOpacity ?? 0.38, 0.1, 1.0)
        : anyWallTranslucent
          ? 0.42
          : 1.0;

      glbMatRecords.forEach((rec) => {
        const nextTransparent = wantTranslucent && targetOpacity < 0.99 ? true : rec.origTransparent;
        const nextOpacity = wantTranslucent && targetOpacity < 0.99 ? targetOpacity : rec.origOpacity;
        const nextDepthWrite = wantTranslucent && targetOpacity < 0.99 ? false : rec.origDepthWrite;
        const nextSide = wantTranslucent && targetOpacity < 0.99 ? THREE.DoubleSide : rec.origSide;
        const shaderKeyChanged =
          rec.mat.transparent !== nextTransparent || rec.mat.side !== nextSide;
        rec.mat.transparent = nextTransparent;
        rec.mat.opacity = nextOpacity;
        rec.mat.depthWrite = nextDepthWrite;
        rec.mat.side = nextSide;
        if (shaderKeyChanged) rec.mat.needsUpdate = true;
      });
    }
    if (glbWireGroup) {
      glbWireGroup.visible = hasLoadedGlb && isGeometry && gInspect.showWireframe;
    }
    if (glbPointCloud) {
      glbPointCloud.visible = hasLoadedGlb && isGeometry && gInspect.showPointCloud;
    }

    // Build procedural Geometry View overlays lazily only if GLB is unavailable
    if (isGeometry && !hasLoadedGlb && (gInspect.showWireframe || gInspect.showPointCloud)) {
      if (gInspect.showWireframe && !procWireGroup) {
        procWireGroup = buildWireframeOverlay([built.architecturalGroup, built.cabinetryGroup]);
        scene.add(procWireGroup);
      }
      if (gInspect.showPointCloud && !procPointCloud) {
        procPointCloud = buildPointCloudFromRoot(built.architecturalGroup, 9000);
        scene.add(procPointCloud);
      }
    }
    if (procWireGroup) {
      procWireGroup.visible = isGeometry && !hasLoadedGlb && gInspect.showWireframe;
    }
    if (procPointCloud) {
      procPointCloud.visible = isGeometry && !hasLoadedGlb && gInspect.showPointCloud;
    }

    // Dimension annotations in Geometry View
    dimGroup.visible = isGeometry && gInspect.showDimensions && !opts.compact && !opts.arCameraMode;

    // 1. Primitive Procedural Architecture (HIDDEN whenever primary GLB or Splat is loaded!)
    const showProceduralArch =
      layers.architecture &&
      !hasLoadedGlb &&
      !(isReality && hasLoadedSplat) &&
      !(isGeometry && !gInspect.showSurface);
    built.architecturalGroup.visible = showProceduralArch;

    (['north', 'east', 'south', 'west'] as const).forEach((w) => {
      built.walls[w].visible = wallStates[w] !== 'hidden';
    });

    built.wallSolidMeshes.forEach(({ mesh, wall, original }) => {
      if (isGeometry && !hasLoadedGlb) {
        mesh.material = wallStates[wall] === 'translucent' ? mats.wallTranslucent : geoSurfaceMat;
      } else {
        mesh.material = wallStates[wall] === 'translucent' ? mats.wallTranslucent : original;
      }
    });

    // 2. Procedural Ceiling
    if (opts.ceilingMode === 'hidden' || !showProceduralArch) {
      built.ceilingGroup.visible = false;
    } else {
      built.ceilingGroup.visible = true;
      built.ceilingSolidMeshes.forEach(({ mesh, original }) => {
        mesh.material =
          opts.ceilingMode === 'transparent' ? mats.ceilingTranslucent : original;
      });
    }

    // 3. Primitive Procedural Cabinetry/Appliances (HIDDEN whenever primary GLB or Splat is loaded!)
    const showProceduralCab =
      layers.cabinetry &&
      !hasLoadedGlb &&
      !(isReality && hasLoadedSplat) &&
      !(isGeometry && !gInspect.showSurface);
    built.cabinetryGroup.visible = showProceduralCab;
    built.applianceGroup.visible = showProceduralCab;
    built.stagingPropsGroup.visible = showProceduralCab && !isMep && !isGeometry;
    built.cabinetSolidMeshes.forEach(({ mesh, original }) => {
      mesh.material = isMep ? mats.cabinetGhostMat : isGeometry ? geoSurfaceMat : original;
    });
    built.applianceSolidMeshes.forEach(({ mesh, original }) => {
      mesh.material = isMep ? mats.cabinetGhostMat : isGeometry ? geoSurfaceMat : original;
    });

    // Keep South wall light switch strictly synced to South wall visibility (never float in mid-air!)
    built.southSwitchMesh.visible = built.walls.south.visible && isMep && layers.electrical && discElec;

    // Show E-03 vertical planned conduit only in Engineering mode so upper cabinet looks clean in Reality/Geometry
    if (built.e03PlannedConduit) {
      built.e03PlannedConduit.visible = isMep;
    }

    // Update backdrop per mode (sleek WorldLabs obsidian spatial studio)
    if (!opts.arCameraMode) {
      const bg = isReality ? '#131620' : isGeometry ? '#0F131C' : '#0B0E16';
      (scene.background as THREE.Color).set(bg);
    }

    // Recompute static shadow map only when geometry/visibility changes
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }

    // 4. Internal MEP 3D geometry groups
    built.hvacGroup.visible = isMep && layers.hvac && discHvac;
    built.exhaustGroup.visible = isMep && layers.exhaust && discHvac;
    built.electricalGroup.visible = isMep && layers.electrical && discElec;
    built.plumbingGroup.visible = isMep && layers.waterSupply && discPlumb;
    built.drainageGroup.visible = isMep && layers.drainage && discPlumb;

    // 5. Canonical Markers
    const showPlanned =
      (opts.showPlannedGhost || isMep) &&
      layers.plannedMarkers &&
      !opts.arCameraMode &&
      !isGeometry;
    const showObserved =
      opts.showObservedGeometry && layers.observedMarkers && !opts.arCameraMode && !isGeometry;
    const showIssues = layers.issueMarkers && !opts.arCameraMode && !opts.compact && !isGeometry;

    built.plannedMarkersGroup.visible =
      opts.arCameraMode ? opts.showPlannedGhost : showPlanned;
    built.observedMarkersGroup.visible =
      opts.arCameraMode ? opts.showObservedGeometry : showObserved;
    built.issueMarkersGroup.visible = showIssues;

    plannedModelOverlayGroup.visible = opts.showPlannedModelOverlay;
    measurementsGroup.visible =
      opts.showMeasurements || (isGeometry && gInspect.showDimensions && !opts.compact);

    // Floating 3D text sprites only when explicitly requested (HTML projected pins replace them in 3D Site Model)
    const showLabels = opts.showMarkers && !isGeometry;
    const showRings = !isGeometry && !opts.arCameraMode && layers.issueMarkers;
    labelsGroup.visible = showLabels || showRings;
    (['E-03', 'P-02', 'H-01'] as ComponentId[]).forEach((id) => {
      const m = componentMarkers[id];
      const activeDisc = disc ? disc[m.discipline] : true;
      const isSelected = opts.selectedId === id;
      m.label.visible = showLabels && activeDisc && (!opts.compact || isSelected);
      m.ring.visible = showRings && activeDisc && isSelected;
      const ringMat = m.ring.material as THREE.MeshBasicMaterial;
      ringMat.opacity = isSelected ? 0.96 : 0.45;
      m.ring.scale.setScalar(isSelected ? 1.08 : 0.92);
    });
  };

  // Explosion offsets
  let currentExplode = opts.explodedAmount;
  let targetExplode = opts.explodedAmount;

  const applyExplode = (e: number) => {
    built.hvacGroup.position.set(0, e * 0.36, 0);
    built.exhaustGroup.position.set(e * 0.14, e * 0.2, 0);
    built.electricalGroup.position.set(0, e * 0.1, e * 0.42);
    built.plumbingGroup.position.set(0, -e * 0.04, e * 0.32);
    built.drainageGroup.position.set(0, -e * 0.08, e * 0.56);
  };

  applyVisibilityAndMode();
  applyExplode(currentExplode);

  // Camera transition state & on-demand coalesced renderer
  let camAnimTarget: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
    fov: number;
  } | null = null;
  let rafId = 0;
  let resizeRaf = 0;
  let destroyed = false;
  let lastFrameMs = 0;
  let isTabHidden = typeof document !== 'undefined' ? document.hidden : false;
  let isInViewport = true;
  let needsRenderWhilePaused = false;

  // Avoid mid-drag renderer.setSize() calls — backbuffer reallocation causes visible GPU stalls on laptops.
  const resizeForRenderRatio = () => {
    renderer.setSize(
      Math.max(container.clientWidth, 220),
      Math.max(container.clientHeight, 200),
      false,
    );
  };
  const stopAnimOnPointer = () => {
    camAnimTarget = null;
    const dragPixelRatio = Math.min(currentPixelRatio, 0.75);
    if (renderer.getPixelRatio() !== dragPixelRatio) {
      renderer.setPixelRatio(dragPixelRatio);
      renderer.shadowMap.enabled = false;
      resizeForRenderRatio();
    }
  };
  const onControlsEnd = () => {
    if (renderer.getPixelRatio() === currentPixelRatio) return;
    renderer.setPixelRatio(currentPixelRatio);
    renderer.shadowMap.enabled = !isSoftwareGl && opts.renderQuality === 'balanced';
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
    resizeForRenderRatio();
    requestRender();
  };
  controls.addEventListener('start', stopAnimOnPointer);
  controls.addEventListener('end', onControlsEnd);

  const renderFrame = (now = performance.now()) => {
    rafId = 0;
    if (destroyed) return;
    if (isTabHidden || !isInViewport) {
      needsRenderWhilePaused = true;
      return;
    }
    needsRenderWhilePaused = false;
    const dt = lastFrameMs ? Math.min((now - lastFrameMs) / 1000, 0.05) : 0.016;
    lastFrameMs = now;

    let keepGoing = false;

    if (camAnimTarget) {
      if (isSoftwareGl) {
        camera.position.copy(camAnimTarget.pos);
        controls.target.copy(camAnimTarget.target);
        camera.fov = camAnimTarget.fov;
        camera.updateProjectionMatrix();
        camAnimTarget = null;
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camAnimTarget.pos.x, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camAnimTarget.pos.y, 7, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camAnimTarget.pos.z, 7, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camAnimTarget.target.x, 7, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camAnimTarget.target.y, 7, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camAnimTarget.target.z, 7, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, camAnimTarget.fov, 7, dt);
        camera.updateProjectionMatrix();
        if (
          camera.position.distanceTo(camAnimTarget.pos) < 0.01 &&
          controls.target.distanceTo(camAnimTarget.target) < 0.01
        ) {
          camera.position.copy(camAnimTarget.pos);
          controls.target.copy(camAnimTarget.target);
          camera.fov = camAnimTarget.fov;
          camera.updateProjectionMatrix();
          camAnimTarget = null;
        } else {
          keepGoing = true;
        }
      }
    }

    if (Math.abs(currentExplode - targetExplode) > 0.002) {
      if (isSoftwareGl) {
        currentExplode = targetExplode;
      } else {
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 9, dt);
        keepGoing = true;
      }
      applyExplode(currentExplode);
    }

    const dampingChanged = controls.update();
    if (dampingChanged && controls.enableDamping) keepGoing = true;

    // Keep 3D sprite labels crisp & proportional at EVERY zoom distance (no giant close-up badges!)
    (['E-03', 'P-02', 'H-01'] as ComponentId[]).forEach((id) => {
      const m = componentMarkers[id];
      const dist = camera.position.distanceTo(m.label.position);
      const wScale = THREE.MathUtils.clamp(dist * 0.095, 0.16, 0.72);
      m.label.scale.set(wScale, wScale * (112 / 420), 1);
    });

    renderer.render(scene, camera);
    emitProjections();

    if (keepGoing && !destroyed) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const requestRender = () => {
    if (destroyed || rafId) return;
    if (isTabHidden || !isInViewport) {
      needsRenderWhilePaused = true;
      return;
    }
    rafId = requestAnimationFrame(renderFrame);
  };

  controls.addEventListener('change', requestRender);

  // Pause rendering when browser tab is hidden
  const onVisibilityChange = () => {
    isTabHidden = document.hidden;
    if (!isTabHidden && isInViewport && needsRenderWhilePaused) {
      requestRender();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Pause rendering when 3D viewport is scrolled out of view
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            isInViewport = visible;
            if (visible && !isTabHidden && needsRenderWhilePaused) {
              requestRender();
            }
          },
          { threshold: 0.01 },
        )
      : null;
  io?.observe(container);

  // Raycasting click selection
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPt = { x: 0, y: 0 };

  const onPointerDown = (e: PointerEvent) => {
    downPt = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!initialOptions.onSelectComponent) return;
    if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const activeHits = built.hitMeshes.filter((m) => {
      let cur: THREE.Object3D | null = m;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    const hits = raycaster.intersectObjects(activeHits, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.componentId as ComponentId | undefined;
      if (id) initialOptions.onSelectComponent(id);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // ResizeObserver with rAF deferral to prevent loop notification warnings
  const ro = new ResizeObserver((entries) => {
    if (destroyed) return;
    const rect = entries[0]?.contentRect;
    if (!rect) return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (destroyed) return;
      const nw = Math.max(Math.round(rect.width), 220);
      const nh = Math.max(Math.round(rect.height), 200);
      camera.aspect = nw / nh;
      camera.fov = computeResponsiveFov(baseTargetFov, camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      requestRender();
    });
  });
  ro.observe(container);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  // Initial draw
  requestRender();

  const setPreset = (preset: ExtendedCameraPresetId) => {
    const p = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.isometric;
    baseTargetFov = p.fov ?? 38;
    camAnimTarget = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
      fov: computeResponsiveFov(baseTargetFov, camera.aspect),
    };
    requestRender();
  };

  return {
    setPreset,
    fitToModel() {
      setPreset('isometric');
    },
    setOptions(next) {
      if (next.mode !== undefined) opts.mode = next.mode;
      if (next.viewMode !== undefined) {
        opts.viewMode = next.viewMode;
        opts.mode = next.viewMode === 'engineering' ? 'mep' : 'interior';
      }
      if (next.useGlbModel !== undefined) opts.useGlbModel = next.useGlbModel;
      if (next.captureTransform !== undefined) {
        opts.captureTransform = next.captureTransform;
        applyCaptureTransform();
      }
      if (next.geometryInspect !== undefined) {
        opts.geometryInspect = { ...opts.geometryInspect, ...next.geometryInspect };
      }
      if (next.showMarkers !== undefined) opts.showMarkers = next.showMarkers;
      if (next.showPlannedGhost !== undefined) opts.showPlannedGhost = next.showPlannedGhost;
      if (next.showObservedGeometry !== undefined)
        opts.showObservedGeometry = next.showObservedGeometry;
      if (next.showPlannedModelOverlay !== undefined)
        opts.showPlannedModelOverlay = next.showPlannedModelOverlay;
      if (next.showWalls !== undefined) {
        opts.showWalls = next.showWalls;
        if (!explicitWallMode && next.wallMode === undefined) {
          opts.wallMode = next.showWalls ? 'cutaway' : 'hidden';
        }
      }
      if (next.wallMode !== undefined) {
        explicitWallMode = true;
        opts.wallMode = next.wallMode;
      }
      if (next.renderQuality !== undefined && next.renderQuality !== opts.renderQuality) {
        opts.renderQuality = next.renderQuality;
        currentPixelRatio = computePixelRatio(opts.renderQuality);
        renderer.setPixelRatio(currentPixelRatio);
        renderer.shadowMap.enabled = !isSoftwareGl && opts.renderQuality === 'balanced';
        renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
        renderer.setSize(
          Math.max(container.clientWidth, 220),
          Math.max(container.clientHeight, 200),
          false,
        );
      }
      if (next.wallVisibility !== undefined) opts.wallVisibility = next.wallVisibility;
      if (next.wallOverrides !== undefined) opts.wallOverrides = next.wallOverrides;
      if (next.ceilingMode !== undefined) opts.ceilingMode = next.ceilingMode;
      if (next.layerVisibility !== undefined) {
        opts.layerVisibility = { ...opts.layerVisibility, ...next.layerVisibility };
      }
      if (next.explodedAmount !== undefined) {
        opts.explodedAmount = Math.max(0, Math.min(1, next.explodedAmount));
        targetExplode = opts.explodedAmount;
      }
      if (next.showMeasurements !== undefined) opts.showMeasurements = next.showMeasurements;
      if (next.visibleDisciplines !== undefined)
        opts.visibleDisciplines = next.visibleDisciplines;
      if (next.selectedId !== undefined) opts.selectedId = next.selectedId;

      applyVisibilityAndMode();
      requestRender();
    },
    resetView() {
      if (opts.arCameraMode) {
        baseTargetFov = 50;
        camAnimTarget = {
          pos: new THREE.Vector3(-0.72, 1.56, 1.48),
          target: new THREE.Vector3(0.95, 1.15, -1.65),
          fov: computeResponsiveFov(baseTargetFov, camera.aspect),
        };
        requestRender();
      } else {
        setPreset('perspective');
      }
    },
    getStats() {
      return {
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        pixelRatio: currentPixelRatio,
        quality: opts.renderQuality,
        shadowsEnabled: renderer.shadowMap.enabled,
        isSoftwareGl,
      };
    },
    dispose() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.removeEventListener('start', stopAnimOnPointer);
      controls.removeEventListener('end', onControlsEnd);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();

      // Dispose sprite textures & materials
      (['E-03', 'P-02', 'H-01'] as ComponentId[]).forEach((id) => {
        const sm = componentMarkers[id].label.material;
        if (sm.map) sm.map.dispose();
        sm.dispose();
      });
      [dimX, dimZ, dimY].forEach((sp) => {
        if (sp.material.map) sp.material.map.dispose();
        sp.material.dispose();
      });

      // Dispose lazy Spark / SplatMesh / GLB resources if loaded
      if (splatMesh) {
        captureRoot.remove(splatMesh);
        splatMesh.dispose?.();
        splatMesh = null;
      }
      if (sparkRenderer) {
        if (sparkRenderer instanceof THREE.Object3D) scene.remove(sparkRenderer);
        sparkRenderer.dispose?.();
        sparkRenderer = null;
      }
      if (glbRoot) {
        glbRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const matsToDispose = Array.isArray(obj.material) ? obj.material : [obj.material];
            matsToDispose.forEach((m) => m?.dispose());
          }
        });
        glbRoot = null;
      }
      if (glbCeilingCap) {
        captureRoot.remove(glbCeilingCap);
        glbCeilingCap = null;
      }
      if (glbAutoFitGroup) {
        captureRoot.remove(glbAutoFitGroup);
        glbAutoFitGroup = null;
      }
      glbMatRecords.length = 0;
      renderer.localClippingEnabled = false;

      trackedGeos.forEach((g) => g.dispose());
      trackedMats.forEach((m) => m.dispose());
      mats.disposeAll();
      envRenderTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
