import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TILE = 8;
const AMBER = 0xffb252;
const MINT = 0x74ffe5;
const CORAL = 0xf97855;
const TAU = Math.PI * 2;
const SIDES = [-1, 1];
const VIOLET = 0xae84ff;
const GOLD = 0xffcf78;
const WALK_ARMOR = [0x457fac, 0x64a1cb, 0x5ba9d6, 0x417faf];
const DRIVE_ARMOR = [0x785bc6, 0x9c6ac7, 0x767ad1, 0x6952ac];
const HORDE_ARMOR = [0xe45046, 0xf27649, 0xc64943, 0x9f3747];
const CROWD_LIMIT = 126;
const MISSION_LIGHT = [
  { sky: ['#231a2c', '#6a3b50', '#cb725d', '#e68c6a', '#644352'], glow: '#ffc49a', fade: '#ef9a74a0', fog: 0xaf6b66, hemi: 0xc7d8fe, ground: 0xaa5440, sun: 0xffb892, bounce: 0x9bc8ff },
  { sky: ['#352236', '#743b43', '#e17d4f', '#edaa65', '#744153'], glow: '#ffcf83', fade: '#ed9c62aa', fog: 0x995844, hemi: 0xffdbc2, ground: 0x9b422b, sun: 0xffaa63, bounce: 0xcf9bbf },
  { sky: ['#13182b', '#302449', '#605b95', '#8c82be', '#615074'], glow: '#d1b6ff', fade: '#a28de997', fog: 0x675285, hemi: 0x9accff, ground: 0x6c448b, sun: 0x8dabff, bounce: 0xb5a4fb },
];

function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function paintTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function paintSky(ctx, width, height, theme = MISSION_LIGHT[0]) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  const stops = [0, .17, .34, .56, 1];
  for (let i = 0; i < stops.length; i++) gradient.addColorStop(stops[i], theme.sky[i]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const x = width * .28;
  const y = height * .16;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, width * .53);
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(.28, theme.fade);
  glow.addColorStop(1, '#e78a6800');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  const random = seeded(978);
  for (let i = 0; i < 100; i++) {
    const cloudX = random() * width;
    const cloudY = random() ** 1.4 * height * .61;
    const radius = 35 + random() * 160;
    const streak = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    streak.addColorStop(0, i % 4 ? '#37294128' : '#ffc5a14b');
    streak.addColorStop(1, '#49304d00');
    ctx.save();
    ctx.translate(cloudX, cloudY);
    ctx.rotate(-.08);
    ctx.scale(1, .032 + random() * .14);
    ctx.fillStyle = streak;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }
}

