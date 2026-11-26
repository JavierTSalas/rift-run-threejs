import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TILE = 8;
const AMBER = 0xffb252;
const MINT = 0x74ffe5;
const CORAL = 0xf97855;
const TAU = Math.PI * 2;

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

function paintSky(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#231a2c');
  gradient.addColorStop(.17, '#6a3b50');
  gradient.addColorStop(.34, '#cb725d');
  gradient.addColorStop(.56, '#e68c6a');
  gradient.addColorStop(1, '#644352');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const x = width * .28;
  const y = height * .16;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, width * .53);
  glow.addColorStop(0, '#ffc49a');
  glow.addColorStop(.28, '#ef9a74a0');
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
  const orb = remember(geometries, new THREE.IcosahedronGeometry(.5));
  const cylinder = remember(geometries, new THREE.CylinderGeometry(.5, .5, 1, 9));
  const plane = remember(geometries, new THREE.PlaneGeometry());
  const ring = remember(geometries, new THREE.RingGeometry(.42, .5, 24));
  const cliff = remember(geometries, canyonGeometry());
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
  const deck = standard({ map: floor, roughness: .88, metalness: .2 });
  const stone = standard({ roughness: 1, vertexColors: true });
  const light = unlit({ toneMapped: false });
  const glass = unlit({ transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const glow = unlit({ transparent: true, opacity: .62, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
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
    for (const side of [-1, 1]) {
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
    for (const side of [-1, 1]) {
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
  for (const side of [-1, 1]) {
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
  const glints = makeBatch(scene, box, light, 240);
  const cores = makeBatch(scene, orb, light, 260);
  const fields = makeBatch(scene, plane, glass, 24);
  const trails = makeBatch(scene, box, glow, 48);
  const shadows = makeBatch(scene, plane, shadow, 100);
  const ripples = makeBatch(scene, ring, glow, 20);
  const dynamic = [solids, shells, joints, glints, cores, fields, trails, shadows, ripples];
  const labels = new Map();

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
    const multiply = event.operator === 'multiply';
    const color = multiply ? AMBER : MINT;
    const trim = multiply ? 0xc98949 : 0x438a84;
    add(fields, x, .78, z, 1.96, 1.48, 1, color);
    add(glints, x, .074, z + .15, 1.99, .031, .055, color);
    add(solids, x, .047, z, 2.13, .077, .32, 0x293644);
    add(solids, x, 1.53, z, 2.14, .19, .23, 0x283442);
    add(glints, x, 1.55, z + .122, 1.94, .033, .031, color);
    for (const side of [-1, 1]) {
      const upright = x + side;
      add(solids, upright, .77, z, .128, 1.51, .26, trim);
      add(glints, upright, .77, z + .139, .048, 1.44, .034, color);
      add(solids, upright, .115, z, .27, .15, .44, 0x394450);
      add(glints, upright, 1.64, z, .12, .044, .21, color);
    }
    const scan = ((time * .85 + x) % 1 + 1) % 1;
    add(fields, x, .22 + scan * 1.20, z + .008, 1.97, .041, 1, color);
    displayLabel((multiply ? '×' : '+') + value, multiply ? '#ffc578' : '#80ffe9', x, 1.18, z + .21);
  }

  function drawRunner(x, z, phase, color, running, shooting) {
    const stride = running ? Math.sin(phase * 1.2) : 0;
    const bob = running ? Math.abs(stride) * .046 : Math.sin(phase * .22) * .015;
    add(shadows, x, .036, z + .042, .91, .86, 1, 0xffffff, -Math.PI / 2);
    for (const side of [-1, 1]) {
      const swing = stride * side;
      add(solids, x + side * .127, .17 + Math.max(0, swing) * .083, z + swing * .10, .169, .32, .21, 0x25354d, swing * .31);
      add(solids, x + side * .127, .092 + Math.max(0, swing) * .079, z + swing * .13 - .035, .193, .139, .273, color, swing * .33);
      add(solids, x + side * .263, .475 + bob, z - .045 + swing * .05, .18, .34, .22, 0x293d51, -swing * .55);
      add(shells, x + side * .257, .64 + bob, z, .228, .20, .298, color);
      add(glints, x + side * .271, .676 + bob, z + .152, .093, .029, .012, 0x6dcdff);
    }
    add(solids, x, .401 + bob, z, .38, .25, .29, 0x20354b);
    add(shells, x, .581 + bob, z, .46, .34, .339, color, -.09);
    add(shells, x, .772 + bob, z - .013, .37, .333, .322, color, -.11);
    add(solids, x, .783 + bob, z + .147, .273, .10, .059, 0x152b44);
    add(glints, x, .791 + bob, z + .182, .215, .036, .014, 0x79f4ff);
    add(solids, x, .520 + bob, z + .194, .277, .244, .114, 0x263e57);
    add(glints, x, .537 + bob, z + .256, .075, .118, .017, 0x6adfff);
    const recoil = shooting && Math.sin(phase * 1.72) > .68 ? .056 : 0;
    add(solids, x + .317, .478 + bob, z - .195 + recoil, .153, .172, .447, 0x1d2c40);
    add(glints, x + .322, .538 + bob, z - .27 + recoil, .068, .017, .207, 0x64ddff);
    if (recoil) add(cores, x + .316, .482 + bob, z - .45, .093, .093, .186, 0xa7f7ff);
  }

  function drawDrone(x, z, time, phase, scale = 1, boss = false) {
    const y = (boss ? 1.31 : .51) + Math.sin(time * 3.1 + phase) * .09;
    const sway = Math.sin(time * 2.6 + phase) * .10;
    const heat = boss ? AMBER : CORAL;
    add(shadows, x, .036, z, scale * 1.4, scale * 1.04, 1, 0xffffff, -Math.PI / 2);
    add(shells, x, y, z, scale * .65, scale * .36, scale * .57, boss ? 0xa84635 : 0x9c423d, 0, sway);
    add(solids, x, y + scale * .195, z - .039, scale * .53, scale * .204, scale * .49, boss ? 0xc86242 : 0xb95c4c, .14, sway);
    add(solids, x, y - scale * .092, z + scale * .246, scale * .47, scale * .234, scale * .13, 0x352132);
    add(glints, x, y, z + scale * .316, scale * .40, scale * .054, scale * .03, heat);
    add(cores, x, y - scale * .053, z + scale * .345, scale * .144, scale * .144, scale * .08, boss ? 0xffe5a7 : 0xff886a);
    for (const side of [-1, 1]) {
      add(solids, x + scale * side * .42, y - scale * .054, z - .03, scale * .35, scale * .21, scale * .40, 0x673e48, 0, side * .20, sway * .49);
      add(joints, x + scale * side * .46, y - scale * .114, z + .02, scale * .2, scale * .18, scale * .23, 0xba8074, 0, 0, .12 * side);
      add(cores, x + scale * side * .46, y - scale * .218, z + .02, scale * .12, scale * .08, scale * .154, heat);
    }
    return y;
  }

  function drawThreat(event, time) {
    const { id, x, z } = event;
    const health = event.maxHp ? THREE.MathUtils.clamp(event.hp / event.maxHp, 0, 1) : 1;
    if (event.type === 'boss') {
      const y = drawDrone(x, z, time, 0, 2.25, true);
      for (const side of [-1, 1]) {
        drawDrone(x + side * 1.72, z - .48, time, side, 1.13, true);
        add(solids, x + side * 1.17, y + .15, z, .99, .18, .266, 0x674044, 0, side * .49, side * .17);
        add(glints, x + side * .93, y + .26, z, .38, .03, .071, AMBER, 0, side * .45);
      }
      add(solids, x, y + 1.11, z + .39, 2.12, .11, .10, 0x342534);
      if (health > 0) add(glints, x - 1.02 + health * 1.02, y + 1.11, z + .45, health * 2.04, .052, .029, CORAL);
      return;
    }
    const count = Math.max(1, Math.ceil((3 + Math.min(5, (event.value || 1) / 13)) * health));
    const phase = (Number(id) || z) * .67;
    for (let index = 0; index < count; index++) {
      const lane = (index % 3 - 1) * .68;
      const row = Math.floor(index / 3);
      drawDrone(x + lane + Math.sin(row + phase) * .095, z - row * .77, time, phase + index, .84);
    }
  }

  function drawEffect(effect, time) {
    const { x, z, age } = effect;
    if (age > .79) return;
    const boost = effect.type === 'boost';
    const hit = effect.type === 'hit';
    const color = boost ? MINT : hit ? 0xffc692 : CORAL;
    const count = hit ? 4 : 13;
    const remaining = Math.max(.03, 1 - age / .79);
    if (!hit) {
      const radius = .37 + age * (boost ? 4.9 : 3.6);
      add(ripples, x, .087, z, radius, radius, 1, color, -Math.PI / 2);
    }
    for (let i = 0; i < count; i++) {
      const angle = i / count * TAU + (Number(effect.id) || 0) * .21;
      const radius = age * (hit ? 1.88 : 3.52) * (.59 + i % 4 * .18);
      const height = .43 + Math.sin(Math.min(1, age * 1.5) * Math.PI) * (i % 4 + 1) * .29;
      const size = (hit ? .072 : .123) * remaining;
      add(cores, x + Math.cos(angle) * radius, height, z + Math.sin(angle) * radius, size, size, size * 2.4, color, angle, time + i);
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

  function render(frame) {
    const { time, distance, playerX, squad, shooting, mode, events, effects } = frame;
    stage.position.z = distance % (TILE * 3);
    towers.position.z = distance % 48;
    landscape.position.z = distance * .30;
    const formationX = THREE.MathUtils.clamp(playerX, -2.51, 2.51);
    const camX = formationX * (camera.aspect < .55 ? .94 : .83);
    camera.position.set(camX, 5.88, 9.55);
    camera.lookAt(camX * .84, -.10, -7.38);

    for (const mesh of dynamic) mesh.count = 0;
    for (const group of labels.values()) group.count = 0;
    let nearest = -Infinity;
    for (const event of events) {
      if (event.z > 4 || event.z < -112) continue;
      if (event.type === 'boost') drawGate(event, time);
      else {
        drawThreat(event, time);
        if (event.z < 0 && Math.abs(event.x - playerX) < (event.type === 'boss' ? 1.25 : .95)) nearest = Math.max(nearest, event.z);
      }
    }

    const active = mode === 'running';
    const colors = [0x457fac, 0x64a1cb, 0x5ba9d6, 0x417faf];
    const count = Math.min(squad, 24);
    const columns = count <= 7 ? 3 : count <= 15 ? 4 : 5;
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns);
      const rowCount = Math.min(columns, count - row * columns);
      const step = i % columns - (rowCount - 1) / 2;
      const x = formationX + step * .46;
      const z = .12 + row * .47 + step * step * .051 - Math.sin(i * 2.8) * .058;
      drawRunner(x, z, time * 12.3 + i * 1.41, colors[i % colors.length], active, shooting);
    }

    if (shooting && count > 0) {
      const streams = Math.min(columns, count);
      const end = Math.max(nearest, -23);
      for (let i = 0; i < streams; i++) {
        for (let j = 0; j < 5; j++) {
          const d = (time * 32 + i * .86 + j * 4.47) % 23;
          const z = -.35 - d;
          if (z < end) continue;
          const y = .48 + Math.min(d * .015, .3);
          const x = formationX + (i - (streams - 1) / 2) * .40 + .22 + Math.sin(j * 23 + i) * .058;
          add(trails, x, y, z, .09, .073, .78, 0x49cfff);
          add(glints, x, y, z, .026, .027, .52, 0xd6faff);
        }
      }
    }

    for (let i = Math.max(0, effects.length - 12); i < effects.length; i++) drawEffect(effects[i], time);
    for (const mesh of dynamic) upload(mesh);
    for (const group of labels.values()) {
      for (let i = group.count; i < group.sprites.length; i++) group.sprites[i].visible = false;
    }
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
