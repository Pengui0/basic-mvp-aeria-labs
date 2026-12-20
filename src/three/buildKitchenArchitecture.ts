import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { KitchenMaterialLibrary } from './texturesAndMaterials';
import { INITIAL_COMPONENTS } from '../data/demoProject';
import { roomToWorldCoords } from '../utils/siteLogic';

export interface KitchenBuiltGroups {
  architecturalGroup: THREE.Group;
  walls: {
    north: THREE.Group;
    east: THREE.Group;
    south: THREE.Group;
    west: THREE.Group;
  };
  ceilingGroup: THREE.Group;
  wallSolidMeshes: Array<{ mesh: THREE.Mesh; wall: 'north' | 'east' | 'south' | 'west'; original: THREE.Material | THREE.Material[] }>;
  ceilingSolidMeshes: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }>;
  cabinetryGroup: THREE.Group;
  cabinetSolidMeshes: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }>;
  applianceGroup: THREE.Group;
  applianceSolidMeshes: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }>;
  stagingPropsGroup: THREE.Group;
  southSwitchMesh: THREE.Mesh;
  e03PlannedConduit: THREE.Mesh | null;
  hvacGroup: THREE.Group;
  exhaustGroup: THREE.Group;
  electricalGroup: THREE.Group;
  plumbingGroup: THREE.Group;
  drainageGroup: THREE.Group;
  plannedMarkersGroup: THREE.Group;
  observedMarkersGroup: THREE.Group;
  issueMarkersGroup: THREE.Group;
  hitMeshes: THREE.Object3D[];
  counterY: number;
}