function paintDeck(ctx, width, height) {
  const random = seeded(335);
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const tone = 57 + Math.sin(x * .041 + y * .009) * 5 + Math.sin(y * .082 - x * .028) * 4 + random() * 22;
      image.data[i] = tone;
      image.data[i + 1] = tone + 5;
      image.data[i + 2] = tone + 10;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 170; i++) {
    const x = random() * width;
    const y = random() * height;
    const r = 5 + random() * 42;
    const stain = ctx.createRadialGradient(x, y, 1, x, y, r);
    stain.addColorStop(0, i % 3 === 0 ? '#aa754960' : '#16192457');
    stain.addColorStop(1, '#00000000');
    ctx.fillStyle = stain;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#171b23';
  ctx.strokeRect(20, 11, width - 40, height - 22);
  ctx.strokeRect(27, 18, width - 54, height - 36);
  ctx.strokeStyle = '#a4acb63a';
  ctx.strokeRect(29, 20, width - 58, height - 40);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 ? '#c2b6a038' : '#0e131a65';
    ctx.fillRect(random() * width, random() * height, 1 + random() * 12, .5 + random());
  }
  for (const x of [18, width - 18]) {
    for (const y of [17, 29, 118, 256, 394, height - 17, height - 29]) {
      ctx.beginPath();
      ctx.fillStyle = '#171b20';
      ctx.arc(x, y, 4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = '#c9c2af76';
      ctx.arc(x - .5, y - .7, 2.5, Math.PI, TAU);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#9eaba46a';
  ctx.font = '700 15px monospace';
  ctx.fillText('R-07 / DECK', 41, 49);
  ctx.fillRect(41, 55, 55, 1);
}

function canyonGeometry() {
  const random = seeded(7842);
  const sides = 11;
  const levels = [-.5, -.29, -.18, .03, .13, .29, .43, .5];
  const tones = [.55, .75, .57, .78, .64, .82, .91, .91];
  const widths = [1, .93, .95, .84, .87, .73, .64, .50];
  const points = Array.from({ length: sides }, () => .84 + random() * .28);
  const rings = levels.map((level, row) => points.map((point, side) => {
    const angle = side / sides * TAU;
    const radius = widths[row] * point * (.88 + random() * .22) * .5;
    return [Math.cos(angle) * radius + Math.sin(row * 2.5) * .06, level + (random() - .5) * .058, Math.sin(angle) * radius];
  }));
  const positions = [];
  const colors = [];
  const face = (a, b, c, tone) => {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tone, tone * .93, tone * .94);
  };
  for (let y = 0; y < rings.length - 1; y++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const tone = tones[y] * (.88 + random() * .23);
      face(rings[y][i], rings[y + 1][i], rings[y][j], tone);
      face(rings[y][j], rings[y + 1][i], rings[y + 1][j], tone * .98);
    }
  }
  const top = rings.at(-1);
  for (let i = 0; i < sides; i++) face(top[(i + 1) % sides], top[i], [0, .51, 0], .89 + random() * .11);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function gateTexture(text, accent) {
  return paintTexture(256, 128, (ctx, w, h) => {
    ctx.beginPath();
    const outline = [[7, 28], [31, 8], [225, 8], [249, 28], [249, 100], [225, 120], [31, 120], [7, 100]];
    ctx.moveTo(...outline[0]);
    for (const point of outline.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = '#0a1822';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.globalAlpha = .34;
    ctx.fillStyle = accent;
    ctx.fillRect(23, 42, 3, 44);
    ctx.fillRect(w - 26, 42, 3, 44);
    ctx.globalAlpha = 1;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#f1fff7';
    ctx.font = '900 75px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 5);
  });
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, .6, .1, 165);
  const sky = paintTexture(640, 960, paintSky);
  scene.background = sky;
  scene.fog = new THREE.FogExp2(0xaf6b66, .016);
  const hemi = new THREE.HemisphereLight(0xc7d8fe, 0xaa5440, 1.45);
  const sun = new THREE.DirectionalLight(0xffb892, 2.35);
  sun.position.set(-12, 7, -14);
  const bounce = new THREE.DirectionalLight(0x9bc8ff, 1.16);
  bounce.position.set(8, 5, 12);
  scene.add(hemi, sun, bounce);

  const textures = new Set([sky]);
  const geometries = new Set();
  const materials = new Set();
  const remember = (set, resource) => {
    set.add(resource);
    return resource;
  };
  const box = remember(geometries, new THREE.BoxGeometry());
  const armor = remember(geometries, new RoundedBoxGeometry(1, 1, 1, 1, .17));
  const shape = new THREE.Shape();
  shape.moveTo(-.37, -.37);
  shape.lineTo(.37, -.37);
  shape.lineTo(.37, .37);
  shape.lineTo(-.37, .37);
  shape.closePath();
  const block = remember(geometries, new THREE.ExtrudeGeometry(shape, {
    depth: .74, bevelThickness: .13, bevelSize: .13, bevelSegments: 1,
  }).center());

  const simpleBox = box.toNonIndexed();
  function modelPart(geometry, sx, sy, sz, x, y, z, shade) {
    const part = geometry.clone().scale(sx, sy, sz).translate(x, y, z);
    const data = new Float32Array(part.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) {
      data[i] = shade;
      data[i + 1] = shade;
      data[i + 2] = shade;
    }
    part.setAttribute('color', new THREE.BufferAttribute(data, 3));
    return part;
  }
  function makeModel(parts) {
    const geometry = remember(geometries, mergeGeometries(parts));
    for (const part of parts) part.dispose();
    return geometry;
  }
  const cadetModel = makeModel([
    modelPart(block, .47, .35, .35, 0, .54, 0, .90),
    modelPart(block, .39, .33, .35, 0, .772, -.009, 1),
    modelPart(simpleBox, .24, .17, .083, 0, .769, .166, .34),
    modelPart(simpleBox, .276, .23, .12, 0, .50, .184, .54),
    modelPart(simpleBox, .162, .32, .234, -.126, .162, -.022, .62),
    modelPart(simpleBox, .162, .32, .234, .126, .162, .021, .62),
    modelPart(simpleBox, .145, .35, .246, -.263, .489, 0, .81),
    modelPart(simpleBox, .146, .35, .33, .263, .489, -.048, .70),
  ]);
  const swarmModel = makeModel([
    modelPart(block, .72, .27, .51, 0, .01, 0, .85),
    modelPart(block, .42, .17, .39, 0, .174, -.039, 1),
    modelPart(simpleBox, .29, .16, .34, -.392, -.042, -.052, .60),
    modelPart(simpleBox, .29, .16, .34, .392, -.042, -.052, .60),
  ]);
  simpleBox.dispose();
  const orb = remember(geometries, new THREE.IcosahedronGeometry(.5));
  const cylinder = remember(geometries, new THREE.CylinderGeometry(.5, .5, 1, 9));
  const plane = remember(geometries, new THREE.PlaneGeometry());
  const ring = remember(geometries, new THREE.RingGeometry(.42, .5, 24));
  const hex = remember(geometries, new THREE.RingGeometry(.424, .5, 6));
  const cliff = remember(geometries, canyonGeometry());
  const halo = remember(textures, paintTexture(96, 96, (ctx, w) => {
    const gradient = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(.12, '#ffffffdf');
    gradient.addColorStop(.28, '#ffffff85');
    gradient.addColorStop(.52, '#ffffff42');
    gradient.addColorStop(.74, '#ffffff16');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, w);
  }));
  const smokeTexture = remember(textures, paintTexture(96, 96, (ctx, w) => {
    const random = seeded(86);
    for (let i = 0; i < 26; i++) {
      const angle = random() * TAU;
      const offset = random() * 22;
      const x = w / 2 + Math.cos(angle) * offset;
      const y = w / 2 + Math.sin(angle) * offset;
      const radius = 10 + random() * 15;
      const density = ctx.createRadialGradient(x, y, 0, x, y, radius);
      density.addColorStop(0, '#fff6');
      density.addColorStop(.35, '#fff4');
      density.addColorStop(1, '#fff0');
      ctx.fillStyle = density;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }));
  const floor = remember(textures, paintTexture(512, 512, paintDeck));
  floor.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const shadowTexture = remember(textures, paintTexture(64, 64, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gradient.addColorStop(0, '#13121ae6');
    gradient.addColorStop(.48, '#18151cbc');
    gradient.addColorStop(1, '#17151c00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }));
  const standard = (options) => remember(materials, new THREE.MeshStandardMaterial(options));
  const unlit = (options) => remember(materials, new THREE.MeshBasicMaterial(options));
  const metal = standard({ metalness: .34, roughness: .65 });
  const modelMetal = standard({ metalness: .26, roughness: .64, vertexColors: true });
  const deck = standard({ map: floor, roughness: .88, metalness: .2 });
  const stone = standard({ roughness: 1, vertexColors: true });
  const light = unlit({ toneMapped: false });
  const glass = unlit({ transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const glow = unlit({ transparent: true, opacity: .62, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flare = unlit({ map: halo, transparent: true, opacity: .83, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const mist = unlit({ map: smokeTexture, transparent: true, opacity: .37, depthWrite: false, toneMapped: false });
  const holo = unlit({ transparent: true, opacity: .76, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const shadow = unlit({ map: shadowTexture, transparent: true, opacity: .83, depthWrite: false });
  const stage = new THREE.Group();
  const towers = new THREE.Group();
  const landscape = new THREE.Group();
  scene.add(stage, towers, landscape);

  const transform = new THREE.Object3D();
  const palette = new Map();

  function makeBatch(parent, geometry, material, capacity, dynamic = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage);
    parent.add(mesh);
    return mesh;
  }
  function add(mesh, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
    if (mesh.count === mesh.instanceMatrix.count) return;
    const index = mesh.count++;
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    if (!palette.has(color)) palette.set(color, new THREE.Color(color));
    mesh.setColorAt(index, palette.get(color));
  }
  function upload(mesh) {
    if (!mesh.count) return;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }

  const decks = makeBatch(stage, plane, deck, 60, false);
  const steel = makeBatch(stage, box, metal, 900, false);
  const beacons = makeBatch(stage, box, light, 280, false);
  const slabColors = [0xaab6c2, 0xc2c6cd, 0xbbc1c7];
  for (let i = -2; i < 18; i++) {
    const z = -i * TILE;
    for (let lane = -1; lane <= 1; lane++) {
      add(decks, lane * 2.38, 0, z, 2.36, TILE - .04, 1, slabColors[(i + lane + 6) % 3], -Math.PI / 2);
    }
    add(steel, 0, -.28, z, 7.7, .49, TILE, 0x313b46);
    add(steel, 0, .014, z + TILE / 2, 7.7, .036, .095, 0x242933);
    for (const x of [-1.19, 1.19]) {
      add(steel, x, .021, z, .081, .025, TILE, 0x2b373e);
      for (const dz of [-2.7, -.85, 1, 2.85]) {
        add(beacons, x, .041, z + dz, .035, .012, .55, 0x459f9d);
      }
    }
    for (const side of SIDES) {
      const x = 3.73 * side;
      add(steel, x, .09, z, .29, .24, TILE, 0x67696f);
      add(steel, x + side * .22, -.45, z, .21, .39, TILE, 0x252731);
      add(steel, x + side * .08, .52, z, .1, .10, TILE - .16, 0x7c7478);
      for (const step of [-2, 2]) {
        add(steel, x, .264, z + step, .16, .6, .26, 0x4a555f);
        add(beacons, x - side * .11, .467, z + step, .027, .082, .22, MINT);
      }
      for (const dz of [-3.5, -3.07, 3.07, 3.5]) {
        add(steel, x - side * .19, .028, z + dz, .29, .045, .14, 0xe9aa50, 0, side * .47);
      }
      for (let grate = 0; grate < 6; grate++) {
        add(steel, x - side * .25, .027, z + (grate - 2.5) * .12, .27, .026, .048, 0x16191f);
      }
      if (i % 3 !== 0) continue;
      add(steel, side * 4.03, -.92, z, .34, .37, 2.9, 0x535663);
      add(steel, side * 4.19, -2.15, z, .49, 4.7, .48, 0x423743, 0, 0, side * .18);
      add(steel, side * 4.24, -.2, z, .42, .96, .66, 0x3b424e);
      add(beacons, side * 4.24, .246, z + .35, .24, .071, .029, AMBER);
    }
  }
  for (const batch of [decks, steel, beacons]) upload(batch);

  // The tapered towers sit outside the playable bridge and break up its skyline.
  const pillars = makeBatch(towers, box, metal, 120, false);
  const lamps = makeBatch(towers, box, light, 40, false);
  for (let i = -1; i < 5; i++) {
    const z = -i * 48 - 23;
    for (const side of SIDES) {
      const x = 5.13 * side;
      add(pillars, x, -1.29, z, 1.22, 7.3, 1.9, 0x393340, 0, 0, side * .12);
      add(pillars, x, .05, z + .89, .91, 4.1, .27, 0x615862, 0, 0, side * .12);
      add(pillars, x - side * .2, 2.27, z, 1.38, .54, 1.72, 0x55434c);
      add(pillars, x - side * .21, 1.59, z + .96, .62, .53, .29, 0x303640);
      add(pillars, x - side * .24, 2.88, z, .63, .85, .68, 0x60545c, 0, 0, side * .1);
      add(pillars, x - side * .25, 3.48, z - .15, .072, 1.04, .085, 0x60545a);
      add(pillars, x + side * .65, -1.66, z - 2.05, .44, .38, 4.3, 0x513f43, -.35);
      add(pillars, x - side * .65, -.19, z + 1.01, .59, .13, .11, 0x84766d);
      add(lamps, x - side * .25, 4.04, z - .15, .14, .11, .14, CORAL);
      add(lamps, x - side * .21, 1.61, z + 1.116, .46, .12, .045, AMBER);
      add(lamps, x - side * .51, .88, z + 1.06, .12, .44, .036, 0x6cd8d0);
    }
  }
  upload(pillars);
  upload(lamps);

  const rocks = makeBatch(landscape, cliff, stone, 184, false);
  const random = seeded(83656);
  const rockColors = [0x85555e, 0xaf695d, 0xae7467, 0x804d49, 0x734759, 0xbb7664];
  for (const side of SIDES) {
    for (let row = 0; row < 3; row++) {
      for (let i = -3; i < 17; i++) {
        const z = -i * 11 - random() * 5;
        const x = side * (7.5 + row * 11 + random() * (4.1 + row));
        const h = 12 + random() * 12 + row * 3;
        const y = -h / 2 + (random() - .47) * (row ? 12 : 7) - 1.0 + row * 4.2;
        add(rocks, x, y, z, 5.5 + random() * 5 + row * 4.2, h, 8 + random() * 11, rockColors[Math.floor(random() * rockColors.length)], 0, random() * TAU, (random() - .5) * .17);
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = (i % 2 ? -1 : 1) * (7.1 + random() * 26);
    add(rocks, x, -9 - random() * 8, 16 - random() * 181, 2 + random() * 7, 4 + random() * 9, 3 + random() * 6, rockColors[i % rockColors.length], .1, random() * TAU, -.1);
  }
  upload(rocks);

  const solids = makeBatch(scene, block, metal, 840);
  const shells = makeBatch(scene, armor, metal, 200);
  const joints = makeBatch(scene, cylinder, metal, 190);
  const glints = makeBatch(scene, box, light, 620);
  const cores = makeBatch(scene, orb, light, 440);
  const fields = makeBatch(scene, plane, glass, 46);
  const trails = makeBatch(scene, box, glow, 170);
  const shadows = makeBatch(scene, plane, shadow, 100);
  const ripples = makeBatch(scene, ring, glow, 60);
  const plumes = makeBatch(scene, plane, flare, 72);
  const smoke = makeBatch(scene, plane, mist, 46);
  const hexes = makeBatch(scene, hex, holo, 44);
  const shrapnel = makeBatch(scene, orb, metal, 64);
  const cadets = makeBatch(scene, cadetModel, modelMetal, CROWD_LIMIT);
  const swarmed = makeBatch(scene, swarmModel, modelMetal, 380);
  const dynamic = [cadets, swarmed, solids, shells, joints, glints, cores, fields, trails, shadows, ripples, plumes, smoke, hexes, shrapnel];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const runnerX = new Float32Array(CROWD_LIMIT);
  const runnerZ = new Float32Array(CROWD_LIMIT);
  const runnerScale = new Float32Array(CROWD_LIMIT);
  let previousTime = 0;
  let previousX = 0;
  let previousCount = 0;
  let previousMode = '';
  let bank = 0;
  let driveMix = 0;
  let currentMission = -1;
  const levelSkies = [sky];
  const labels = new Map();
  const vaultBadges = [];
  const driveTargets = [null, null, null];
  let vaultCount = 0;

  function displayLabel(text, accent, x, y, z) {
    if (!labels.has(text)) {
      const map = remember(textures, gateTexture(text, accent));
      const material = remember(materials, new THREE.SpriteMaterial({ map, toneMapped: false }));
      labels.set(text, { material, sprites: [], count: 0 });
    }
    const group = labels.get(text);
    if (group.count === group.sprites.length) {
      const sprite = new THREE.Sprite(group.material);
      sprite.scale.set(1.72, .86, 1);
      group.sprites.push(sprite);
      scene.add(sprite);
    }
    const sprite = group.sprites[group.count++];
    sprite.position.set(x, y, z);
    sprite.visible = true;
  }

  function drawGate(event, time) {
    const { x, z, value } = event;
    const subtract = event.operator === 'subtract';
    const multiply = event.operator === 'multiply';
    const color = subtract ? CORAL : multiply ? AMBER : MINT;
    const trim = subtract ? 0x96535a : multiply ? 0xc98949 : 0x438a84;
    add(fields, x, .78, z, 1.96, 1.48, 1, color);
    add(glints, x, .074, z + .15, 1.99, .031, .055, color);
    add(solids, x, .047, z, 2.13, .077, .32, 0x293644);
    add(solids, x, 1.53, z, 2.14, .19, .23, 0x283442);
    add(glints, x, 1.55, z + .122, 1.94, .033, .031, color);
    for (const side of SIDES) {
      const upright = x + side;
      add(solids, upright, .77, z, .128, 1.51, .26, trim);
      add(glints, upright, .77, z + .139, .048, 1.44, .034, color);
      add(solids, upright, .115, z, .27, .15, .44, 0x394450);
      add(glints, upright, 1.64, z, .12, .044, .21, color);
    }
    const scan = ((time * .85 + x) % 1 + 1) % 1;
    add(fields, x, .22 + scan * 1.20, z + .008, 1.97, .041, 1, color);
    if (z > -74) displayLabel((subtract ? '−' : multiply ? '×' : '+') + value, subtract ? '#ff9b7a' : multiply ? '#ffc578' : '#80ffe9', x, 1.18, z + .21);
  }



  function crateBadge(event, y) {
    if (vaultCount === vaultBadges.length) {
      const badgeCanvas = document.createElement('canvas');
      badgeCanvas.width = 256;
      badgeCanvas.height = 192;
      const map = remember(textures, new THREE.CanvasTexture(badgeCanvas));
      map.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(remember(materials, new THREE.SpriteMaterial({ map, toneMapped: false })));
      sprite.scale.set(1.80, 1.35, 1);
      scene.add(sprite);
      vaultBadges.push({ map, sprite, context: badgeCanvas.getContext('2d'), hp: -1, value: -1, maxHp: -1 });
    }
    const badge = vaultBadges[vaultCount++];
    const hp = Math.ceil(event.hp);
    if (badge.hp !== hp || badge.value !== event.value || badge.maxHp !== event.maxHp) {
      const ctx = badge.context;
      ctx.clearRect(0, 0, 256, 192);
      ctx.strokeStyle = '#ffdb8c';
      ctx.fillStyle = '#231c24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(9, 10, 238, 168, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdd92';
      ctx.textAlign = 'center';
      ctx.font = '900 56px system-ui, sans-serif';
      ctx.fillText('+' + event.value, 128, 77);
      ctx.fillStyle = '#fff9e6';
      ctx.font = '800 40px system-ui, sans-serif';
      ctx.fillText(hp + ' HP', 128, 125);
      ctx.fillStyle = '#ffdd92';
      ctx.fillRect(27, 148, 202 * Math.max(0, hp / event.maxHp), 7);
      badge.hp = hp;
      badge.value = event.value;
      badge.maxHp = event.maxHp;
      badge.map.needsUpdate = true;
    }
    badge.sprite.visible = true;
    badge.sprite.position.set(event.x, y, event.z + .49);
  }

  function drawVault(event, time) {
    const { x, z } = event;
    const glowPhase = .5 + Math.sin(time * 5 + event.id) * .5;
    add(shadows, x, .043, z, 1.96, 1.62, 1, 0xffffff, -Math.PI / 2);
    add(solids, x, .35, z, 1.72, .59, 1.2, 0x554247);
    add(solids, x, .79, z, 1.7, .45, 1.18, 0x816046);
    add(solids, x, .294, z + .43, 1.53, .47, .42, 0x4b3944);
    add(shells, x, .68, z + .634, .59, .43, .20, 0x2e2b3b);
    for (const side of SIDES) {
      add(solids, x + side * .65, .59, z + .51, .23, .89, .30, 0xbc8957);
      add(glints, x + side * .65, .69, z + .70, .087, .40, .026, GOLD);
      add(solids, x + side * .54, 1.01, z, .24, .12, .94, 0xc59465);
    }
    add(glints, x, .70, z + .76, .29, .074, .028, 0xffebbe);
    add(glints, x, .70, z + .76, .079, .29, .028, 0xffebbe);
    add(plumes, x, .71, z + .55, 1.58 + glowPhase * .21, 1.13, 1, 0xd79740, camera.rotation.x, camera.rotation.y);
    if (z > -72) crateBadge(event, 1.25 + glowPhase * .045);
  }

  function drawRunner(x, z, phase, color, running, shooting, bank, squash, drive) {
    const stride = running ? Math.sin(phase * 1.2) : 0;
    const bob = (running ? Math.abs(stride) * .086 : Math.sin(phase * .22) * .017) - (1 - squash) * .63;
    const lightColor = drive ? GOLD : 0x79f4ff;
    add(shadows, x, .036, z + .042, .91, .86, 1, 0xffffff, -Math.PI / 2);
    for (const side of SIDES) {
      const swing = stride * side;
      add(solids, x + side * .127, .17 + Math.max(0, swing) * .083, z + swing * .15, .169, .32, .21, 0x25354d, swing * .31);
      add(solids, x + side * .127, .092 + Math.max(0, swing) * .079, z + swing * .185 - .035, .193, .139, .273, color, swing * .33);
      add(solids, x + side * .263, .475 + bob, z - .045 + swing * .05, .18, .34, .22, 0x293d51, -swing * .55);
      add(shells, x + side * .257, .64 + bob, z, .228, .20, .298, color);
      add(glints, x + side * .271, .676 + bob, z + .152, .093, .029, .012, 0x6dcdff);
    }
    add(solids, x, .401 + bob, z, .38, .25, .29, 0x20354b);
    add(shells, x + bank * .20, .581 + bob, z, .46, .34 * squash, .339, color, -.13 - stride * .072, bank * .34, -bank);
    add(shells, x + bank * .29, .772 + bob, z - .013, .37, .333, .322, color, -.12, bank * .32, -bank * .73);
    add(solids, x + bank * .29, .783 + bob, z + .147, .273, .10, .059, 0x152b44, 0, bank * .32, -bank * .73);
    add(glints, x + bank * .29, .791 + bob, z + .182, .215, .036, .014, lightColor, 0, bank * .32, -bank * .73);
    add(solids, x, .520 + bob, z + .194, .277, .244, .114, 0x263e57);
    add(glints, x, .537 + bob, z + .256, .075, .118, .017, lightColor);
    const recoil = shooting && Math.sin(phase * 1.72) > .68 ? .056 : 0;
    add(solids, x + .317, .478 + bob, z - .195 + recoil, .153, .172, .447, 0x1d2c40);
    add(glints, x + .322, .538 + bob, z - .27 + recoil, .068, .017, .207, 0x64ddff);
    if (recoil) add(cores, x + .316, .482 + bob, z - .45, .093, .093, .186, 0xa7f7ff);
  }


  function drawGuardian(event, time, stage, opening, charge) {
    const { x, z } = event;
    const form = Math.max(1, stage);
    const breath = Math.sin(time * 3.2) * .16;
    const spread = (form - 1) * .68 * (1 - opening);
    const rise = (form - 1) * .32 * (1 - opening);
    const y = 1.13 + rise + breath;
    const core = form === 3 ? VIOLET : form === 2 ? 0xff8150 : AMBER;
    const health = THREE.MathUtils.clamp(event.hp / event.maxHp, 0, 1);
    const aim = charge ** 3;
    add(shadows, x, .042, z, 5.2, 3.25, 1, 0xffffff, -Math.PI / 2);
    add(solids, x, y - .33, z + .02, 1.71, .64, 1.59, 0x542f3d, -.16);
    add(shells, x, y + .18, z, 1.89 - spread * .19, 1.17, 1.36, 0x985240, -.11);
    add(solids, x, y + .84, z - .17, 1.25, .21, 1.24, 0xbd7951, -.08);
    add(solids, x, y + .25, z + .67, 1.08, .73, .20, 0x312536);
    add(hexes, x, y + .25, z + .783, 1.04, 1.04, 1, core, .13, 0, Math.PI / 6);
    add(plumes, x, y + .26, z + .79, 2.37 + aim, 2.14 + aim, 1, core, camera.rotation.x, camera.rotation.y);
    add(cores, x, y + .243, z + .815, .53 + aim * .21, .52 + aim * .21, .22, core, .12, time * 2.5, time * .6);
    add(cores, x, y + .244, z + .95, .20, .20, .17, 0xffeadf);
    for (const side of SIDES) {
      const joint = x + side * (.96 + spread * .48);
      const arm = x + side * (1.41 + spread);
      const armYaw = side * (-.25 - spread * .27);
      const armPitch = -.15 - aim * .43;
      const armY = y + side * breath * .38 + rise * .41;
      add(joints, joint, y + .34, z - .02, .59, .79, .67, 0x633e45, 0, 0, -side * .76);
      add(solids, arm, armY, z, .64, .57, 1.96, 0x73434a, armPitch, armYaw);
      add(shells, arm, armY + .27, z -.10, .67, .27, 1.37, 0xa45b43, armPitch, armYaw);
      add(glints, arm, armY + .42, z -.06, .27, .045, .89, core, armPitch, armYaw);
      add(solids, arm + side * .18, armY - .19, z + .67, .49, .34, .74, 0x49303a, armPitch, armYaw);
      add(cores, arm + side * .24, armY - .22, z + .95, .31, .24, .28, aim > .84 ? 0xffe4bf : core);
      const plateX = x + side * (.53 + spread * .49);
      add(solids, plateX, y + .46 + rise * .38, z + .43 - spread * .33, .52, .77, .39,
        form === 3 ? 0x744982 : 0xac694b, -.12, side * (spread * .34), -side * (spread * .55));
      if (form > 1) {
        const fin = x + side * (1.32 + spread * .73);
        add(solids, fin, armY + .72, z - .43, .26, 1.23, .58, 0x663b4d, -.17, armYaw, -side * (.27 + spread * .31));
        add(trails, fin + side * .35, armY + .78, z - .1, .074, .84, .18, core, -.17, armYaw, -side * (.27 + spread * .31));
      }
      if (form === 3) {
        const orbit = time * 3.8 + side * Math.PI * .5;
        const orbX = x + Math.sin(orbit) * 1.91;
        const orbY = y + .33 + Math.cos(orbit) * .49;
        add(cores, orbX, orbY, z + Math.cos(orbit) * .39, .34, .34, .34, core, .3, orbit);
      }
    }
    if (form === 3) {
      const rotation = reducedMotion.matches ? 0 : time * .78;
      add(hexes, x, y + .23, z + .88, 1.84, 1.84, 1, core, Math.sin(rotation) * .59, rotation * .31, rotation);
      add(hexes, x, y + .23, z + .81, 2.41, 2.41, 1, 0x6555dc, -.16, 0, -rotation * .65);
    }
    add(solids, x, y + 1.25, z + .44, 2.45, .139, .11, 0x342534);
    if (health > 0) add(glints, x - 1.18 + health * 1.18, y + 1.25, z + .51, health * 2.36, .062, .036, core);
  }

  function drawHorde(event, time) {
    const { id, x, z } = event;
    const health = event.maxHp ? THREE.MathUtils.clamp(event.hp / event.maxHp, 0, 1) : 1;
    const size = Math.min(44, Math.max(9, event.formation ?? 13));
    const count = Math.max(1, Math.ceil(size * health));
    const phase = id * 2.414;
    const drift = Math.sin(time * 2.6 + phase) * .062;
    const road = 2.16;
    const columns = Math.min(7, size);
    for (let index = 0; index < count; index++) {
      const lane = index % columns - (columns - 1) / 2;
      const row = Math.floor(index / columns);
      const px = x + lane * road / columns + Math.sin(index * 2.79 + phase) * .085 + drift;
      const pz = z - row * .55 + Math.cos(index * 1.93 + phase) * .17;
      const py = .39 + Math.sin(time * 5.8 + index * .89 + phase) * .074;
      const scale = .52 + Math.sin(index * .87 + phase) * .07;
      add(swarmed, px, py, pz, scale, scale, scale, HORDE_ARMOR[(index + id) % HORDE_ARMOR.length], drift * .47, -lane * .024);
      add(glints, px, py + .014, pz + scale * .27, scale * .51, .041, .028, index % 4 === 0 ? AMBER : 0xff684a);
      if (z > -12 && index < 10) add(shadows, px, .036, pz, .43, .43, 1, 0xffffff, -Math.PI / 2);
    }
  }

  function drawCadet(x, z, phase, color, drive, scale, lean, squash, running) {
    const stride = running ? Math.sin(phase * (drive ? 1.42 : 1.2)) : 0;
    const bob = running ? Math.abs(stride) * .066 : Math.sin(phase * .22) * .019;
    const height = scale * squash;
    add(cadets, x, bob * scale, z, scale, height, scale, color, -.12 - stride * .14, lean * .48, -lean);
    add(glints, x + lean * height * .65, bob * scale + .772 * height, z + .083 * scale, .23 * scale, .045 * height, .07, drive ? GOLD : 0x74eaff, 0, lean * .48, -lean);
  }


  function drawSlam(effect, guardianZ, form) {
    const { age } = effect;
    if (age >= .46) return;
    const travel = Math.min(1, age / .24);
    const z = guardianZ + (3.2 - guardianZ) * travel;
    const height = .48 + (1 - travel) * .68;
    const color = form >= 3 ? VIOLET : CORAL;
    add(trails, 0, height, z, 7.28, .095, .36, color);
    add(fields, 0, height - .10, z, 7.28, .54, 1, color);
    add(trails, 0, .095, z - .53, 7.35, .081, .66, color);
    add(plumes, 0, height + .06, z, 7.6, 1.83, 1, color, camera.rotation.x, camera.rotation.y);
  }

  function drawEffect(effect, time) {
    const { x, z, age, type } = effect;
    if (type === 'warning') return;
    const hit = type === 'hit';
    const burst = type === 'destroy' || type === 'vault' || type === 'breach' || type === 'slam';
    const drive = type === 'overdrive';
    const vault = type === 'vault';
    const big = effect.boss || type === 'breach';
    const beneficial = type === 'boost' || vault || drive;
    const life = hit ? .29 : big ? 1.18 : burst ? .85 : .72;
    if (age > life) return;
    const ageRatio = age / life;
    const remaining = 1 - ageRatio;
    const color = drive ? VIOLET : vault ? GOLD : beneficial ? MINT : hit ? 0xffdcaf : type === 'breach' ? VIOLET : CORAL;
    const bright = beneficial ? 0xe3ffff : 0xffedc2;
    const radius = big ? 2.25 : burst ? 1.22 : drive ? 1.33 : .68;
    const y = type === 'breach' ? 1.35 : effect.boss ? 1.5 : hit ? .57 : .42;
    const motion = reducedMotion.matches ? .56 : 1;
    const flareRadius = radius * (.77 + ageRatio * .89);
    const cameraX = camera.rotation.x;
    const cameraY = camera.rotation.y;
    if (ageRatio < .55) {
      add(plumes, x, y + age * .69, z + .40, flareRadius * (1 + remaining * .75), flareRadius * (1 + remaining * 1.82), 1, color, cameraX, cameraY);
      add(plumes, x, y + age * .33, z + .47, radius * remaining * 1.32, radius * remaining * 1.14, 1, bright, cameraX, cameraY);
    }
    if (!hit) {
      const spread = (radius + age * (big ? 12 : 6.9) * motion);
      add(ripples, x, .089, z, spread, spread, 1, color, -Math.PI / 2);
      if (ageRatio > .11 && remaining > .20) add(ripples, x, .105, z, spread * .72, spread * .72, 1, bright, -Math.PI / 2);
      if (beneficial || type === 'breach') {
        add(hexes, x, y + .26 + age * .56, z + .62, radius * (1 + age * 2.5), radius * (1 + age * 2.5), 1, color, cameraX, cameraY, time * .60 * motion);
        add(trails, x, y + remaining * .49, z + .31, radius * .16, (.84 + remaining * 2.04) * radius, .091, color);
      }
    }
    const count = hit ? 5 : big ? 34 : burst ? 22 : drive ? 25 : 14;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399 + (Number(effect.id) || 0) * .21;
      const speed = 1.34 + i % 8 * .59;
      const distance = age * speed * (big ? 1.85 : 1) * motion;
      const particleY = Math.max(.095, y + age * (2.03 + (i % 5) * .83) * motion - age * age * 4.1);
      const px = x + Math.cos(angle) * distance;
      const pz = z + Math.sin(angle) * distance;
      const size = radius * (hit ? .111 : .128) * remaining;
      if (burst && i % 3 === 0) add(shrapnel, px, particleY, pz, size * 1.12, size, size * 1.5, i % 2 ? 0x87523e : 0x41404c, time * 3 + angle, time * 7 + i);
      else add(cores, px, particleY, pz, size, size, size * (.95 + (i % 3) * .81), i % 5 === 0 ? bright : color, angle, time + i);
      if (i % 4 === 0 && ageRatio < .68) add(trails, px, particleY, pz, size * .35, size * .31, size * 4.6, bright, -.13 - angle * .1, angle);
    }
    if (burst && ageRatio > .08) {
      const count = big ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const angle = i * 2.399;
        const offset = (.25 + i % 3 * .22) * radius;
        const size = radius * Math.sin(Math.min(.99, ageRatio * .86) * Math.PI) * (1.30 + .22 * (i % 3));
        add(smoke, x + Math.cos(angle) * offset * ageRatio, y + age * (1.48 + (i % 4) * .44) * motion, z + Math.sin(angle) * offset, size, size * 1.28, 1, vault ? 0x6a5257 : 0x4d3a43, cameraX, cameraY, angle + age);
      }
    }
  }

  function resize(width, height) {
    if (!(width > 0 && height > 0)) return;
    const mobile = width < 740;
    const pixelBudget = mobile ? 1_050_000 : 1_850_000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.45 : 1.6, Math.sqrt(pixelBudget / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(.192 / camera.aspect));
    camera.fov = Math.min(62, Math.max(portraitFov, camera.aspect < .55 ? 49 : 46));
    camera.updateProjectionMatrix();
  }


  function applyTheme(mission) {
    const theme = MISSION_LIGHT[mission] ?? MISSION_LIGHT[0];
    if (!levelSkies[mission]) {
      levelSkies[mission] = remember(textures, paintTexture(640, 960, (ctx, width, height) => paintSky(ctx, width, height, theme)));
    }
    scene.background = levelSkies[mission];
    scene.fog.color.set(theme.fog);
    hemi.color.set(theme.hemi);
    hemi.groundColor.set(theme.ground);
    sun.color.set(theme.sun);
    bounce.color.set(theme.bounce);
  }

  function drawShooting(x, count, columns, nearest, time, drive) {
    const streams = Math.min(columns, count, drive ? 8 : 5);
    const end = Math.max(nearest, drive ? -32 : -25);
    const length = Math.max(.16, -end - .64);
    if (drive) {
      const pulse = .5 + .5 * Math.sin(time * 27);
      for (const side of SIDES) {
        add(trails, x + side * .27, .64, -.61 - length * .5, .23 + pulse * .08, .21, length, VIOLET);
        add(trails, x + side * .24, .655, -.48 - length * .5, .16, .11, length, GOLD);
        add(glints, x + side * .24, .658, -.52 - length * .50, .037, .028, length * .99, 0xfff0cc);
      }
      add(plumes, x, .74, end, 1.52 + pulse * .55, 1.36 + pulse * .40, 1, GOLD, camera.rotation.x, camera.rotation.y);
      add(plumes, x, .52, -.45, 1.85 + pulse * .36, .91 + pulse * .23, 1, VIOLET, camera.rotation.x, camera.rotation.y);
      for (const target of driveTargets) {
        if (!target || Math.abs(target.x - x) < .95) continue;
        const span = target.x - x;
        const beamLength = Math.hypot(span, target.z + .54);
        const yaw = Math.atan2(-span, -.54 - target.z);
        add(trails, x + span * .5, .63, (target.z - .54) * .5, .24, .13, beamLength, VIOLET, 0, yaw);
        add(glints, x + span * .5, .651, (target.z - .54) * .5, .049, .033, beamLength, GOLD, 0, yaw);
        add(plumes, target.x, .72, target.z, 1.49, 1.28, 1, GOLD, camera.rotation.x, camera.rotation.y);
      }
    }
    for (let i = 0; i < streams; i++) {
      const rank = i - (streams - 1) / 2;
      for (let j = 0; j < 5; j++) {
        const d = (time * (drive ? 53 : 36) + i * 1.07 + j * (drive ? 6.1 : 4.74)) % (drive ? 32 : 25);
        const z = -.35 - d;
        if (z < end) continue;
        const y = .49 + Math.min(d * .016, .31);
        const px = x + rank * (drive ? .31 : .37) + .15 + Math.sin(j * 23 + i) * .091;
        const l = drive ? 1.78 : 1.08;
        add(trails, px, y, z, drive ? .13 : .10, .084, l, drive ? VIOLET : 0x49cfff);
        add(glints, px, y, z, .031, .031, l * .70, drive ? GOLD : 0xd6faff);
      }
    }
  }

  function drawAtmosphere(x, time, drive, mission) {
    const count = drive ? 26 : mission === 0 ? 9 : 20;
    for (let i = 0; i < count; i++) {
      const span = 2.85 + i % 7 * .38;
      const side = i % 2 ? -1 : 1;
      const px = (drive ? x * .30 : 0) + side * (span + Math.sin(i * 1.6) * .18);
      const y = .16 + i % 6 * .153;
      const z = 4.3 - ((i * 4.076 + time * (drive ? 29 : 7.8)) % 35);
      const color = drive ? i % 3 ? 0x775be6 : GOLD : mission === 2 ? 0x71a6da : 0xb36f5a;
      add(trails, px, y, z, drive ? .034 : .020, .025, drive ? 1.63 + i % 5 * .20 : .45, color, i * .06);
    }
  }

  function render(frame) {
    const { time, distance, playerX, squad, shooting, mode, events, effects } = frame;
    const mission = frame.mission ?? 0;
    if (mission !== currentMission) {
      currentMission = mission;
      applyTheme(mission);
    }
    const drive = frame.overdrive > 0;
    const active = mode === 'running';
    const motion = !reducedMotion.matches;
    const dt = Math.min(.064, Math.max(0, time - previousTime));
    const reset = mode === 'ready' && previousMode !== 'ready';
    if (reset) {
      previousCount = 0;
      bank = 0;
      driveMix = 0;
      previousX = playerX;
    }
    const lean = active && dt > 0 && motion ? THREE.MathUtils.clamp((playerX - previousX) / dt * .061, -.35, .35) : 0;
    const follow = Math.min(1, 1 - Math.exp(-dt * 16));
    if (dt > 0) bank += (lean - bank) * follow;
    driveMix += (Number(drive) - driveMix) * follow;
    previousTime = time;
    previousX = playerX;
    previousMode = mode;

    let impact = 0;
    let opening = 0;
    const firstEffect = Math.max(0, effects.length - 14);
    for (let i = effects.length - 1; i >= firstEffect; i--) {
      const effect = effects[i];
      if (effect.type === 'breach') opening = Math.max(opening, Math.max(0, 1 - effect.age * 2.1));
      if (effect.type === 'damage' || effect.type === 'slam' || effect.boss || effect.type === 'overdrive') {
        impact = Math.max(impact, Math.max(0, 1 - effect.age * (effect.boss ? 1.4 : 3.5)));
      }
    }

    stage.position.z = distance % (TILE * 3);
    towers.position.z = distance % 48;
    landscape.position.z = distance * .30;
    const formationX = THREE.MathUtils.clamp(playerX, -2.49, 2.49);
    const camX = formationX * (camera.aspect < .55 ? .94 : .83);
    const shake = motion ? impact * impact : 0;
    const kickX = Math.sin(time * 79) * shake * .15;
    const kickY = Math.cos(time * 91) * shake * .12;
    camera.position.set(camX + kickX, 5.88 + kickY + (motion ? driveMix * .17 : 0), 9.55 + (motion ? driveMix * .32 : 0));
    camera.lookAt(camX * .84 + kickX * .57, -.10 + kickY * .44, -7.38);
    sun.intensity = 2.35 + driveMix * .31;
    bounce.intensity = 1.16 + driveMix * .45;

    for (const mesh of dynamic) mesh.count = 0;
    for (const group of labels.values()) group.count = 0;
    vaultCount = 0;
    let nearest = -Infinity;
    let guardianZ = -18;
    driveTargets.fill(null);
    for (const event of events) {
      if (event.z > 4 || event.z < -112) continue;
      if (event.type === 'boost') drawGate(event, time);
      else if (event.type === 'vault' || event.type === 'enemy' || event.type === 'boss') {
        if (event.type === 'vault') drawVault(event, time);
        else if (event.type === 'boss') {
          guardianZ = event.z;
          const charge = frame.distance >= event.at - 18 ? .5 + Math.sin(time * 7.3) * .5 : 0;
          drawGuardian(event, time, frame.bossStage ?? 1, opening, charge);
        }
        else drawHorde(event, time);
        const offset = Math.abs(event.x - playerX);
        if (event.z < 0 && offset < (event.type === 'boss' ? 1.25 : .95)) nearest = Math.max(nearest, event.z);
        if (drive && event.z < -.60 && event.z > -36 && offset < 2.85 && (event.type !== 'boss' || frame.bossStage)) {
          const lane = event.x < -1 ? 0 : event.x > 1 ? 2 : 1;
          if (!driveTargets[lane] || event.z > driveTargets[lane].z) driveTargets[lane] = event;
        }
      }
    }

    const count = Math.min(Math.max(0, Math.floor(squad)), CROWD_LIMIT);
    const detailed = count <= 16;
    const columns = count <= 7 ? 3 : count <= 16 ? 4 : count <= 40 ? 6 : count <= 70 ? 7 : 9;
    const rows = Math.ceil(count / columns);
    const spacing = detailed ? .46 : columns === 9 ? .257 : .322;
    const gap = detailed ? .48 : .305;
    const head = .13 - Math.min(2.22, (rows - 2) * gap * .49);
    const colors = drive ? DRIVE_ARMOR : WALK_ARMOR;
    const squash = 1 - shake * .19;

    if (!detailed) {
      for (let i = 0; i < rows; i += 2) {
        add(shadows, formationX + bank * .15, .04, head + (i + .5) * gap, columns * spacing * .95, .95, 1, 0xffffff, -Math.PI / 2);
      }
    }
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns);
      const rowCount = Math.min(columns, count - row * columns);
      const step = i % columns - (rowCount - 1) / 2;
      const x = formationX + step * spacing + bank * row * .024 + (detailed ? 0 : Math.sin(i * 2.7) * .037);
      const z = head + row * gap + step * step * (detailed ? .043 : .0061) - Math.sin(i * 2.8) * .048;
      if (i >= previousCount) {
        runnerX[i] = x;
        runnerZ[i] = z + (active && motion ? .42 : 0);
        runnerScale[i] = active && motion ? .42 : 1;
      } else if (active && motion) {
        runnerX[i] += (x - runnerX[i]) * follow;
        runnerZ[i] += (z - runnerZ[i]) * follow;
        runnerScale[i] += (1 - runnerScale[i]) * follow;
      } else {
        runnerX[i] = x;
        runnerZ[i] = z;
        runnerScale[i] = 1;
      }
      const phase = time * (drive ? 16.8 : 12.3) + i * 1.41;
      const rx = runnerX[i];
      const rz = runnerZ[i];
      const color = colors[i % colors.length];
      if (detailed && runnerScale[i] > .94) drawRunner(rx, rz, phase, color, active, shooting, bank, squash, drive);
      else drawCadet(rx, rz, phase, color, drive, (detailed ? .91 : .63) * runnerScale[i], bank, squash, active);
    }
    previousCount = count;
    if (shooting && count > 0) drawShooting(formationX, count, columns, nearest, time, drive);

    if (drive && count > 0) {
      const radius = 2.15 + Math.sin(time * 7.2) * .17;
      add(ripples, formationX, .063, .35, radius, radius * 1.46, 1, VIOLET, -Math.PI / 2);
      add(plumes, formationX, .41, 1.8, 3.0, 1.46, 1, 0x6445cb, camera.rotation.x, camera.rotation.y);
    }
    if (motion && active) drawAtmosphere(formationX, time, drive, mission);

    for (let i = effects.length - 1; i >= firstEffect; i--) {
      const effect = effects[i];
      if (effect.type === 'slam' && motion) drawSlam(effect, guardianZ, frame.bossStage);
      drawEffect(effect, time);
    }
    for (const mesh of dynamic) upload(mesh);
    for (const group of labels.values()) {
      for (let i = group.count; i < group.sprites.length; i++) group.sprites[i].visible = false;
    }
    for (let i = vaultCount; i < vaultBadges.length; i++) vaultBadges[i].sprite.visible = false;
    renderer.render(scene, camera);
  }

  return {
    resize,
    render,
    getStats() {
      const { calls, triangles } = renderer.info.render;
      return { calls, triangles, pixelRatio: renderer.getPixelRatio() };
    },
    dispose() {
      scene.traverse((object) => {
        if (object.isInstancedMesh) object.dispose();
      });
      for (const resource of [...textures, ...geometries, ...materials]) resource.dispose();
      renderer.dispose();
    },
  };
}
