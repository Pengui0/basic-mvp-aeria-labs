import * as THREE from 'three';

export interface KitchenMaterialLibrary {
  floorTile: THREE.MeshStandardMaterial;
  slabEdge: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  wallNorthDatum: THREE.MeshStandardMaterial;
  wallTranslucent: THREE.MeshBasicMaterial;
  ceilingMat: THREE.MeshStandardMaterial;
  ceilingTranslucent: THREE.MeshBasicMaterial;
  skirtingMat: THREE.MeshStandardMaterial;
  cabinetOak: THREE.MeshStandardMaterial;
  cabinetUpperMat: THREE.MeshStandardMaterial;
  cabinetInteriorMat: THREE.MeshStandardMaterial;
  cabinetPlinthMat: THREE.MeshStandardMaterial;
  cabinetGhostMat: THREE.MeshBasicMaterial;
  counterQuartz: THREE.MeshStandardMaterial;
  backsplashTile: THREE.MeshStandardMaterial;
  stainlessBrushed: THREE.MeshStandardMaterial;
  chromeFaucet: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  ovenGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshBasicMaterial;
  skyBackdrop: THREE.MeshBasicMaterial;
  doorWalnut: THREE.MeshStandardMaterial;
  ledEmit: THREE.MeshStandardMaterial;
  ceramicCream: THREE.MeshStandardMaterial;
  ceramicSage: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  // Engineering / MEP visualization identifier materials (muted, non-neon)
  hvacSupply: THREE.MeshLambertMaterial;
  hvacReturn: THREE.MeshLambertMaterial;
  exhaustMetal: THREE.MeshLambertMaterial;
  elecConduit: THREE.MeshLambertMaterial;
  elecTray: THREE.MeshLambertMaterial;
  elecPanel: THREE.MeshLambertMaterial;
  waterCold: THREE.MeshLambertMaterial;
  waterHot: THREE.MeshLambertMaterial;
  brassFitting: THREE.MeshLambertMaterial;
  drainPvc: THREE.MeshLambertMaterial;
  bracketMetal: THREE.MeshLambertMaterial;
  h01Flange: THREE.MeshLambertMaterial;
  hitProxy: THREE.MeshBasicMaterial;
  // Canonical marker materials
  designCyanFill: THREE.MeshBasicMaterial;
  designCyanEdge: THREE.LineBasicMaterial;
  observedAmber: THREE.MeshStandardMaterial;
  deviationRed: THREE.MeshStandardMaterial;
  toleranceGreen: THREE.MeshStandardMaterial;
  routeCyan: THREE.MeshBasicMaterial;
  disposeAll: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeFloorTileTextures(maxAniso: number, roomW: number, roomD: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const rnd = seededRand(42);
  ctx.fillStyle = '#9D968B';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const tiles = 2; // 2x2 tiles per repeat = 600x600mm tiles
  const step = size / tiles;
  const grout = 6;
  const baseTones = [
    [176, 168, 155],
    [168, 160, 147],
    [182, 174, 161],
    [164, 157, 145],
  ];

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const [r, g, bl] = baseTones[(ty * tiles + tx) % baseTones.length];
      const x0 = tx * step + grout / 2;
      const y0 = ty * step + grout / 2;
      const w = step - grout;
      const h = step - grout;

      const grad = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
      grad.addColorStop(0, `rgb(${r + 5}, ${g + 4}, ${bl + 3})`);
      grad.addColorStop(0.55, `rgb(${r}, ${g}, ${bl})`);
      grad.addColorStop(1, `rgb(${r - 6}, ${g - 6}, ${bl - 5})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, w, h);

      // Subtle mineral veining & speckles
      for (let i = 0; i < 65; i++) {
        const px = x0 + rnd() * w;
        const py = y0 + rnd() * h;
        const sw = 8 + rnd() * 34;
        const sh = 1 + rnd() * 3;
        ctx.fillStyle = rnd() > 0.45 ? 'rgba(130, 122, 110, 0.08)' : 'rgba(245, 241, 234, 0.12)';
        ctx.fillRect(px, py, Math.min(sw, x0 + w - px), sh);
      }

      // Bump raised face
      bCtx.fillStyle = '#E6E6E6';
      bCtx.fillRect(x0, y0, w, h);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(roomW / 1.2, roomD / 1.2);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(roomW / 1.2, roomD / 1.2);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function makePlasterTexture(maxAniso: number, withDatum: boolean, roomH: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rnd = seededRand(withDatum ? 101 : 102);

  // Warm architectural greige-putty plaster (distinct from crisp ceiling & millwork)
  ctx.fillStyle = '#CAC1B3';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const w = 16 + rnd() * 44;
    const h = 4 + rnd() * 14;
    ctx.fillStyle =
      rnd() > 0.5 ? 'rgba(150, 140, 126, 0.065)' : 'rgba(248, 244, 238, 0.07)';
    ctx.fillRect(x, y, w, h);
  }

  if (withDatum) {
    const yLine = size * (1 - 1.15 / roomH);
    ctx.strokeStyle = 'rgba(14, 116, 144, 0.25)';
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, yLine);
    ctx.lineTo(size, yLine);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWoodGrainTextures(maxAniso: number, baseRgb: [number, number, number], seed: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const rnd = seededRand(seed);
  ctx.fillStyle = `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#B8B8B8';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 190; i++) {
    const yBase = (i / 190) * size;
    const amp = 1.5 + rnd() * 3.5;
    const freq = 0.008 + rnd() * 0.012;
    const phase = rnd() * Math.PI * 2;
    const dark = rnd() > 0.35;
    ctx.strokeStyle = dark
      ? `rgba(${baseRgb[0] - 42}, ${baseRgb[1] - 35}, ${baseRgb[2] - 28}, ${0.14 + rnd() * 0.2})`
      : `rgba(${Math.min(255, baseRgb[0] + 24)}, ${Math.min(255, baseRgb[1] + 20)}, ${Math.min(255, baseRgb[2] + 15)}, ${0.12 + rnd() * 0.14})`;
    ctx.lineWidth = 1 + rnd() * 2.4;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    bCtx.strokeStyle = dark ? 'rgba(110,110,110,0.3)' : 'rgba(215,215,215,0.28)';
    bCtx.lineWidth = ctx.lineWidth;
    bCtx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      if (x === 0) bCtx.moveTo(x, y);
      else bCtx.lineTo(x, y);
    }
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function makeBacksplashSubwayTextures(maxAniso: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const rnd = seededRand(303);
  ctx.fillStyle = '#8F887E';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  const g = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? cw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + g / 2;
      const y = r * rh + g / 2;
      const tone = 208 + Math.floor((rnd() - 0.5) * 14);
      ctx.fillStyle = `rgb(${tone}, ${tone - 3}, ${tone - 8})`;
      ctx.fillRect(x, y, cw - g, rh - g);

      const hl = ctx.createLinearGradient(x, y, x, y + rh - g);
      hl.addColorStop(0, 'rgba(255,255,255,0.22)');
      hl.addColorStop(1, 'rgba(130,120,108,0.08)');
      ctx.fillStyle = hl;
      ctx.fillRect(x, y, cw - g, rh - g);

      bCtx.fillStyle = '#ECECEC';
      bCtx.fillRect(x, y, cw - g, rh - g);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 0.85);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.2, 0.85);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function makeQuartzTexture(maxAniso: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rnd = seededRand(505);

  ctx.fillStyle = '#D7D2C8';
  ctx.fillRect(0, 0, size, size);

  // Soft marble / quartz veins
  for (let v = 0; v < 22; v++) {
    let x = rnd() * size;
    let y = rnd() * size;
    ctx.strokeStyle =
      v % 3 === 0 ? 'rgba(118, 114, 108, 0.22)' : 'rgba(155, 148, 138, 0.14)';
    ctx.lineWidth = 0.8 + rnd() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += 24 + (rnd() - 0.35) * 30;
      y += (rnd() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(95,90,82,0.06)';
    ctx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 0.7);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBrushedMetalTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rnd = seededRand(707);

  ctx.fillStyle = '#C4C9CF';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const alpha = 0.03 + rnd() * 0.09;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,88,96,${alpha})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeDaylightSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#A6CCE8');
  grad.addColorStop(0.55, '#DCEAF5');
  grad.addColorStop(0.82, '#F7EFE0');
  grad.addColorStop(1, '#CFD8CE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle distant horizon greenery & apartment silhouette
  ctx.fillStyle = 'rgba(130, 148, 134, 0.35)';
  ctx.fillRect(0, 212, 256, 44);
  ctx.fillStyle = 'rgba(182, 194, 206, 0.45)';
  ctx.fillRect(28, 178, 42, 36);
  ctx.fillRect(156, 166, 56, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, 'rgba(20, 18, 14, 0.42)');
  grad.addColorStop(0.65, 'rgba(20, 18, 14, 0.16)');
  grad.addColorStop(1, 'rgba(20, 18, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createKitchenMaterials(
  maxAniso: number,
  isSoftwareGl: boolean,
  roomW: number,
  roomD: number,
  roomH: number,
): KitchenMaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const tTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const floorMaps = makeFloorTileTextures(maxAniso, roomW, roomD);
  tTex(floorMaps.map);
  floorMaps.bumpMap.dispose();

  const plasterDatum = tTex(makePlasterTexture(maxAniso, true, roomH));
  const plasterPlain = tTex(makePlasterTexture(maxAniso, false, roomH));

  const oakMaps = makeWoodGrainTextures(maxAniso, [164, 124, 84], 201);
  tTex(oakMaps.map);
  oakMaps.bumpMap.dispose();

  const walnutMaps = makeWoodGrainTextures(maxAniso, [104, 74, 52], 209);
  tTex(walnutMaps.map);
  walnutMaps.bumpMap.dispose();

  const backsplashMaps = makeBacksplashSubwayTextures(maxAniso);
  tTex(backsplashMaps.map);
  backsplashMaps.bumpMap.dispose();

  const quartzMap = tTex(makeQuartzTexture(maxAniso));
  const brushedMap = tTex(makeBrushedMetalTexture(maxAniso));
  const skyMap = tTex(makeDaylightSkyTexture());
  const shadowMap = tTex(makeContactShadowTexture());

  const lib: KitchenMaterialLibrary = {
    floorTile: tMat(
      new THREE.MeshStandardMaterial({
        map: floorMaps.map,
        roughness: 0.52,
        metalness: 0.04,
      }),
    ),
    slabEdge: tMat(
      new THREE.MeshStandardMaterial({ color: '#474F59', roughness: 0.84, metalness: 0.06 }),
    ),
    wallPlaster: tMat(
      new THREE.MeshStandardMaterial({
        map: plasterPlain,
        roughness: 0.9,
        metalness: 0.01,
      }),
    ),
    wallNorthDatum: tMat(
      new THREE.MeshStandardMaterial({
        map: plasterDatum,
        roughness: 0.9,
        metalness: 0.01,
      }),
    ),
    wallTranslucent: tMat(
      new THREE.MeshBasicMaterial({
        color: '#D8D3CA',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    ),
    ceilingMat: tMat(
      new THREE.MeshStandardMaterial({ color: '#EBE6DE', roughness: 0.92, metalness: 0.01 }),
    ),
    ceilingTranslucent: tMat(
      new THREE.MeshBasicMaterial({
        color: '#D5D8DC',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    ),
    skirtingMat: tMat(
      new THREE.MeshStandardMaterial({ color: '#4E555E', roughness: 0.55, metalness: 0.08 }),
    ),
    cabinetOak: tMat(
      new THREE.MeshStandardMaterial({
        map: oakMaps.map,
        roughness: 0.52,
        metalness: 0.02,
      }),
    ),
    cabinetUpperMat: tMat(
      new THREE.MeshStandardMaterial({
        color: '#828B86', // refined architectural muted sage-slate lacquer
        roughness: 0.42,
        metalness: 0.05,
      }),
    ),
    cabinetInteriorMat: tMat(
      new THREE.MeshStandardMaterial({ color: '#B8B2A7', roughness: 0.72, metalness: 0.02 }),
    ),
    cabinetPlinthMat: tMat(
      new THREE.MeshStandardMaterial({ color: '#272D36', roughness: 0.56, metalness: 0.22 }),
    ),
    cabinetGhostMat: tMat(
      new THREE.MeshBasicMaterial({
        color: '#C7CCD2',
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    ),
    counterQuartz: tMat(
      new THREE.MeshStandardMaterial({
        map: quartzMap,
        roughness: 0.24,
        metalness: 0.04,
      }),
    ),
    backsplashTile: tMat(
      new THREE.MeshStandardMaterial({
        map: backsplashMaps.map,
        roughness: 0.26,
        metalness: 0.04,
      }),
    ),
    stainlessBrushed: tMat(
      new THREE.MeshStandardMaterial({
        map: brushedMap,
        color: '#D6DBE0',
        roughness: 0.26,
        metalness: 0.86,
      }),
    ),
    chromeFaucet: tMat(
      new THREE.MeshStandardMaterial({
        color: '#9BA5B1',
        roughness: 0.18,
        metalness: 0.92,
      }),
    ),
    darkMetal: tMat(
      new THREE.MeshStandardMaterial({ color: '#232A34', roughness: 0.42, metalness: 0.65 }),
    ),
    ovenGlass: tMat(
      new THREE.MeshStandardMaterial({
        color: '#11161E',
        roughness: 0.1,
        metalness: 0.35,
      }),
    ),
    windowGlass: tMat(
      new THREE.MeshBasicMaterial({
        color: '#DCEEFB',
        transparent: true,
        opacity: isSoftwareGl ? 0.26 : 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    skyBackdrop: tMat(new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.DoubleSide })),
    doorWalnut: tMat(
      new THREE.MeshStandardMaterial({
        map: walnutMaps.map,
        roughness: 0.5,
        metalness: 0.02,
      }),
    ),
    ledEmit: tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF6E3',
        emissive: '#FFE0AE',
        emissiveIntensity: 1.65,
        roughness: 0.25,
      }),
    ),
    ceramicCream: tMat(
      new THREE.MeshStandardMaterial({ color: '#E8E1D5', roughness: 0.32, metalness: 0.03 }),
    ),
    ceramicSage: tMat(
      new THREE.MeshStandardMaterial({ color: '#6E7F72', roughness: 0.46, metalness: 0.02 }),
    ),
    contactShadow: tMat(
      new THREE.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      }),
    ),
    // Distinct engineering system colors (visualization identifiers only)
    // MeshLambertMaterial skips expensive GGX specular + PMREM env lookups per pixel on MEP runs
    hvacSupply: tMat(new THREE.MeshLambertMaterial({ color: '#4A7C9B' })),
    hvacReturn: tMat(new THREE.MeshLambertMaterial({ color: '#5A8F89' })),
    exhaustMetal: tMat(new THREE.MeshLambertMaterial({ color: '#7D8B99' })),
    elecConduit: tMat(new THREE.MeshLambertMaterial({ color: '#C47A2C' })),
    elecTray: tMat(new THREE.MeshLambertMaterial({ color: '#6B7280' })),
    elecPanel: tMat(new THREE.MeshLambertMaterial({ color: '#334155' })),
    waterCold: tMat(new THREE.MeshLambertMaterial({ color: '#2D6DA3' })),
    waterHot: tMat(new THREE.MeshLambertMaterial({ color: '#B85D3B' })),
    brassFitting: tMat(new THREE.MeshLambertMaterial({ color: '#B89B54' })),
    drainPvc: tMat(new THREE.MeshLambertMaterial({ color: '#3B434F' })),
    bracketMetal: tMat(new THREE.MeshLambertMaterial({ color: '#5C6672' })),
    h01Flange: tMat(new THREE.MeshLambertMaterial({ color: '#0E7490' })),
    hitProxy: tMat(new THREE.MeshBasicMaterial({ visible: false })),
    designCyanFill: tMat(
      new THREE.MeshBasicMaterial({
        color: '#0E7490',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
    designCyanEdge: tMat(
      new THREE.LineBasicMaterial({ color: '#0E7490', transparent: true, opacity: 0.95 }),
    ),
    observedAmber: tMat(
      new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.4, metalness: 0.22 }),
    ),
    deviationRed: tMat(
      new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.36, metalness: 0.22 }),
    ),
    toleranceGreen: tMat(
      new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.4, metalness: 0.2 }),
    ),
    routeCyan: tMat(
      new THREE.MeshBasicMaterial({ color: '#06B6D4', transparent: true, opacity: 0.72 }),
    ),
    disposeAll() {
      disposables.forEach((d) => d.dispose());
    },
  };

  return lib;
}