export function buildKitchenModel(
  W: number,
  D: number,
  H: number,
  mats: KitchenMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): KitchenBuiltGroups {
  const t = 0.16; // wall thickness (160 mm masonry + plaster)
  const counterTopY = 0.9; // standard 900 mm finished counter height
  const counterD = 0.62;
  const counterZ = -D / 2 + counterD / 2;

  // Read canonical component coordinates from the single source of truth (demoProject.json)
  const e03Comp = INITIAL_COMPONENTS.find((c) => c.id === 'E-03')!;
  const p02Comp = INITIAL_COMPONENTS.find((c) => c.id === 'P-02')!;
  const h01Comp = INITIAL_COMPONENTS.find((c) => c.id === 'H-01')!;
  const e03P = roomToWorldCoords(e03Comp.plannedPosition, W, D);
  const e03O = roomToWorldCoords(e03Comp.observedPosition!, W, D);
  const p02P = roomToWorldCoords(p02Comp.plannedPosition, W, D);
  const p02O = roomToWorldCoords(p02Comp.observedPosition!, W, D);
  const h01P = roomToWorldCoords(h01Comp.plannedPosition, W, D);

  // Geometry reuse cache to minimize GPU buffer allocations
  const boxGeoCache = new Map<string, THREE.BoxGeometry>();
  const cylGeoCache = new Map<string, THREE.CylinderGeometry>();
  const torusGeoCache = new Map<string, THREE.TorusGeometry>();
  const getBoxGeo = (sx: number, sy: number, sz: number) => {
    const key = `${sx.toFixed(4)}_${sy.toFixed(4)}_${sz.toFixed(4)}`;
    let g = boxGeoCache.get(key);
    if (!g) {
      g = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
      boxGeoCache.set(key, g);
    }
    return g;
  };
  const getCylGeo = (rt: number, rb: number, h: number, segs = 12) => {
    const key = `${rt.toFixed(4)}_${rb.toFixed(4)}_${h.toFixed(4)}_${segs}`;
    let g = cylGeoCache.get(key);
    if (!g) {
      g = trackGeo(new THREE.CylinderGeometry(rt, rb, h, segs));
      cylGeoCache.set(key, g);
    }
    return g;
  };
  const getTorusGeo = (r: number, tube: number, rSegs: number, tSegs: number) => {
    const key = `${r.toFixed(4)}_${tube.toFixed(4)}_${rSegs}_${tSegs}`;
    let g = torusGeoCache.get(key);
    if (!g) {
      g = trackGeo(new THREE.TorusGeometry(r, tube, rSegs, tSegs));
      torusGeoCache.set(key, g);
    }
    return g;
  };

  // Shared unit primitives for InstancedMesh batching
  const unitBoxGeo = getBoxGeo(1, 1, 1);
  const unitCylGeo10 = getCylGeo(1, 1, 1, 10);
  const unitCylGeo12 = getCylGeo(1, 1, 1, 12);
  const unitCylGeo16 = getCylGeo(1, 1, 1, 16);
  const tmpMatrix = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();
  const upVec = new THREE.Vector3(0, 1, 0);

  type BoxInstance = { pos: [number, number, number]; scale: [number, number, number]; quat?: THREE.Quaternion };
  type CylInstance = { pos: [number, number, number]; scale: [number, number, number]; rotX?: number; rotZ?: number; quat?: THREE.Quaternion };

  const addInstancedBoxes = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    instances: BoxInstance[],
    options?: { castShadow?: boolean; receiveShadow?: boolean; registerIn?: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }> },
  ) => {
    if (instances.length === 0) return null;
    const im = new THREE.InstancedMesh(unitBoxGeo, mat, instances.length);
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      tmpPos.set(it.pos[0], it.pos[1], it.pos[2]);
      tmpScale.set(it.scale[0], it.scale[1], it.scale[2]);
      if (it.quat) tmpQuat.copy(it.quat);
      else tmpQuat.identity();
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      im.setMatrixAt(i, tmpMatrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = options?.castShadow ?? false;
    im.receiveShadow = options?.receiveShadow ?? true;
    im.computeBoundingSphere();
    parent.add(im);
    options?.registerIn?.push({ mesh: im, original: mat });
    return im;
  };

  const addInstancedCyls = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    instances: CylInstance[],
    options?: { castShadow?: boolean; receiveShadow?: boolean; registerIn?: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }> },
  ) => {
    if (instances.length === 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, instances.length);
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      tmpPos.set(it.pos[0], it.pos[1], it.pos[2]);
      tmpScale.set(it.scale[0], it.scale[1], it.scale[2]);
      if (it.quat) tmpQuat.copy(it.quat);
      else {
        tmpEuler.set(it.rotX ?? 0, 0, it.rotZ ?? 0);
        tmpQuat.setFromEuler(tmpEuler);
      }
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      im.setMatrixAt(i, tmpMatrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = options?.castShadow ?? false;
    im.receiveShadow = options?.receiveShadow ?? true;
    im.computeBoundingSphere();
    parent.add(im);
    options?.registerIn?.push({ mesh: im, original: mat });
    return im;
  };

  const architecturalGroup = new THREE.Group();
  architecturalGroup.name = 'architecturalGroup';
  const walls = {
    north: new THREE.Group(),
    east: new THREE.Group(),
    south: new THREE.Group(),
    west: new THREE.Group(),
  };
  walls.north.name = 'northWall';
  walls.east.name = 'eastWall';
  walls.south.name = 'southWall';
  walls.west.name = 'westWall';
  architecturalGroup.add(walls.north, walls.east, walls.south, walls.west);

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'ceilingGroup';
  architecturalGroup.add(ceilingGroup);

  const wallSolidMeshes: KitchenBuiltGroups['wallSolidMeshes'] = [];
  const ceilingSolidMeshes: KitchenBuiltGroups['ceilingSolidMeshes'] = [];
  const cabinetSolidMeshes: KitchenBuiltGroups['cabinetSolidMeshes'] = [];
  const applianceSolidMeshes: KitchenBuiltGroups['applianceSolidMeshes'] = [];
  const hitMeshes: THREE.Object3D[] = [];

  const regWallMesh = (
    wall: 'north' | 'east' | 'south' | 'west',
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    castShadow = true,
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    walls[wall].add(m);
    wallSolidMeshes.push({ mesh: m, wall, original: mat });
    return m;
  };

  const regCab = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = true,
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    cabinetSolidMeshes.push({ mesh: m, original: mat });
    return m;
  };

  const regApp = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = true,
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    applianceSolidMeshes.push({ mesh: m, original: mat });
    return m;
  };

  const addTube = (
    parent: THREE.Object3D,
    points: Array<[number, number, number]>,
    radius: number,
    mat: THREE.Material,
    tubularSegments = 20,
    radialSegments = 8,
    castShadow = false,
  ) => {
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.12);
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false)),
      mat,
    );
    mesh.castShadow = castShadow;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };

  const addSeg = (
    parent: THREE.Object3D,
    from: [number, number, number],
    to: [number, number, number],
    radius: number,
    mat: THREE.Material,
    radial = 10,
  ) => {
    const s = new THREE.Vector3(...from);
    const e = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(e, s);
    const len = dir.length();
    if (len < 0.001) return null;
    const cyl = new THREE.Mesh(getCylGeo(radius, radius, len, radial), mat);
    cyl.position.copy(s).addScaledVector(dir, 0.5);
    cyl.quaternion.setFromUnitVectors(upVec, dir.normalize());
    cyl.receiveShadow = false;
    parent.add(cyl);
    return cyl;
  };

  const addRectDuct = (
    parent: THREE.Object3D,
    from: [number, number, number],
    to: [number, number, number],
    dw: number,
    dh: number,
    mat: THREE.Material,
    flangeBatch?: BoxInstance[],
  ) => {
    const s = new THREE.Vector3(...from);
    const e = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(e, s);
    const len = dir.length();
    if (len < 0.01) return;
    const normDir = dir.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), normDir);
    const mid = s.clone().addScaledVector(dir, 0.5);

    const body = new THREE.Mesh(getBoxGeo(len, dh, dw), mat);
    body.position.copy(mid);
    body.quaternion.copy(quat);
    body.receiveShadow = false;
    parent.add(body);

    // Joint flanges batched via InstancedMesh when flangeBatch is provided
    const flangeCount = Math.max(2, Math.floor(len / 0.85) + 1);
    for (let i = 0; i < flangeCount; i++) {
      const lx = -len / 2 + (len * i) / (flangeCount - 1);
      const offset = new THREE.Vector3(lx, 0, 0).applyQuaternion(quat).add(mid);
      if (flangeBatch) {
        flangeBatch.push({
          pos: [offset.x, offset.y, offset.z],
          scale: [0.022, dh + 0.028, dw + 0.028],
          quat: quat.clone(),
        });
      } else {
        const fl = new THREE.Mesh(getBoxGeo(0.022, dh + 0.028, dw + 0.028), mats.bracketMetal);
        fl.position.copy(offset);
        fl.quaternion.copy(quat);
        parent.add(fl);
      }
    }
  };

  // ===========================================================================
  // 1. ARCHITECTURAL STRUCTURE (Floor, 4 Real Walls w/ Openings, Ceiling)
  // ===========================================================================
  const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + t * 2, 0.16, D + t * 2)), [
    mats.slabEdge,
    mats.slabEdge,
    mats.floorTile,
    mats.slabEdge,
    mats.slabEdge,
    mats.slabEdge,
  ]);
  slab.position.set(0, -0.08, 0);
  slab.receiveShadow = true;
  architecturalGroup.add(slab);

  // Soft floor contact grounding plane around plinth perimeter
  const plinthContact = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.8, D + 0.8)), mats.contactShadow);
  plinthContact.rotation.x = -Math.PI / 2;
  plinthContact.position.set(0, -0.165, 0);
  architecturalGroup.add(plinthContact);

  // --- North wall (Z = 3.60 m -> wz = -1.80) ---
  regWallMesh(
    'north',
    new THREE.BoxGeometry(W + t * 2, H, t),
    [mats.slabEdge, mats.slabEdge, mats.slabEdge, mats.slabEdge, mats.wallNorthDatum, mats.wallPlaster],
    0,
    H / 2,
    -D / 2 - t / 2,
  );
  // North skirting (West-to-East floor trim)
  regWallMesh('north', new THREE.BoxGeometry(W, 0.1, 0.018), mats.skirtingMat, 0, 0.05, -D / 2 + 0.009, false);

  // --- East wall (X = 4.20 m -> wx = +2.10) with window Z ∈ [0.55, 1.85], Y ∈ [0.95, 2.20] ---
  const eastX = W / 2 + t / 2;
  const eWinNorth = D / 2 - 1.85; // -0.05
  const eWinSouth = D / 2 - 0.55; // +1.25
  const eWinY1 = 0.95;
  const eWinY2 = 2.2;
  const eWinW = eWinSouth - eWinNorth; // 1.30 m
  const eWinH = eWinY2 - eWinY1; // 1.25 m
  const eWinCz = (eWinNorth + eWinSouth) / 2;
  const eWinCy = (eWinY1 + eWinY2) / 2;

  regWallMesh('east', new THREE.BoxGeometry(t, H, eWinNorth - -D / 2), mats.wallPlaster, eastX, H / 2, (-D / 2 + eWinNorth) / 2);
  regWallMesh('east', new THREE.BoxGeometry(t, H, D / 2 - eWinSouth), mats.wallPlaster, eastX, H / 2, (eWinSouth + D / 2) / 2);
  regWallMesh('east', new THREE.BoxGeometry(t, eWinY1, eWinW), mats.wallPlaster, eastX, eWinY1 / 2, eWinCz);
  regWallMesh('east', new THREE.BoxGeometry(t, H - eWinY2, eWinW), mats.wallPlaster, eastX, (eWinY2 + H) / 2, eWinCz);

  // East wall skirting
  regWallMesh('east', new THREE.BoxGeometry(0.018, 0.1, D), mats.skirtingMat, W / 2 - 0.009, 0.05, 0, false);

  // Detailed East window frame + deep plaster reveal sill + dual sash track + handle + glass
  regWallMesh('east', new THREE.BoxGeometry(t + 0.11, 0.036, eWinW + 0.1), mats.counterQuartz, eastX - 0.025, eWinY1 - 0.01, eWinCz, false);
  // Subtle underside drip shadow bar under quartz sill
  regWallMesh('east', new THREE.BoxGeometry(0.06, 0.018, eWinW + 0.06), mats.skirtingMat, W / 2 + 0.008, eWinY1 - 0.036, eWinCz, false);
  const addWinBar = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
    regWallMesh('east', new THREE.BoxGeometry(sx, sy, sz), mats.darkMetal, px, py, pz, false);
  };
  addWinBar(0.13, 0.055, eWinW, eastX, eWinY1 + 0.026, eWinCz);
  addWinBar(0.13, 0.055, eWinW, eastX, eWinY2 - 0.026, eWinCz);
  addWinBar(0.13, eWinH, 0.055, eastX, eWinCy, eWinNorth + 0.026);
  addWinBar(0.13, eWinH, 0.055, eastX, eWinCy, eWinSouth - 0.026);
  // Center vertical mullion + offset secondary sliding sash rail for realistic depth
  addWinBar(0.1, eWinH - 0.08, 0.044, eastX, eWinCy, eWinCz);
  addWinBar(0.065, 0.028, eWinW - 0.1, eastX - 0.018, eWinY1 + eWinH * 0.68, eWinCz);
  addWinBar(0.04, eWinH - 0.1, 0.022, eastX + 0.026, eWinCy, eWinNorth + 0.075);
  addWinBar(0.04, eWinH - 0.1, 0.022, eastX + 0.026, eWinCy, eWinSouth - 0.075);
  // Window casement latch handle
  addWinBar(0.045, 0.11, 0.022, eastX - 0.055, eWinCy - 0.05, eWinCz + 0.058);

  const eastGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(eWinW - 0.09, eWinH - 0.09)), mats.windowGlass);
  eastGlass.rotation.y = Math.PI / 2;
  eastGlass.position.set(eastX, eWinCy, eWinCz);
  eastGlass.renderOrder = 3;
  walls.east.add(eastGlass);

  // Subtle exterior daylight sky card behind East window
  const skyCard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(eWinW + 0.3, eWinH + 0.3)), mats.skyBackdrop);
  skyCard.rotation.y = -Math.PI / 2;
  skyCard.position.set(eastX + 0.14, eWinCy, eWinCz);
  walls.east.add(skyCard);

  // --- South wall (Z = 0.00 m -> wz = +1.80) with entry door X ∈ [0.55, 1.55], Y ∈ [0, 2.10] ---
  const southZ = D / 2 + t / 2;
  const doorX1 = -W / 2 + 0.55; // -1.55
  const doorX2 = -W / 2 + 1.55; // -0.55
  const doorH = 2.1;

  regWallMesh('south', new THREE.BoxGeometry(doorX1 - (-W / 2 - t), H, t), mats.wallPlaster, (-W / 2 - t + doorX1) / 2, H / 2, southZ);
  regWallMesh('south', new THREE.BoxGeometry(W / 2 + t - doorX2, H, t), mats.wallPlaster, (doorX2 + W / 2 + t) / 2, H / 2, southZ);
  regWallMesh('south', new THREE.BoxGeometry(doorX2 - doorX1, H - doorH, t), mats.wallPlaster, (doorX1 + doorX2) / 2, (doorH + H) / 2, southZ);

  // Door architrave / timber frame + ajar walnut door leaf + lever handle
  const dCx = (doorX1 + doorX2) / 2;
  regWallMesh('south', new THREE.BoxGeometry(0.06, doorH + 0.06, t + 0.04), mats.skirtingMat, doorX1 + 0.02, doorH / 2, southZ, false);
  regWallMesh('south', new THREE.BoxGeometry(0.06, doorH + 0.06, t + 0.04), mats.skirtingMat, doorX2 - 0.02, doorH / 2, southZ, false);
  regWallMesh('south', new THREE.BoxGeometry(doorX2 - doorX1 + 0.08, 0.06, t + 0.04), mats.skirtingMat, dCx, doorH + 0.02, southZ, false);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(doorX1 + 0.05, 0, D / 2 - 0.02);
  doorPivot.rotation.y = Math.PI * 0.16;
  const doorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, doorH - 0.04, 0.042)), mats.doorWalnut);
  doorLeaf.position.set(0.46, (doorH - 0.04) / 2 + 0.015, 0);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  doorPivot.add(doorLeaf);
  const doorHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.022, 0.06)), mats.chromeFaucet);
  doorHandle.position.set(0.81, 1.02, -0.04);
  doorPivot.add(doorHandle);
  walls.south.add(doorPivot);
  wallSolidMeshes.push({ mesh: doorLeaf, wall: 'south', original: mats.doorWalnut });

  // Stone entry threshold saddle
  const threshold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.018, 0.2)), mats.skirtingMat);
  threshold.position.set(dCx, 0.009, D / 2 + 0.02);
  architecturalGroup.add(threshold);

  // South skirting
  regWallMesh('south', new THREE.BoxGeometry(doorX1 - -W / 2, 0.1, 0.018), mats.skirtingMat, (-W / 2 + doorX1) / 2, 0.05, D / 2 - 0.009, false);
  regWallMesh('south', new THREE.BoxGeometry(W / 2 - doorX2, 0.1, 0.018), mats.skirtingMat, (doorX2 + W / 2) / 2, 0.05, D / 2 - 0.009, false);

  // --- West wall (X = 0.00 m -> wx = -2.10) ---
  const westX = -W / 2 - t / 2;
  regWallMesh('west', new THREE.BoxGeometry(t, H, D + t * 2), mats.wallPlaster, westX, H / 2, 0);
  regWallMesh('west', new THREE.BoxGeometry(0.018, 0.1, D), mats.skirtingMat, -W / 2 + 0.009, 0.05, 0, false);

  // Subtle architectural framed art print on West wall (Z ≈ 1.45 m)
  const artFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.68, 0.52)), mats.darkMetal);
  artFrame.position.set(-W / 2 + 0.014, 1.56, 0.25);
  walls.west.add(artFrame);
  wallSolidMeshes.push({ mesh: artFrame, wall: 'west', original: mats.darkMetal });
  const artCanvas = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.6, 0.44)), mats.ceramicCream);
  artCanvas.position.set(-W / 2 + 0.024, 1.56, 0.25);
  walls.west.add(artCanvas);
  wallSolidMeshes.push({ mesh: artCanvas, wall: 'west', original: mats.ceramicCream });

  // --- Ceiling slab + architectural shadow-line cornice + beveled recessed LED downlights ---
  const ceilSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + t * 2, 0.12, D + t * 2)), mats.ceilingMat);
  ceilSlab.position.set(0, H + 0.06, 0);
  ceilSlab.receiveShadow = true;
  ceilingGroup.add(ceilSlab);
  ceilingSolidMeshes.push({ mesh: ceilSlab, original: mats.ceilingMat });

  // Perimeter shadow-line cornice trim (North & East walls cleanly visible in cutaway)
  const corniceN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, 0.035, 0.032)), mats.skirtingMat);
  corniceN.position.set(0, H - 0.017, -D / 2 + 0.016);
  ceilingGroup.add(corniceN);
  ceilingSolidMeshes.push({ mesh: corniceN, original: mats.skirtingMat });
  const corniceE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.035, D)), mats.skirtingMat);
  corniceE.position.set(W / 2 - 0.016, H - 0.017, 0);
  ceilingGroup.add(corniceE);
  ceilingSolidMeshes.push({ mesh: corniceE, original: mats.skirtingMat });

  const downlightCoords: Array<[number, number]> = [
    [-0.95, -0.82],
    [0.95, -0.82],
    [-0.95, 0.68],
    [0.95, 0.68],
  ];
  const dlTrimGeo = getTorusGeo(0.068, 0.012, 8, 20);
  const dlHousingGeo = getCylGeo(0.068, 0.062, 0.08, 16);
  const dlLensGeo = getCylGeo(0.056, 0.056, 0.008, 16);
  addInstancedCyls(
    ceilingGroup,
    dlTrimGeo,
    mats.darkMetal,
    downlightCoords.map(([lx, lz]) => ({ pos: [lx, H - 0.008, lz], scale: [1, 1, 1], rotX: Math.PI / 2 })),
    { receiveShadow: false, registerIn: ceilingSolidMeshes },
  );
  addInstancedCyls(
    ceilingGroup,
    dlHousingGeo,
    mats.darkMetal,
    downlightCoords.map(([lx, lz]) => ({ pos: [lx, H + 0.04, lz], scale: [1, 1, 1] })),
    { receiveShadow: false, registerIn: ceilingSolidMeshes },
  );
  addInstancedCyls(
    ceilingGroup,
    dlLensGeo,
    mats.ledEmit,
    downlightCoords.map(([lx, lz]) => ({ pos: [lx, H - 0.006, lz], scale: [1, 1, 1] })),
    { receiveShadow: false },
  );

  // ===========================================================================
  // 2. DETAILED CABINETRY (Wood-grain base doors/drawers, quartz top, uppers)
  // ===========================================================================
  const cabinetryGroup = new THREE.Group();
  cabinetryGroup.name = 'cabinetryGroup';
  const handleInstances: BoxInstance[] = [];

  // Dark recessed toe-kick plinth along North counter run (X ∈ [0.80, 4.10])
  const runX1 = -W / 2 + 0.8;
  const runX2 = -W / 2 + 4.1;
  const runW = runX2 - runX1; // 3.30 m
  const runCx = (runX1 + runX2) / 2;
  regCab(cabinetryGroup, getBoxGeo(runW, 0.1, counterD - 0.08), mats.cabinetPlinthMat, runCx, 0.05, counterZ - 0.04, false);

  // Carcass body behind doors (X ∈ [0.80, 4.10], Y ∈ [0.10, 0.86])
  regCab(cabinetryGroup, getBoxGeo(runW, 0.76, counterD - 0.03), mats.cabinetInteriorMat, runCx, 0.48, counterZ - 0.015);

  const addHandle = (_parent: THREE.Object3D, x: number, y: number, z: number, vertical = true, len = 0.13) => {
    handleInstances.push({
      pos: [x, y, z],
      scale: vertical ? [0.014, len, 0.022] : [len, 0.014, 0.022],
    });
  };

  // Sink base cabinet (X ∈ [0.80, 1.60], centered over P-02 at X = 1.20)
  const sinkLeft = -W / 2 + 0.8;
  const sinkRight = -W / 2 + 1.6;
  const doorFrontZ = -D / 2 + counterD - 0.012;
  [0, 1].forEach((i) => {
    const dw = 0.39;
    const dx = sinkLeft + 0.2 + i * 0.4;
    regCab(cabinetryGroup, new THREE.BoxGeometry(dw, 0.74, 0.022), mats.cabinetOak, dx, 0.48, doorFrontZ);
    addHandle(cabinetryGroup, dx + (i === 0 ? 0.145 : -0.145), 0.72, doorFrontZ + 0.018, true, 0.14);
  });

  // Dishwasher / 3-drawer prep unit (X ∈ [1.60, 2.25])
  const d3x = -W / 2 + 1.925;
  const dHeights: Array<[number, number]> = [
    [0.24, 0.25],
    [0.51, 0.25],
    [0.75, 0.19],
  ];
  dHeights.forEach(([cy, ch]) => {
    regCab(cabinetryGroup, new THREE.BoxGeometry(0.635, ch, 0.022), mats.cabinetOak, d3x, cy, doorFrontZ);
    addHandle(cabinetryGroup, d3x, cy + ch * 0.22, doorFrontZ + 0.018, false, 0.18);
  });

  // Oven surround side rails (X ∈ [2.25, 3.05], centered at 2.65)
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.095, 0.74, 0.022), mats.cabinetOak, -W / 2 + 2.3, 0.48, doorFrontZ);
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.095, 0.74, 0.022), mats.cabinetOak, -W / 2 + 3.0, 0.48, doorFrontZ);
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.6, 0.1, 0.022), mats.cabinetOak, -W / 2 + 2.65, 0.15, doorFrontZ);

  // East lower prep cabinet under E-03 backsplash zone (X ∈ [3.05, 4.10])
  const eastCabX = -W / 2 + 3.05;
  [0, 1].forEach((i) => {
    const dw = 0.51;
    const dx = eastCabX + 0.26 + i * 0.52;
    regCab(cabinetryGroup, new THREE.BoxGeometry(dw, 0.54, 0.022), mats.cabinetOak, dx, 0.38, doorFrontZ);
    addHandle(cabinetryGroup, dx + (i === 0 ? 0.19 : -0.19), 0.54, doorFrontZ + 0.018, true, 0.14);
    // Top cutlery drawer above door
    regCab(cabinetryGroup, new THREE.BoxGeometry(dw, 0.18, 0.022), mats.cabinetOak, dx, 0.76, doorFrontZ);
    addHandle(cabinetryGroup, dx, 0.77, doorFrontZ + 0.018, false, 0.16);
  });

  // Tall refrigerator housing surround (West corner: X ∈ [0.04, 0.80] — clear of P-02 & E-03!)
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.04, 2.28, 0.68), mats.cabinetOak, -W / 2 + 0.05, 1.14, -D / 2 + 0.34);
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.04, 2.28, 0.68), mats.cabinetOak, -W / 2 + 0.78, 1.14, -D / 2 + 0.34);
  // Top fridge bridging cabinet (Y = 2.02..2.28)
  regCab(cabinetryGroup, new THREE.BoxGeometry(0.76, 0.28, 0.66), mats.cabinetUpperMat, -W / 2 + 0.415, 2.16, -D / 2 + 0.33);

  // Dark recessed shadow-gap finger channel under countertop nosing
  regCab(cabinetryGroup, new THREE.BoxGeometry(runW, 0.022, counterD - 0.01), mats.cabinetPlinthMat, runCx, counterTopY - 0.051, counterZ - 0.005, false);

  // Honed Quartz Countertop (40 mm thick w/ beveled front nosing & 60 mm upstand)
  regCab(cabinetryGroup, new THREE.BoxGeometry(runW + 0.02, 0.04, counterD + 0.025), mats.counterQuartz, runCx, counterTopY - 0.02, counterZ + 0.012);
  // Quartz upstand lip
  regCab(cabinetryGroup, new THREE.BoxGeometry(runW, 0.05, 0.016), mats.counterQuartz, runCx, counterTopY + 0.025, -D / 2 + 0.008, false);

  // Ceramic Subway Backsplash Tile Panel (Y = 0.90..1.52, X ∈ [0.80, 4.10] — showcases E-03 clearly!)
  const bsMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(runW, 0.62, 0.014)), mats.backsplashTile);
  bsMesh.position.set(runCx, counterTopY + 0.31, -D / 2 + 0.008);
  bsMesh.receiveShadow = true;
  cabinetryGroup.add(bsMesh);
  cabinetSolidMeshes.push({ mesh: bsMesh, original: mats.backsplashTile });

  // Upper wall-mounted cabinets (Y = 1.52..2.28, depth 0.36 m — leaves E-03 wide open below!)
  const upperY = 1.9;
  const upperH = 0.76;
  const upperD = 0.36;
  const upperZ = -D / 2 + upperD / 2;
  const upperFrontZ = -D / 2 + upperD + 0.01;

  // West upper cabinet run (X ∈ [0.80, 2.25]) + architectural top crown fascia
  regCab(cabinetryGroup, new THREE.BoxGeometry(1.45, upperH, upperD), mats.cabinetInteriorMat, -W / 2 + 1.525, upperY, upperZ);
  regCab(cabinetryGroup, new THREE.BoxGeometry(1.47, 0.032, upperD + 0.03), mats.cabinetPlinthMat, -W / 2 + 1.525, upperY + upperH / 2 + 0.016, upperZ + 0.012, false);
  [0, 1, 2].forEach((i) => {
    const dw = 0.468;
    const dx = -W / 2 + 1.04 + i * 0.48;
    regCab(cabinetryGroup, new THREE.BoxGeometry(dw, upperH - 0.018, 0.022), mats.cabinetUpperMat, dx, upperY, upperFrontZ);
    addHandle(cabinetryGroup, dx + (i === 1 ? -0.17 : 0.17), upperY - 0.22, upperFrontZ + 0.016, true, 0.12);
  });
  // Under-cabinet warm LED strip under west uppers
  const ledWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.012, 0.032)), mats.ledEmit);
  ledWest.position.set(-W / 2 + 1.525, upperY - upperH / 2 - 0.004, upperZ + 0.06);
  cabinetryGroup.add(ledWest);
  cabinetSolidMeshes.push({ mesh: ledWest, original: mats.ledEmit });

  // East upper cabinet run (X ∈ [3.05, 4.10]) + architectural top crown fascia
  regCab(cabinetryGroup, new THREE.BoxGeometry(1.05, upperH, upperD), mats.cabinetInteriorMat, -W / 2 + 3.575, upperY, upperZ);
  regCab(cabinetryGroup, new THREE.BoxGeometry(1.07, 0.032, upperD + 0.03), mats.cabinetPlinthMat, -W / 2 + 3.575, upperY + upperH / 2 + 0.016, upperZ + 0.012, false);
  [0, 1].forEach((i) => {
    const dw = 0.506;
    const dx = -W / 2 + 3.31 + i * 0.52;
    regCab(cabinetryGroup, new THREE.BoxGeometry(dw, upperH - 0.018, 0.022), mats.cabinetUpperMat, dx, upperY, upperFrontZ);
    addHandle(cabinetryGroup, dx + (i === 0 ? 0.18 : -0.18), upperY - 0.22, upperFrontZ + 0.016, true, 0.12);
  });
  // Under-cabinet warm LED strip under east uppers (highlights E-03 backsplash cleanly!)
  const ledEast = new THREE.Mesh(getBoxGeo(0.92, 0.012, 0.032), mats.ledEmit);
  ledEast.position.set(-W / 2 + 3.575, upperY - upperH / 2 - 0.004, upperZ + 0.06);
  cabinetryGroup.add(ledEast);
  cabinetSolidMeshes.push({ mesh: ledEast, original: mats.ledEmit });

  // Single instanced draw call for all 16 cabinet door & drawer handles
  addInstancedBoxes(cabinetryGroup, mats.chromeFaucet, handleInstances, {
    receiveShadow: false,
    registerIn: cabinetSolidMeshes,
  });

  // ===========================================================================
  // 3. APPLIANCES & FIXTURES (Multi-part detailed models)
  // ===========================================================================
  const applianceGroup = new THREE.Group();
  applianceGroup.name = 'applianceGroup';

  // --- Built-in Bottom-Freezer Refrigerator (West corner X ∈ [0.08, 0.76]) ---
  const fridgeX = -W / 2 + 0.415;
  regApp(applianceGroup, new THREE.BoxGeometry(0.68, 2.0, 0.62), mats.darkMetal, fridgeX, 1.0, -D / 2 + 0.31);
  // Lower freezer drawer front
  regApp(applianceGroup, new THREE.BoxGeometry(0.67, 0.62, 0.032), mats.stainlessBrushed, fridgeX, 0.35, -D / 2 + 0.635);
  regApp(applianceGroup, new THREE.BoxGeometry(0.42, 0.018, 0.028), mats.chromeFaucet, fridgeX, 0.6, -D / 2 + 0.665, false);
  // Upper fridge twin French doors
  [0, 1].forEach((i) => {
    const dx = fridgeX + (i === 0 ? -0.17 : 0.17);
    regApp(applianceGroup, new THREE.BoxGeometry(0.328, 1.29, 0.032), mats.stainlessBrushed, dx, 1.33, -D / 2 + 0.635);
    regApp(applianceGroup, new THREE.BoxGeometry(0.018, 0.56, 0.028), mats.chromeFaucet, dx + (i === 0 ? 0.12 : -0.12), 1.26, -D / 2 + 0.665, false);
  });

  // --- Stainless Steel Sink & Sculpted Curved Gooseneck Faucet (Centered X = 1.20 above P-02) ---
  const sinkX = -W / 2 + 1.2;
  // Rim flange
  regApp(applianceGroup, new THREE.BoxGeometry(0.6, 0.016, 0.44), mats.stainlessBrushed, sinkX, counterTopY + 0.008, counterZ, false);
  // Recessed inner basin illusion (dark steel walls + drain strainer)
  regApp(applianceGroup, new THREE.BoxGeometry(0.52, 0.008, 0.36), mats.darkMetal, sinkX, counterTopY + 0.012, counterZ, false);
  const drainDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 20)), mats.chromeFaucet);
  drainDisc.position.set(sinkX, counterTopY + 0.016, counterZ - 0.04);
  applianceGroup.add(drainDisc);
  applianceSolidMeshes.push({ mesh: drainDisc, original: mats.chromeFaucet });
  // Undersink stainless bowl (visible in MEP translucent mode!)
  regApp(applianceGroup, new THREE.BoxGeometry(0.52, 0.21, 0.38), mats.stainlessBrushed, sinkX, counterTopY - 0.125, counterZ);

  // Curved gooseneck faucet via TubeGeometry!
  const faucetBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.05, 16)), mats.chromeFaucet);
  faucetBase.position.set(sinkX, counterTopY + 0.03, counterZ - 0.185);
  applianceGroup.add(faucetBase);
  applianceSolidMeshes.push({ mesh: faucetBase, original: mats.chromeFaucet });

  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sinkX, counterTopY + 0.05, counterZ - 0.185),
    new THREE.Vector3(sinkX, counterTopY + 0.24, counterZ - 0.185),
    new THREE.Vector3(sinkX, counterTopY + 0.34, counterZ - 0.11),
    new THREE.Vector3(sinkX, counterTopY + 0.33, counterZ - 0.02),
    new THREE.Vector3(sinkX, counterTopY + 0.24, counterZ - 0.01),
  ]);
  const faucetNeck = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(faucetCurve, 28, 0.014, 12, false)), mats.chromeFaucet);
  faucetNeck.castShadow = true;
  applianceGroup.add(faucetNeck);
  applianceSolidMeshes.push({ mesh: faucetNeck, original: mats.chromeFaucet });

  const mixerLever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.012, 0.014)), mats.chromeFaucet);
  mixerLever.position.set(sinkX + 0.055, counterTopY + 0.095, counterZ - 0.185);
  applianceGroup.add(mixerLever);
  applianceSolidMeshes.push({ mesh: mixerLever, original: mats.chromeFaucet });

  // --- 4-Burner Glass-Ceramic Cooktop (Centered X = 2.65) ---
  const hobX = -W / 2 + 2.65;
  regApp(applianceGroup, new THREE.BoxGeometry(0.68, 0.016, 0.46), mats.ovenGlass, hobX, counterTopY + 0.008, counterZ, false);
  // Stainless perimeter bevel trim
  regApp(applianceGroup, new THREE.BoxGeometry(0.695, 0.008, 0.475), mats.stainlessBrushed, hobX, counterTopY + 0.004, counterZ, false);
  [
    [-0.17, -0.095, 0.08],
    [0.17, -0.095, 0.06],
    [-0.17, 0.095, 0.06],
    [0.17, 0.095, 0.085],
  ].forEach(([dx, dz, rad]) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rad, rad * 1.05, 0.01, 20)), mats.darkMetal);
    cap.position.set(hobX + dx, counterTopY + 0.022, counterZ + dz);
    applianceGroup.add(cap);
    applianceSolidMeshes.push({ mesh: cap, original: mats.darkMetal });
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rad * 0.65, 0.006, 8, 20)), mats.brassFitting);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(hobX + dx, counterTopY + 0.028, counterZ + dz);
    applianceGroup.add(ring);
    applianceSolidMeshes.push({ mesh: ring, original: mats.brassFitting });
  });
  // Cast-iron pan support grates
  [-0.17, 0.17].forEach((gx) => {
    const barL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.014, 0.012)), mats.darkMetal);
    barL.position.set(hobX + gx, counterTopY + 0.036, counterZ - 0.095);
    applianceGroup.add(barL);
    applianceSolidMeshes.push({ mesh: barL, original: mats.darkMetal });
    const barR = barL.clone();
    barR.position.set(hobX + gx, counterTopY + 0.036, counterZ + 0.095);
    applianceGroup.add(barR);
    applianceSolidMeshes.push({ mesh: barR, original: mats.darkMetal });
  });

  // --- Built-in Oven under Cooktop (X = 2.65, Y = 0.20..0.79) ---
  regApp(applianceGroup, new THREE.BoxGeometry(0.6, 0.59, 0.03), mats.stainlessBrushed, hobX, 0.495, doorFrontZ);
  // Black glass oven door
  regApp(applianceGroup, new THREE.BoxGeometry(0.56, 0.42, 0.018), mats.ovenGlass, hobX, 0.43, doorFrontZ + 0.016, false);
  // Stainless oven handle + instanced control knobs
  regApp(applianceGroup, getBoxGeo(0.46, 0.018, 0.034), mats.chromeFaucet, hobX, 0.61, doorFrontZ + 0.042, false);
  addInstancedCyls(
    applianceGroup,
    unitCylGeo12,
    mats.chromeFaucet,
    [-0.19, -0.1, 0.1, 0.19].map((kx) => ({
      pos: [hobX + kx, 0.725, doorFrontZ + 0.026],
      scale: [0.015, 0.022, 0.015],
      rotX: Math.PI / 2,
    })),
    { receiveShadow: false, registerIn: applianceSolidMeshes },
  );

  // --- Chimney Exhaust Hood above Hob (X = 2.65, Y = 1.56..2.80) ---
  regApp(applianceGroup, new THREE.BoxGeometry(0.76, 0.068, 0.5), mats.stainlessBrushed, hobX, 1.59, -D / 2 + 0.26);
  // Tapered hood canopy
  const canopyGeo = new THREE.CylinderGeometry(0.18, 0.36, 0.16, 4);
  canopyGeo.rotateY(Math.PI / 4);
  canopyGeo.scale(1.42, 1, 0.92);
  regApp(applianceGroup, canopyGeo, mats.stainlessBrushed, hobX, 1.7, -D / 2 + 0.24);
  // Vertical chimney duct shroud up to ceiling
  regApp(applianceGroup, new THREE.BoxGeometry(0.28, H - 1.76, 0.24), mats.stainlessBrushed, hobX, 1.76 + (H - 1.76) / 2, -D / 2 + 0.14);
  // Under-hood baffle grille & LED task light strip
  const hoodLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.01, 0.03)), mats.ledEmit);
  hoodLed.position.set(hobX, 1.555, -D / 2 + 0.42);
  applianceGroup.add(hoodLed);
  applianceSolidMeshes.push({ mesh: hoodLed, original: mats.ledEmit });

  // --- Subtle realistic staging props (hidden cleanly in MEP Coordination mode!) ---
  const stagingPropsGroup = new THREE.Group();
  stagingPropsGroup.name = 'stagingPropsGroup';

  const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.02, 0.22)), mats.cabinetOak);
  board.position.set(-W / 2 + 1.88, counterTopY + 0.01, counterZ + 0.06);
  board.rotation.y = 0.08;
  board.castShadow = true;
  stagingPropsGroup.add(board);

  const crock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.15, 16)), mats.ceramicCream);
  crock.position.set(-W / 2 + 1.74, counterTopY + 0.075, counterZ - 0.14);
  crock.castShadow = true;
  stagingPropsGroup.add(crock);

  const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.052, 0.12, 16)), mats.ceramicSage);
  pot.position.set(-W / 2 + 3.84, counterTopY + 0.06, counterZ - 0.12);
  pot.castShadow = true;
  stagingPropsGroup.add(pot);

  // Kettle (far east counter, well below E-03 at Y = 1.15)
  const kettle = new THREE.Mesh(trackGeo(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.072, 0),
    new THREE.Vector2(0.075, 0.035),
    new THREE.Vector2(0.062, 0.14),
    new THREE.Vector2(0.05, 0.165),
    new THREE.Vector2(0, 0.165),
  ], 18)), mats.darkMetal);
  kettle.position.set(-W / 2 + 3.92, counterTopY, counterZ + 0.09);
  kettle.castShadow = true;
  stagingPropsGroup.add(kettle);

  // ===========================================================================
  // 4. INTERNAL MEP COORDINATION SYSTEMS (Engineered 3D BIM geometry)
  //    Additional routes beyond E-03, P-02, H-01 are illustrative design geometry.
  // ===========================================================================

  // --- HVAC Supply & Return Air Ducts + Shoe-Tee + End-Caps + Diffusers + Hangers ---
  const hvacGroup = new THREE.Group();
  hvacGroup.name = 'hvacGroup';
  const hvacBracketBoxes: BoxInstance[] = [];
  const hvacHangerRods: CylInstance[] = [];
  const hvacSupplyVanes: BoxInstance[] = [];

  // Main supply trunk entering West wall penetration and running east to X = +1.30
  addRectDuct(hvacGroup, [-W / 2, 2.58, -0.82], [1.3, 2.58, -0.82], 0.24, 0.14, mats.hvacSupply, hvacBracketBoxes);
  // West wall mounting escutcheon plate
  hvacBracketBoxes.push({ pos: [-W / 2 + 0.012, 2.58, -0.82], scale: [0.024, 0.2, 0.3] });
  // Sealed end-cap on east terminus of main supply trunk
  hvacBracketBoxes.push({ pos: [1.31, 2.58, -0.82], scale: [0.025, 0.16, 0.26] });

  // Shoe-tee take-off collar where supply branch splits south at X = 0.95
  hvacBracketBoxes.push({ pos: [0.95, 2.58, -0.68], scale: [0.24, 0.16, 0.06] });
  // Supply branch heading south to living/dining diffuser zone + end-cap
  addRectDuct(hvacGroup, [0.95, 2.58, -0.68], [0.95, 2.58, 0.8], 0.2, 0.12, mats.hvacSupply, hvacBracketBoxes);
  hvacBracketBoxes.push({ pos: [0.95, 2.58, 0.81], scale: [0.22, 0.14, 0.024] });

  // Two louvered ceiling supply diffusers with plenum boots
  const supplyNeckGeo = getBoxGeo(0.18, 0.15, 0.18);
  [[-0.95, -0.82], [0.95, 0.68]].forEach(([dx, dz]) => {
    const neck = new THREE.Mesh(supplyNeckGeo, mats.hvacSupply);
    neck.position.set(dx, 2.66, dz);
    hvacGroup.add(neck);
    hvacBracketBoxes.push({ pos: [dx, H - 0.018, dz], scale: [0.32, 0.026, 0.32] });
    [-0.08, 0, 0.08].forEach((vz) => {
      hvacSupplyVanes.push({ pos: [dx, H - 0.032, dz + vz], scale: [0.24, 0.014, 0.016] });
    });
  });

  // Return air branch anchored on West wall with escutcheon & sealed end-cap
  addRectDuct(hvacGroup, [-W / 2, 2.56, 0.68], [-0.42, 2.56, 0.68], 0.22, 0.12, mats.hvacReturn, hvacBracketBoxes);
  hvacBracketBoxes.push({ pos: [-W / 2 + 0.012, 2.56, 0.68], scale: [0.024, 0.18, 0.28] });
  hvacBracketBoxes.push({ pos: [-0.41, 2.56, 0.68], scale: [0.024, 0.14, 0.24] });
  const retGrille = new THREE.Mesh(getBoxGeo(0.34, 0.026, 0.26), mats.hvacReturn);
  retGrille.position.set(-0.62, H - 0.018, 0.68);
  hvacGroup.add(retGrille);
  [-0.07, 0, 0.07].forEach((vz) => {
    hvacBracketBoxes.push({ pos: [-0.62, H - 0.032, 0.68 + vz], scale: [0.28, 0.014, 0.016] });
  });

  // Threaded ceiling hanger rods + U-strut trapeze bars anchored cleanly to slab Y = H
  [-1.4, -0.2, 0.95].forEach((hx) => {
    const rodLen = H - 2.5;
    const rodMidY = (2.5 + H) / 2;
    hvacHangerRods.push({ pos: [hx, rodMidY, -0.96], scale: [0.008, rodLen, 0.008] });
    hvacHangerRods.push({ pos: [hx, rodMidY, -0.68], scale: [0.008, rodLen, 0.008] });
    hvacBracketBoxes.push({ pos: [hx, 2.5, -0.82], scale: [0.03, 0.022, 0.32] });
    [-0.96, -0.68].forEach((az) => {
      hvacBracketBoxes.push({ pos: [hx, H - 0.006, az], scale: [0.055, 0.012, 0.055] });
    });
  });

  addInstancedBoxes(hvacGroup, mats.bracketMetal, hvacBracketBoxes, { receiveShadow: false });
  addInstancedBoxes(hvacGroup, mats.hvacSupply, hvacSupplyVanes, { receiveShadow: false });
  addInstancedCyls(hvacGroup, unitCylGeo10, mats.bracketMetal, hvacHangerRods, { receiveShadow: false });

  // --- Exhaust Duct + Mitered Elbows + Sheet-Metal Reducer Boot -> Canonical H-01 Sleeve ---
  const exhaustGroup = new THREE.Group();
  exhaustGroup.name = 'exhaustGroup';
  const exhaustBracketBoxes: BoxInstance[] = [];
  const exhaustHangerRods: CylInstance[] = [];

  // Vertical riser out of chimney hood (X = 2.65 -> wx = +0.55) up to Y = 2.30
  addRectDuct(exhaustGroup, [hobX, 1.78, -D / 2 + 0.18], [hobX, 2.21, -D / 2 + 0.18], 0.18, 0.18, mats.exhaustMetal, exhaustBracketBoxes);
  // Mitered 90° Elbows (shared geometry!)
  const elbowGeo = getBoxGeo(0.22, 0.22, 0.22);
  const el1 = new THREE.Mesh(elbowGeo, mats.exhaustMetal);
  el1.position.set(hobX, 2.3, -D / 2 + 0.18);
  exhaustGroup.add(el1);
  // Horizontal duct turning east
  addRectDuct(exhaustGroup, [hobX + 0.11, 2.3, -D / 2 + 0.18], [1.51, 2.3, -D / 2 + 0.18], 0.18, 0.18, mats.exhaustMetal, exhaustBracketBoxes);
  const el2 = new THREE.Mesh(elbowGeo, mats.exhaustMetal);
  el2.position.set(1.62, 2.3, -D / 2 + 0.18);
  exhaustGroup.add(el2);
  addRectDuct(exhaustGroup, [1.62, 2.3, -D / 2 + 0.29], [1.62, 2.3, h01P[2] - 0.11], 0.18, 0.18, mats.exhaustMetal, exhaustBracketBoxes);
  const el3 = new THREE.Mesh(elbowGeo, mats.exhaustMetal);
  el3.position.set(1.62, 2.3, h01P[2]);
  exhaustGroup.add(el3);
  addRectDuct(exhaustGroup, [1.73, 2.3, h01P[2]], [h01P[0] - 0.25, h01P[1], h01P[2]], 0.18, 0.18, mats.exhaustMetal, exhaustBracketBoxes);

  // Rectangular-to-round galvanized transition reducer boot sealing cleanly into H-01 sleeve
  const reducer = new THREE.Mesh(getCylGeo(0.138, 0.132, 0.14, 16), mats.exhaustMetal);
  reducer.rotation.z = Math.PI / 2;
  reducer.position.set(h01P[0] - 0.19, h01P[1], h01P[2]);
  exhaustGroup.add(reducer);

  // Threaded hanger straps anchoring exhaust elbows cleanly to ceiling Y = H
  [[1.62, h01P[2]], [1.12, -D / 2 + 0.18]].forEach(([hx, hz]) => {
    exhaustHangerRods.push({ pos: [hx, (2.41 + H) / 2, hz], scale: [0.008, H - 2.41, 0.008] });
    exhaustBracketBoxes.push({ pos: [hx, H - 0.006, hz], scale: [0.055, 0.012, 0.055] });
  });

  // Canonical H-01 Exhaust Sleeve cylinder & wall-mounted collar flange flush on East wall (X = 4.20 m)
  const h01Sleeve = new THREE.Mesh(getCylGeo(0.14, 0.14, 0.18, 24), mats.exhaustMetal);
  h01Sleeve.rotation.z = Math.PI / 2;
  h01Sleeve.position.set(h01P[0] - 0.05, h01P[1], h01P[2]);
  exhaustGroup.add(h01Sleeve);

  const h01Flange = new THREE.Mesh(getCylGeo(0.195, 0.195, 0.026, 24), mats.h01Flange);
  h01Flange.rotation.z = Math.PI / 2;
  h01Flange.position.set(h01P[0] - 0.13, h01P[1], h01P[2]);
  exhaustGroup.add(h01Flange);

  // Square East wall mounting plate securing H-01 flush into masonry wall
  exhaustBracketBoxes.push({ pos: [h01P[0] - 0.01, h01P[1], h01P[2]], scale: [0.02, 0.42, 0.42] });
  addInstancedBoxes(exhaustGroup, mats.bracketMetal, exhaustBracketBoxes, { receiveShadow: false });
  addInstancedCyls(exhaustGroup, unitCylGeo10, mats.bracketMetal, exhaustHangerRods, { receiveShadow: false });

  // --- Electrical Conduits (STRICTLY ORTHOGONAL 90° ROUTING!), DB Panel, Cable Tray ---
  const electricalGroup = new THREE.Group();
  electricalGroup.name = 'electricalGroup';
  const elecPanelBoxes: BoxInstance[] = [];
  const elecBracketBoxes: BoxInstance[] = [];
  const elecTrayRods: CylInstance[] = [];

  const addJBox = (_parent: THREE.Object3D, x: number, y: number, z: number, sx = 0.095, sy = 0.055, sz = 0.095) => {
    elecPanelBoxes.push({ pos: [x, y, z], scale: [sx, sy, sz] });
  };

  // Main Distribution Board (DB-K204) anchored flush on West wall near South entry
  elecPanelBoxes.push({ pos: [-W / 2 + 0.055, 1.5, 0.92], scale: [0.11, 0.58, 0.4] });
  const dbDoor = new THREE.Mesh(getBoxGeo(0.016, 0.5, 0.34), mats.darkMetal);
  dbDoor.position.set(-W / 2 + 0.112, 1.5, 0.92);
  electricalGroup.add(dbDoor);
  const dbLatch = new THREE.Mesh(getBoxGeo(0.018, 0.075, 0.022), mats.chromeFaucet);
  dbLatch.position.set(-W / 2 + 0.122, 1.5, 1.05);
  electricalGroup.add(dbLatch);

  // Overhead perforated cable tray along North wall at Y = 2.66 m w/ side lip rails & hanger rods
  const trayBase = new THREE.Mesh(getBoxGeo(3.9, 0.018, 0.16), mats.elecTray);
  trayBase.position.set(0.0, 2.66, -D / 2 + 0.24);
  electricalGroup.add(trayBase);
  [-0.075, 0.075].forEach((rz) => {
    elecBracketBoxes.push({ pos: [0.0, 2.68, -D / 2 + 0.24 + rz], scale: [3.9, 0.042, 0.01] });
  });
  [-1.6, -0.5, 0.6, 1.65].forEach((bx) => {
    elecTrayRods.push({ pos: [bx, 2.73, -D / 2 + 0.24], scale: [0.007, 0.14, 0.007] });
  });

  // Main orthogonal conduit risers from DB top gland plate into North cable tray & ceiling junction box
  addTube(electricalGroup, [[-W / 2 + 0.07, 1.79, 0.84], [-W / 2 + 0.07, 2.67, 0.84], [-W / 2 + 0.07, 2.67, -D / 2 + 0.24]], 0.015, mats.elecConduit, 16, 8);
  addTube(electricalGroup, [[-W / 2 + 0.07, 1.79, 0.98], [-W / 2 + 0.07, 2.68, 0.98], [-W / 2 + 0.07, 2.68, 0.68], [-0.95, 2.68, 0.68]], 0.012, mats.elecConduit, 18, 8);
  // Saddle clip anchoring feeder riser to West wall
  addJBox(electricalGroup, -W / 2 + 0.04, 2.24, 0.91, 0.04, 0.032, 0.22);

  // STRICTLY ORTHOGONAL ceiling lighting grid feeding all 4 recessed downlights
  addJBox(electricalGroup, 0.0, 2.68, -D / 2 + 0.24, 0.12, 0.06, 0.12);
  addJBox(electricalGroup, 0.0, 2.69, -0.82);
  addJBox(electricalGroup, -0.95, 2.69, -0.82);
  addJBox(electricalGroup, 0.95, 2.69, -0.82);
  addJBox(electricalGroup, -0.95, 2.69, 0.68);
  addJBox(electricalGroup, 0.95, 2.69, 0.68);

  // Straight orthogonal runs (Z-direction then X-direction — zero diagonal lines)
  addSeg(electricalGroup, [0, 2.69, -D / 2 + 0.24], [0, 2.69, -0.82], 0.01, mats.elecConduit, 8);
  addSeg(electricalGroup, [-0.95, 2.69, -0.82], [0.95, 2.69, -0.82], 0.01, mats.elecConduit, 8);
  addSeg(electricalGroup, [-0.95, 2.69, -0.82], [-0.95, 2.69, 0.68], 0.01, mats.elecConduit, 8);
  addSeg(electricalGroup, [0.95, 2.69, -0.82], [0.95, 2.69, 0.68], 0.01, mats.elecConduit, 8);
  // Short vertical drops into each downlight canister
  downlightCoords.forEach(([lx, lz]) => {
    addSeg(electricalGroup, [lx, 2.69, lz], [lx, H + 0.02, lz], 0.009, mats.elecConduit, 8);
  });

  // Appliance circuit drop to range hood / oven junction box (orthogonal)
  addJBox(electricalGroup, hobX, 0.72, -D / 2 + 0.04, 0.12, 0.09, 0.055);
  addTube(electricalGroup, [[hobX, 2.66, -D / 2 + 0.24], [hobX, 2.66, -D / 2 + 0.045], [hobX, 0.72, -D / 2 + 0.045]], 0.012, mats.elecConduit, 14, 8);
  [1.15, 1.9].forEach((sy) => addJBox(electricalGroup, hobX, sy, -D / 2 + 0.032, 0.055, 0.024, 0.04));

  // Light switch near South entry door (strictly hidden when South wall hidden)
  const swBox = new THREE.Mesh(getBoxGeo(0.09, 0.12, 0.04), mats.elecConduit);
  swBox.position.set(doorX2 + 0.18, 1.2, D / 2 - 0.03);
  electricalGroup.add(swBox);

  // E-03 Observed twin vertical conduits anchored cleanly on North wall feeding observed socket box (X = 3.53 m)
  [-0.042, 0.042].forEach((dx) => {
    addTube(
      electricalGroup,
      [
        [e03O[0] + dx, 1.22, e03O[2] + 0.032],
        [e03O[0] + dx, 2.66, e03O[2] + 0.032],
        [e03O[0] + dx, 2.66, -D / 2 + 0.24],
      ],
      0.011,
      mats.elecConduit,
      14,
      8,
    );
  });
  [1.65, 2.2].forEach((sy) => addJBox(electricalGroup, e03O[0], sy, e03O[2] + 0.028, 0.13, 0.024, 0.038));

  addInstancedBoxes(electricalGroup, mats.elecPanel, elecPanelBoxes, { receiveShadow: false });
  addInstancedBoxes(electricalGroup, mats.bracketMetal, elecBracketBoxes, { receiveShadow: false });
  addInstancedCyls(electricalGroup, unitCylGeo10, mats.bracketMetal, elecTrayRods, { receiveShadow: false });

  // --- Cold & Hot Water Supply Plumbing + Escutcheons + Angle Valves + Canonical P-02 ---
  const plumbingGroup = new THREE.Group();
  plumbingGroup.name = 'plumbingGroup';
  const valveEscutcheons: CylInstance[] = [];
  const valveBodies: CylInstance[] = [];
  const coldHandles: BoxInstance[] = [];
  const hotHandles: BoxInstance[] = [];
  const brassClamps: BoxInstance[] = [];

  const addValveAssembly = (x: number, y: number, z: number, targetHandles: BoxInstance[]) => {
    valveEscutcheons.push({ pos: [x, y, -D / 2 + 0.008], scale: [0.036, 0.012, 0.036], rotX: Math.PI / 2 });
    valveBodies.push({ pos: [x, y, z - 0.018], scale: [0.019, 0.056, 0.019], rotX: Math.PI / 2 });
    targetHandles.push({ pos: [x, y + 0.028, z - 0.01], scale: [0.044, 0.012, 0.014] });
  };

  // Horizontal cold-water supply header entering West chase along North wall
  addTube(
    plumbingGroup,
    [
      [-W / 2 + 0.06, 0.22, -D / 2 + 0.055],
      [p02O[0] - 0.04, 0.22, -D / 2 + 0.055],
      [p02O[0] - 0.04, p02O[1], -D / 2 + 0.055],
      [p02O[0] - 0.04, counterTopY - 0.02, -D / 2 + 0.08],
    ],
    0.015,
    mats.waterCold,
    22,
    8,
  );
  // Cold tee elbow fittings
  [[p02O[0] - 0.04, 0.22], [-W / 2 + 0.52, 0.22]].forEach(([tx, ty]) => {
    valveBodies.push({ pos: [tx, ty, -D / 2 + 0.055], scale: [0.022, 0.05, 0.022], rotZ: Math.PI / 2 });
  });
  addValveAssembly(p02O[0] - 0.04, p02O[1], -D / 2 + 0.072, coldHandles);

  // Cold branch to refrigerator ice-maker stub (West) w/ shutoff cap
  addSeg(plumbingGroup, [-W / 2 + 0.52, 0.22, -D / 2 + 0.055], [-W / 2 + 0.52, 0.55, -D / 2 + 0.055], 0.012, mats.waterCold, 8);
  addValveAssembly(-W / 2 + 0.52, 0.55, -D / 2 + 0.072, coldHandles);

  // Cold branch east to dishwasher bay w/ brass cap
  addTube(
    plumbingGroup,
    [
      [p02O[0] - 0.04, 0.22, -D / 2 + 0.055],
      [-W / 2 + 1.9, 0.22, -D / 2 + 0.055],
      [-W / 2 + 1.9, 0.44, -D / 2 + 0.055],
    ],
    0.013,
    mats.waterCold,
    14,
    8,
  );
  addValveAssembly(-W / 2 + 1.9, 0.44, -D / 2 + 0.072, coldHandles);

  // Hot-water copper supply parallel slightly lower & rising into sink mixer
  addTube(
    plumbingGroup,
    [
      [-W / 2 + 0.06, 0.16, -D / 2 + 0.055],
      [p02O[0] + 0.06, 0.16, -D / 2 + 0.055],
      [p02O[0] + 0.06, p02O[1] - 0.04, -D / 2 + 0.055],
      [p02O[0] + 0.06, counterTopY - 0.02, -D / 2 + 0.08],
    ],
    0.014,
    mats.waterHot,
    22,
    8,
  );
  addValveAssembly(p02O[0] + 0.06, p02O[1] - 0.04, -D / 2 + 0.072, hotHandles);

  // Twin brass pipe clamp brackets along North wall supply headers
  [-1.6, -1.2, -0.5].forEach((cx) => {
    brassClamps.push({ pos: [cx, 0.19, -D / 2 + 0.045], scale: [0.028, 0.125, 0.052] });
  });

  addInstancedCyls(plumbingGroup, unitCylGeo16, mats.chromeFaucet, valveEscutcheons, { receiveShadow: false });
  addInstancedCyls(plumbingGroup, unitCylGeo12, mats.brassFitting, valveBodies, { receiveShadow: false });
  addInstancedBoxes(plumbingGroup, mats.waterCold, coldHandles, { receiveShadow: false });
  addInstancedBoxes(plumbingGroup, mats.waterHot, hotHandles, { receiveShadow: false });
  addInstancedBoxes(plumbingGroup, mats.brassFitting, brassClamps, { receiveShadow: false });

  // --- Wastewater Drainage, P-trap Slip-Joint Unions & Soil/Vent Stack ---
  const drainageGroup = new THREE.Group();
  drainageGroup.name = 'drainageGroup';
  const drainCollars: CylInstance[] = [];

  // Vertical 100 mm PVC soil/vent stack in NW corner service chase
  addSeg(drainageGroup, [-W / 2 + 0.11, 0, -D / 2 + 0.12], [-W / 2 + 0.11, H, -D / 2 + 0.12], 0.048, mats.drainPvc, 14);
  // Base cleanout tee & access cap near floor
  drainCollars.push({ pos: [-W / 2 + 0.11, 0.14, -D / 2 + 0.12], scale: [0.056, 0.12, 0.056] });
  const cleanoutCap = new THREE.Mesh(getCylGeo(0.042, 0.042, 0.04, 12), mats.brassFitting);
  cleanoutCap.rotation.x = Math.PI / 2;
  cleanoutCap.position.set(-W / 2 + 0.11, 0.14, -D / 2 + 0.185);
  drainageGroup.add(cleanoutCap);

  // Wall-mounted steel stack collars
  [0.65, 1.45, 2.3].forEach((cy) => {
    drainCollars.push({ pos: [-W / 2 + 0.11, cy, -D / 2 + 0.12], scale: [0.058, 0.042, 0.058] });
  });

  // Sculpted P-trap beneath sink bowl (X = 1.20) with slip-joint union nuts sloping cleanly into stack
  addTube(
    drainageGroup,
    [
      [sinkX, counterTopY - 0.22, counterZ - 0.04],
      [sinkX, 0.44, counterZ - 0.04],
      [sinkX, 0.34, counterZ - 0.11],
      [sinkX, 0.43, counterZ - 0.19],
      [sinkX + 0.14, 0.41, -D / 2 + 0.075],
      [sinkX + 0.14, 0.28, -D / 2 + 0.075],
      [-W / 2 + 0.11, 0.21, -D / 2 + 0.12],
    ],
    0.025,
    mats.drainPvc,
    28,
    10,
  );
  // Slip-joint compression union nuts & sink tailpiece strainer collar
  [[sinkX, counterTopY - 0.23, counterZ - 0.04], [sinkX, 0.47, counterZ - 0.04], [sinkX, 0.43, counterZ - 0.19]].forEach(([ux, uy, uz]) => {
    drainCollars.push({ pos: [ux, uy, uz], scale: [0.036, 0.024, 0.036] });
  });
  // Drain escutcheon flange where waste enters North chase
  drainCollars.push({ pos: [sinkX + 0.14, 0.28, -D / 2 + 0.022], scale: [0.045, 0.018, 0.045], rotX: Math.PI / 2 });

  // Dishwasher standpipe tee connecting cleanly into drain branch w/ sanitary collar
  addSeg(drainageGroup, [-W / 2 + 1.82, 0.26, -D / 2 + 0.075], [-W / 2 + 1.82, 0.56, -D / 2 + 0.075], 0.022, mats.drainPvc, 10);
  addSeg(drainageGroup, [sinkX + 0.14, 0.28, -D / 2 + 0.075], [-W / 2 + 1.82, 0.26, -D / 2 + 0.075], 0.022, mats.drainPvc, 10);
  drainCollars.push({ pos: [-W / 2 + 1.82, 0.26, -D / 2 + 0.075], scale: [0.032, 0.048, 0.032], rotZ: Math.PI / 2 });

  addInstancedCyls(drainageGroup, unitCylGeo16, mats.bracketMetal, drainCollars, { receiveShadow: false });

  // ===========================================================================
  // 5. CANONICAL MARKER GROUPS (EXACT MEP-K204 positions — NEVER alter!)
  // ===========================================================================
  const plannedMarkersGroup = new THREE.Group();
  plannedMarkersGroup.name = 'plannedMarkersGroup';
  const observedMarkersGroup = new THREE.Group();
  observedMarkersGroup.name = 'observedMarkersGroup';
  const issueMarkersGroup = new THREE.Group();
  issueMarkersGroup.name = 'issueMarkersGroup';

  // --- E-03 Planned (3.35, 1.15, 3.60) & Observed (3.53, 1.15, 3.60) ---
  const e03GhostGeo = trackGeo(new THREE.BoxGeometry(0.185, 0.145, 0.064));
  const e03Ghost = new THREE.Mesh(e03GhostGeo, mats.designCyanFill);
  e03Ghost.position.set(e03P[0], e03P[1], e03P[2] + 0.036);
  plannedMarkersGroup.add(e03Ghost);
  const e03GhostEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(e03GhostGeo)), mats.designCyanEdge);
  e03GhostEdges.position.copy(e03Ghost.position);
  plannedMarkersGroup.add(e03GhostEdges);
  // Planned vertical conduit hint (hidden cleanly in Finished Interior so upper cabinet isn't pierced)
  const e03PlannedConduit = addSeg(
    plannedMarkersGroup,
    [e03P[0], e03P[1] + 0.07, e03P[2] + 0.036],
    [e03P[0], H - 0.14, e03P[2] + 0.036],
    0.01,
    mats.routeCyan,
    8,
  );

  // Observed E-03 red socket box (Deviation!)
  const e03Box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.06)), mats.deviationRed);
  e03Box.position.set(e03O[0], e03O[1], e03O[2] + 0.035);
  observedMarkersGroup.add(e03Box);
  const e03Plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.095, 0.02)), mats.darkMetal);
  e03Plate.position.set(e03O[0], e03O[1], e03O[2] + 0.066);
  observedMarkersGroup.add(e03Plate);

  // 180 mm Deviation caliper bracket between E-03 planned & observed
  const devBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.022, 0.022)), mats.deviationRed);
  devBar.position.set((e03P[0] + e03O[0]) / 2, e03P[1] + 0.18, e03P[2] + 0.085);
  issueMarkersGroup.add(devBar);
  [e03P[0], e03O[0]].forEach((vx) => {
    const tick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.12, 0.018)), mats.deviationRed);
    tick.position.set(vx, e03P[1] + 0.14, e03P[2] + 0.085);
    issueMarkersGroup.add(tick);
  });

  // --- P-02 Planned (1.20, 0.55, 3.60) & Observed (1.22, 0.56, 3.60) ---
  const p02GhostGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.09));
  const p02GhostEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(p02GhostGeo)), mats.designCyanEdge);
  p02GhostEdges.position.set(p02P[0], p02P[1], p02P[2] + 0.055);
  plannedMarkersGroup.add(p02GhostEdges);

  const p02Valve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 16)), mats.toleranceGreen);
  p02Valve.rotation.x = Math.PI / 2;
  p02Valve.position.set(p02O[0], p02O[1], p02O[2] + 0.068);
  observedMarkersGroup.add(p02Valve);

  const p02TolRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.05, 0.008, 8, 24)), mats.toleranceGreen);
  p02TolRing.position.set(p02P[0], p02P[1], p02P[2] + 0.095);
  issueMarkersGroup.add(p02TolRing);

  // --- H-01 Planned (4.20, 2.30, 2.15) ONLY (NO observed marker!) ---
  const h01InspectGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.46, 0.46));
  const h01Inspect = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(h01InspectGeo)), mats.designCyanEdge);
  h01Inspect.position.set(h01P[0] - 0.1, h01P[1], h01P[2]);
  plannedMarkersGroup.add(h01Inspect);

  // Hit target proxies for raycasting selection (shared invisible material)
  const makeHit = (id: 'E-03' | 'P-02' | 'H-01', sx: number, sy: number, sz: number, px: number, py: number, pz: number, parent: THREE.Group) => {
    const m = new THREE.Mesh(getBoxGeo(sx, sy, sz), mats.hitProxy);
    m.position.set(px, py, pz);
    m.userData.componentId = id;
    parent.add(m);
    hitMeshes.push(m);
  };
  makeHit('E-03', 0.62, 0.68, 0.28, (e03P[0] + e03O[0]) / 2, e03O[1], e03O[2] + 0.1, observedMarkersGroup);
  makeHit('P-02', 0.5, 0.65, 0.34, p02O[0], p02O[1], p02O[2] + 0.12, observedMarkersGroup);
  makeHit('H-01', 0.48, 0.58, 0.58, h01P[0] - 0.12, h01P[1], h01P[2], plannedMarkersGroup);

  // Merge static direct-child meshes sharing the same material per visibility group
  // Slashes WebGL draw calls drastically (~4-6x fewer state switches per frame)
  const mergeStaticChildrenByMaterial = (
    group: THREE.Group,
    exclude: Set<THREE.Object3D>,
    onRegister?: (mesh: THREE.Mesh, original: THREE.Material) => void,
  ) => {
    group.updateMatrixWorld(true);
    const buckets = new Map<
      string,
      {
        mat: THREE.Material;
        castShadow: boolean;
        receiveShadow: boolean;
        meshes: THREE.Mesh[];
      }
    >();

    for (const child of [...group.children]) {
      if (exclude.has(child)) continue;
      if (!(child instanceof THREE.Mesh)) continue;
      if (child instanceof THREE.InstancedMesh) continue;
      if (Array.isArray(child.material)) continue;
      if (child.userData?.componentId) continue;
      const mat = child.material;
      const key = `${mat.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) {
        b = { mat, castShadow: child.castShadow, receiveShadow: child.receiveShadow, meshes: [] };
        buckets.set(key, b);
      }
      b.meshes.push(child);
    }

    buckets.forEach((b) => {
      if (b.meshes.length < 2) return;
      const geos: THREE.BufferGeometry[] = [];
      for (const m of b.meshes) {
        m.updateMatrix();
        const cloned = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        cloned.applyMatrix4(m.matrix);
        // Ensure consistent attributes (keep position, normal, uv)
        if (!cloned.getAttribute('normal')) cloned.computeVertexNormals();
        const uv = cloned.getAttribute('uv');
        if (!uv) {
          const count = cloned.getAttribute('position').count;
          cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
        }
        for (const attr of Object.keys(cloned.attributes)) {
          if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
            cloned.deleteAttribute(attr);
          }
        }
        geos.push(cloned);
      }
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) return;
      trackGeo(merged);
      const mergedMesh = new THREE.Mesh(merged, b.mat);
      mergedMesh.castShadow = b.castShadow;
      mergedMesh.receiveShadow = b.receiveShadow;
      b.meshes.forEach((m) => group.remove(m));
      group.add(mergedMesh);
      if (onRegister) onRegister(mergedMesh, b.mat);
    });
  };

  // Mark wall-switch mesh so it stays independently toggleable when south wall hides
  const excludeCommon = new Set<THREE.Object3D>([swBox, eastGlass, skyCard]);
  if (e03PlannedConduit) excludeCommon.add(e03PlannedConduit);

  // Merge MEP groups (no material-swap registration needed)
  mergeStaticChildrenByMaterial(hvacGroup, excludeCommon);
  mergeStaticChildrenByMaterial(exhaustGroup, excludeCommon);
  mergeStaticChildrenByMaterial(electricalGroup, excludeCommon);
  mergeStaticChildrenByMaterial(plumbingGroup, excludeCommon);
  mergeStaticChildrenByMaterial(drainageGroup, excludeCommon);
  mergeStaticChildrenByMaterial(stagingPropsGroup, excludeCommon);

  // Helper to merge solid-mesh groups while keeping material-swap lists exact
  const mergeAndRebuildList = <T extends { mesh: THREE.Mesh; original: THREE.Material | THREE.Material[] }>(
    group: THREE.Group,
    list: T[],
    makeEntry: (mesh: THREE.Mesh, original: THREE.Material | THREE.Material[]) => T,
    excludeSet: Set<THREE.Object3D>,
  ): T[] => {
    const kept = new Set<THREE.Mesh>();
    const untouched: T[] = [];
    for (const entry of list) {
      if (
        entry.mesh.parent !== group ||
        excludeSet.has(entry.mesh) ||
        entry.mesh instanceof THREE.InstancedMesh ||
        Array.isArray(entry.original)
      ) {
        kept.add(entry.mesh);
        untouched.push(entry);
      }
    }
    const mergedEntries: T[] = [];
    const trackedOrig = new Set<THREE.Mesh>(list.map((l) => l.mesh));
    mergeStaticChildrenByMaterial(group, new Set([...excludeSet, ...kept]), (mergedMesh, original) => {
      mergedEntries.push(makeEntry(mergedMesh, original));
    });
    // Re-add any single unmerged meshes from original list that remain direct children of group
    for (const entry of list) {
      if (kept.has(entry.mesh)) continue;
      if (entry.mesh.parent === group && trackedOrig.has(entry.mesh)) {
        untouched.push(entry);
      }
    }
    return [...untouched, ...mergedEntries];
  };

  const nextCabinetSolid = mergeAndRebuildList(
    cabinetryGroup,
    cabinetSolidMeshes,
    (mesh, original) => ({ mesh, original }),
    excludeCommon,
  );
  const nextApplianceSolid = mergeAndRebuildList(
    applianceGroup,
    applianceSolidMeshes,
    (mesh, original) => ({ mesh, original }),
    excludeCommon,
  );
  const nextCeilingSolid = mergeAndRebuildList(
    ceilingGroup,
    ceilingSolidMeshes,
    (mesh, original) => ({ mesh, original }),
    excludeCommon,
  );
  const nextWallSolid: KitchenBuiltGroups['wallSolidMeshes'] = [];
  (['north', 'east', 'south', 'west'] as const).forEach((w) => {
    const entries = wallSolidMeshes.filter((e) => e.wall === w);
    const merged = mergeAndRebuildList(
      walls[w],
      entries,
      (mesh, original) => ({ mesh, wall: w, original }),
      excludeCommon,
    );
    nextWallSolid.push(...merged);
  });

  return {
    architecturalGroup,
    walls,
    ceilingGroup,
    wallSolidMeshes: nextWallSolid,
    ceilingSolidMeshes: nextCeilingSolid,
    cabinetryGroup,
    cabinetSolidMeshes: nextCabinetSolid,
    applianceGroup,
    applianceSolidMeshes: nextApplianceSolid,
    stagingPropsGroup,
    southSwitchMesh: swBox,
    e03PlannedConduit,
    hvacGroup,
    exhaustGroup,
    electricalGroup,
    plumbingGroup,
    drainageGroup,
    plannedMarkersGroup,
    observedMarkersGroup,
    issueMarkersGroup,
    hitMeshes,
    counterY: counterTopY,
  };
}
