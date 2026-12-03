// 3D Christmas tree for the gift room: drag to spin, tap to decorate. Drawn in code, no model files.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let seed = 11; // same tree every visit
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const TAU = Math.PI * 2, BASE = 0.95, TOP = 6, WIDE = 2.05;
const radius = (y) => WIDE * Math.max(0, 1 - (y - BASE) / (TOP - BASE));

// adds light without adding opacity, so glows never darken the page behind
const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#ffffff'); r.addColorStop(0.2, '#ffffffc0'); r.addColorStop(1, '#ffffff00');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function start({ canvas: cv, box, room, season, region, fx, onLost }) {
  const mu = region === 'mu'; // sand, scarlet blossom and dodos instead of snow
  const css = getComputedStyle(document.documentElement);
  const cssColor = (n) => css.getPropertyValue(n).trim();
  const lightCols = ['--l0', '--l1', '--l2', '--l3'].map((n) => new THREE.Color(cssColor(n)));
  const ornCols = ['--orn1', '--orn2', '--orn3'].map(cssColor), berry = cssColor('--berry'), GOLD = 0xe3b657;
  const DOT = dotTexture();
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 60);

  // something bright for the baubles to reflect
  const env = new THREE.Scene(); env.background = new THREE.Color(0x2a1418);
  for (const [x, y, z, w, h, c] of [[0, 6, 2, 8, 3, 0xfff0d0], [-6, 2, 3, 2, 5, 0xffb870], [6, 1, 3, 2, 6, 0x9fc4ff], [0, 1, -7, 6, 3, 0xff7a6a]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.55; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x5a3020, 1.1));
  for (const [c, k, x, y, z] of [[0xfff0d8, 2.5, 4, 8, 7], [0xffa05a, 0.9, -6, 3, 3], [0x8fb4ff, 1.3, -2, 5, -8]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }

  const world = new THREE.Group(), tree = new THREE.Group(); scene.add(world); world.add(tree);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const metal = (color) => std(color, { roughness: 0.2, metalness: 0.75 });
  const gold = metal(GOLD);
  const mesh = (g, m, x = 0, y = 0, z = 0, p = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (p) p.add(o); return o; };
  const glowSprite = (color, size, opacity, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color, opacity, transparent: true, depthWrite: false, ...ADD })); s.scale.setScalar(size); parent.add(s); return s; };

  // ---------- base ----------
  mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.3, 72), std(berry), 0, -0.2, 0, world);
  mesh(new THREE.CylinderGeometry(2.72, 2.8, 0.1, 72), std(mu ? 0xf0d7a2 : 0xf6fbff, { roughness: 0.9 }), 0, -0.02, 0, world);
  for (const y of [-0.08, -0.34]) { const t = mesh(new THREE.TorusGeometry(2.78, 0.035, 8, 90), gold, 0, y, 0, world); t.rotation.x = Math.PI / 2; }
  const shade = mesh(new THREE.CircleGeometry(2.3, 48), new THREE.MeshBasicMaterial({ map: DOT, color: 0x0d2a24, transparent: true, opacity: 0.75, depthWrite: false }), 0, 0.04, 0, world); shade.rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.22, 0.27, 1.3, 14), std(0x5b3420), 0, 0.6, 0, world);
  mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.5, 28), std(berry), 0, 0.28, 0, world);
  const rim = mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 32), gold, 0, 0.53, 0, world); rim.rotation.x = Math.PI / 2;

  // ---------- branches ----------
  const tufts = [], dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Object3D();
  const LAYERS = 15;
  for (let l = 0; l < LAYERS; l++) {
    const y = BASE + 0.05 + (l / LAYERS) * (TOP - BASE - 0.15), R = radius(y) + 0.05, n = Math.round(7 + R * 8.5), off = rnd(0, TAU);
    for (let b = 0; b < n; b++) {
      const a = off + (b / n) * TAU + rnd(-0.08, 0.08), len = R * rnd(0.9, 1.06), segs = Math.max(3, Math.round(len * 3.6));
      for (let s = 0; s < segs; s++) {
        const u = (s + 0.6) / segs, r = len * u, yy = y + 0.42 - u * u * 0.5 + u * 0.06;
        for (const fan of [0, -0.75, 0.75]) tufts.push({ x: Math.cos(a) * r, y: yy + rnd(-0.03, 0.03), z: Math.sin(a) * r, a: a + fan, dip: 0.25 - u * 0.75 + rnd(-0.15, 0.15), u, k: rnd(0.8, 1.15) * (fan ? 0.8 : 1) });
      }
    }
  }
  for (let i = 0; i < 18; i++) tufts.push({ x: 0, y: TOP - 0.45 + rnd(0, 0.3), z: 0, a: rnd(0, TAU), dip: rnd(0.5, 1.2), u: 0.8, k: 0.6 });
  const needleMat = std(0xffffff, { roughness: 0.85, envMapIntensity: 0.3 }), wind = { value: 0 };
  needleMat.onBeforeCompile = (s) => {
    s.uniforms.wt = wind;
    s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'float reach=length(mvPosition.xz);mvPosition.y+=sin(wt*1.7+mvPosition.x*2.+mvPosition.y*3.)*.028*reach;mvPosition.x+=sin(wt*1.2+mvPosition.y*2.)*.02*reach;\nmvPosition = modelViewMatrix * mvPosition;'));
  };
  const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.075, 0.48, 5), needleMat, tufts.length), dark = new THREE.Color(0x14573a), lush = new THREE.Color(season === 'winter' ? 0x3f9a86 : 0x3fa268), snowC = new THREE.Color(0xf4fbff), tipC = mu ? new THREE.Color(0xff3a1c) : snowC, col = new THREE.Color();
  tufts.forEach((t, i) => {
    dir.set(Math.cos(t.a) * Math.cos(t.dip), Math.sin(t.dip), Math.sin(t.a) * Math.cos(t.dip));
    tmp.position.set(t.x, t.y, t.z); tmp.quaternion.setFromUnitVectors(UP, dir); tmp.scale.set(t.k, t.k, t.k); tmp.updateMatrix(); needles.setMatrixAt(i, tmp.matrix);
    col.lerpColors(dark, lush, Math.min(1, t.u * rnd(0.75, 1.1)));
    if (t.u > 0.72 && rnd() < (season === 'winter' ? 0.4 : 0.17)) col.lerp(tipC, rnd(0.6, 0.95));
    needles.setColorAt(i, col);
  });
  tree.add(needles);
  mesh(new THREE.ConeGeometry(WIDE * 0.72, TOP - BASE - 0.4, 30), std(0x1a5c3e, { roughness: 1, envMapIntensity: 0.2 }), 0, (TOP + BASE) / 2, 0, tree);
  const skin = mesh(new THREE.ConeGeometry(WIDE + 0.1, TOP - BASE + 0.2, 40), new THREE.MeshBasicMaterial(), 0, (TOP + BASE) / 2, 0, tree); skin.visible = false; // only for taps

  // ---------- gold garland ----------
  const pts = []; for (let i = 0; i <= 260; i++) { const u = i / 260, y = 1.15 + u * 4.5, a = u * TAU * 5.2; pts.push(new THREE.Vector3(Math.cos(a) * (radius(y) + 0.06), y + 0.06 * Math.sin(a * 6), Math.sin(a) * (radius(y) + 0.06))); }
  const path = new THREE.CatmullRomCurve3(pts);
  mesh(new THREE.TubeGeometry(path, 420, 0.035, 6), metal(0xd9a441), 0, 0, 0, tree);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), metal(0xffe3a0), 150);
  for (let i = 0; i < 150; i++) { tmp.position.copy(path.getPointAt(i / 149)); tmp.quaternion.identity(); tmp.scale.setScalar(1); tmp.updateMatrix(); beads.setMatrixAt(i, tmp.matrix); }
  tree.add(beads);

  // ---------- lights ----------
  const NB = 150, bulbs = [], bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), NB);
  const hp = new Float32Array(NB * 3), hc = new Float32Array(NB * 3);
  for (let i = 0; i < NB; i++) {
    const u = (i + 0.5) / NB, y = 1.05 + (1 - Math.sqrt(1 - u * 0.97)) * 5, a = i * 2.39996, r = radius(y) + 0.1;
    tmp.position.set(Math.cos(a) * r, y + 0.08, Math.sin(a) * r); tmp.quaternion.identity(); tmp.scale.setScalar(1); tmp.updateMatrix(); bulbMesh.setMatrixAt(i, tmp.matrix); bulbMesh.setColorAt(i, snowC);
    hp.set(tmp.position.toArray(), i * 3); bulbs.push({ y, a, r: rnd(0, TAU), rank: (i * 0.618) % 1, v: 0 });
  }
  const pointsMat = (size) => new THREE.PointsMaterial({ map: DOT, size, vertexColors: true, transparent: true, depthWrite: false, ...ADD, toneMapped: false });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  tree.add(bulbMesh, new THREE.Points(hg, pointsMat(0.85)));

  // ---------- decorations ----------
  const extrude = (shape, depth) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 14 }); g.center(); return g; };
  const starShape = (R, r) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r : R, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
  const G = {
    ball: new THREE.SphereGeometry(0.2, 28, 20), cap: new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12), hook: new THREE.TorusGeometry(0.035, 0.01, 6, 14), band: new THREE.TorusGeometry(0.201, 0.014, 6, 40), clap: new THREE.SphereGeometry(0.06, 12, 10),
    bell: new THREE.LatheGeometry([[0.015, 0.2], [0.09, 0.18], [0.13, 0.06], [0.15, -0.08], [0.23, -0.18], [0.21, -0.18], [0.12, -0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 26),
    star: extrude(starShape(0.23, 0.1), 0.06), dot: new THREE.SphereGeometry(0.024, 8, 6), hit: new THREE.SphereGeometry(0.27, 8, 6), arm: new THREE.BoxGeometry(0.035, 0.42, 0.035), twig: new THREE.BoxGeometry(0.03, 0.13, 0.03), loop: new THREE.TorusGeometry(0.12, 0.055, 8, 22), knot: new THREE.SphereGeometry(0.075, 12, 10), tail: new THREE.BoxGeometry(0.1, 0.3, 0.03),
  };
  { // gingerbread outline
    const s = new THREE.Shape(); s.absarc(0, 0.16, 0.11, -0.7, Math.PI + 0.7);
    s.lineTo(-0.22, 0.07); s.quadraticCurveTo(-0.28, 0.0, -0.21, -0.05); s.lineTo(-0.1, -0.03); s.lineTo(-0.16, -0.24); s.quadraticCurveTo(-0.11, -0.32, -0.04, -0.26); s.lineTo(0, -0.14); s.lineTo(0.04, -0.26); s.quadraticCurveTo(0.11, -0.32, 0.16, -0.24); s.lineTo(0.1, -0.03); s.lineTo(0.21, -0.05); s.quadraticCurveTo(0.28, 0.0, 0.22, 0.07); s.closePath();
    G.ginger = extrude(s, 0.06);
  }
  { const c = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); c.push(new THREE.Vector3(0.09 + Math.cos(a) * 0.09, 0.1 + Math.sin(a) * 0.09, 0)); } G.cane = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.26, 0), new THREE.Vector3(0, -0.08, 0), ...c]), 40, 0.045, 10); }
  const caneMat = std(0xffffff, { roughness: 0.3, map: paint(64, 64, (g) => { g.fillStyle = '#fff6ee'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d0203a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 0); g.lineTo(64, 64); g.lineTo(32, 64); g.fill(); g.beginPath(); g.moveTo(-64, 0); g.lineTo(-32, 0); g.lineTo(0, 64); g.lineTo(-32, 64); g.fill(); }) }); caneMat.map.repeat.set(7, 1);
  const ornMats = ornCols.map(metal), ginger = std(0xb8722f), icing = std(0xfff6e6), ice = std(0xeaf7ff, { roughness: 0.2, metalness: 0.2 }), ribbon = std(berry, { roughness: 0.45 });
  const makers = {
    bauble(g, i) { mesh(G.ball, ornMats[i % 3], 0, 0, 0, g); mesh(G.cap, gold, 0, 0.21, 0, g); mesh(G.hook, gold, 0, 0.27, 0, g); const b = mesh(G.band, i % 3 === 1 ? icing : gold, 0, 0, 0, g); b.rotation.x = Math.PI / 2; },
    bell(g) { mesh(G.bell, gold, 0, 0.03, 0, g).material = bellMat; mesh(G.clap, gold, 0, -0.17, 0, g); mesh(G.knot, ribbon, 0, 0.23, 0, g); },
    star(g, i) { mesh(G.star, i % 2 ? gold : ornMats[(i + 1) % 3], 0, 0, 0, g); },
    ginger(g) { mesh(G.ginger, ginger, 0, 0, 0, g); for (const [x, y] of [[-0.04, 0.19], [0.04, 0.19], [0, 0.02], [0, -0.06]]) mesh(G.dot, icing, x, y, 0.06, g); },
    cane(g) { mesh(G.cane, caneMat, 0, 0, 0, g); },
    flake(g) { for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 3; mesh(G.arm, ice, 0, 0, 0, p); for (const s of [1, -1]) for (const d of [1, -1]) { const w = mesh(G.twig, ice, d * 0.045, s * 0.14, 0, p); w.rotation.z = -d * s * 0.8; } g.add(p); } },
    bloom(g) { for (let i = 0; i < 5; i++) { const p = mesh(G.ball, bloomMat, Math.cos(i * 1.257 + 1.57) * 0.13, Math.sin(i * 1.257 + 1.57) * 0.13, 0, g); p.scale.set(0.52, 0.52, 0.25); } mesh(G.knot, gold, 0, 0, 0.05, g); },
    dodo(g) { const b = mesh(G.ball, dodoMat, 0, -0.06, 0, g); b.scale.set(0.8, 0.8, 1); const n = mesh(G.cap, dodoMat, 0, 0.1, 0.1, g); n.scale.set(1.2, 2.4, 1.2); const h = mesh(G.ball, icing, 0, 0.22, 0.12, g); h.scale.setScalar(0.48); const k = mesh(G.cap, gold, 0, 0.19, 0.25, g); k.rotation.x = 1.6; k.scale.set(0.8, 2, 0.8); for (const s of [-1, 1]) { mesh(G.dot, dodoEye, s * 0.06, 0.25, 0.19, g); mesh(G.arm, gold, s * 0.07, -0.25, 0.02, g).scale.y = 0.35; } const t = mesh(G.ball, icing, 0, 0, -0.2, g); t.scale.setScalar(0.4); },
    bow(g) { for (const d of [1, -1]) { const l = mesh(G.loop, ribbon, d * 0.15, 0.03, 0, g); l.scale.set(1.2, 0.8, 0.8); l.rotation.y = d * 0.5; const t = mesh(G.tail, ribbon, d * 0.09, -0.17, 0, g); t.rotation.z = d * 0.4; } mesh(G.knot, gold, 0, 0, 0.04, g); },
  };
  const bloomMat = std(0xf03a1c, { roughness: 0.4 }), dodoMat = std(0x8b8fa0), dodoEye = std(0x111111);
  const bellMat = metal(GOLD); bellMat.side = THREE.DoubleSide;
  const targets = [skin], hangs = [], bows = [], added = [];
  let made = 0;
  function hang(kind, a, y, scale = 1) {
    const g = new THREE.Group(), swing = new THREE.Group(), turn = new THREE.Group(); // pivot at the hook
    const r = radius(y) + 0.14; g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = Math.PI / 2 - a;
    turn.position.y = -0.2; makers[kind](turn, made++); swing.add(turn); g.add(swing); tree.add(g);
    const hit = mesh(G.hit, skin.material, 0, -0.2, 0, g); hit.visible = false;
    const o = { g, swing, turn, kind, size: scale, want: scale, scale: 0, v: 0, spin: 0, kick: 0, ph: rnd(0, TAU), hit };
    hit.userData.act = () => poke(o); targets.push(hit); hangs.push(o); return o;
  }
  const LIST = mu ? ['bauble', 'dodo', 'bloom', 'bauble', 'bell', 'cane', 'star'] : { winter: ['flake', 'bauble', 'bell', 'bauble', 'star'], newyear: ['star', 'bauble', 'bell', 'bauble', 'star'] }[season] || ['bauble', 'ginger', 'bell', 'bauble', 'cane', 'star'];
  for (let i = 0; i < 34; i++) { const u = (i + 0.5) / 34; hang(LIST[i % LIST.length], i * 2.39996 + 1, 1.25 + (1 - Math.sqrt(1 - u * 0.94)) * 4.6, 1.1 - u * 0.3); }
  hangs.forEach((o) => { o.scale = o.want; });
  for (let i = 0; i < 12; i++) { const o = hang('bow', i * 2.39996 + 2.2, 1.5 + (i / 12) * 3.7, 0.9); o.want = 0; bows.push(o); }

  // ---------- topper ----------
  const topper = new THREE.Group(); topper.position.y = TOP + 0.36; tree.add(topper);
  const starMat = std(0xffd35a, { roughness: 0.25, metalness: 0.5, emissive: season === 'winter' ? 0x9fdcff : 0xffa820, emissiveIntensity: 0.5 });
  if (season === 'winter') { for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 3; mesh(new THREE.BoxGeometry(0.09, 1.15, 0.09), starMat, 0, 0, 0, p); for (const s of [1, -1]) for (const d of [1, -1]) { const w = mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), starMat, d * 0.11, s * 0.38, 0, p); w.rotation.z = -d * s * 0.8; } topper.add(p); } starMat.color.set(0xeaf7ff); } else mesh(extrude(starShape(0.55, 0.24), 0.12), starMat, 0, 0, 0, topper);
  const starGlow = glowSprite(season === 'winter' ? 0xbfe6ff : 0xffd27a, 3, 0.5, topper);
  const starHit = mesh(new THREE.SphereGeometry(0.55, 8, 6), skin.material, 0, 0, 0, topper); starHit.visible = false; targets.push(starHit);
  let starSpin = 0;
  starHit.userData.act = () => { starSpin = 14; burst(topper, 60, 3); fx.bell([784, 988, 1175, 1568]); };

  // ---------- presents: tap to open ----------
  const presents = [];
  [[1.15, 0.5, 0.62, 0xb3243a, 0xf6e2b8], [2.3, 0.42, 0.52, 0x2f6ea5, 0xffffff], [3.4, 0.6, 0.45, 0x1f7a55, 0xe3b657], [4.7, 0.44, 0.6, 0xe3b657, 0x8a1526], [5.75, 0.52, 0.42, 0xf1e3c4, 0xb3243a]].forEach(([a, w, h, c, rc], i) => {
    const g = new THREE.Group(); g.position.set(Math.cos(a) * 1.62, 0.04, Math.sin(a) * 1.62); g.rotation.y = -a + i; world.add(g);
    const cm = std(c, { roughness: 0.4 }), rm = std(rc, { roughness: 0.35 });
    mesh(new RoundedBoxGeometry(w, h, w, 2, 0.03), cm, 0, h / 2, 0, g); mesh(new THREE.BoxGeometry(w + 0.02, h, 0.1), rm, 0, h / 2, 0, g); mesh(new THREE.BoxGeometry(0.1, h, w + 0.02), rm, 0, h / 2, 0, g);
    const lid = new THREE.Group(); lid.position.y = h; g.add(lid);
    mesh(new RoundedBoxGeometry(w + 0.06, 0.12, w + 0.06, 2, 0.03), cm, 0, 0, 0, lid); mesh(new THREE.BoxGeometry(w + 0.08, 0.125, 0.1), rm, 0, 0, 0, lid); mesh(new THREE.BoxGeometry(0.1, 0.125, w + 0.08), rm, 0, 0, 0, lid);
    for (const d of [1, -1]) { const l = mesh(G.loop, rm, d * 0.12, 0.13, 0, lid); l.rotation.set(0, 0, d * 0.5); }
    const hit = mesh(new THREE.BoxGeometry(w + 0.15, h + 0.35, w + 0.15), skin.material, 0, h / 2 + 0.1, 0, g); hit.visible = false; targets.push(hit);
    const o = { g, lid, h, t: 9, hue: i }; presents.push(o);
    hit.userData.act = () => { if (o.t > 2.4) o.t = 0; burst(lid, 46, 3.4); fx.bell([523 + i * 60, 659 + i * 60, 784 + i * 60]); };
  });

  // ---------- train ----------
  const TR = 2.36;
  for (const r of [TR - 0.11, TR + 0.11]) { const t = mesh(new THREE.TorusGeometry(r, 0.022, 6, 100), std(0x8b8f99, { metalness: 0.7, roughness: 0.35 }), 0, 0.07, 0, world); t.rotation.x = Math.PI / 2; }
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.03, 0.08), std(0x6d4325), 64);
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; tmp.position.set(Math.cos(a) * TR, 0.05, Math.sin(a) * TR); tmp.rotation.set(0, -a, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); ties.setMatrixAt(i, tmp.matrix); } world.add(ties);
  const wheelG = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), cars = [], wheels = [];
  function wagon(fn) { const g = new THREE.Group(); fn(g); for (const x of [-0.13, 0.13]) for (const z of [-0.14, 0.14]) { const w = mesh(wheelG, gold, x, 0.14, z, g); w.rotation.x = Math.PI / 2; wheels.push(w); } world.add(g); const hit = mesh(new THREE.BoxGeometry(0.55, 0.6, 0.45), skin.material, 0, 0.35, 0, g); hit.visible = false; targets.push(hit); hit.userData.act = () => { rush = 1; fx.bell([880, 1109]); puff(14); }; cars.push(g); return g; }
  const chimney = new THREE.Object3D(); let rush = 0, trainA = 1.2;
  wagon((g) => { // engine faces -x... the group is turned to follow the track
    const red = std(0xc22a3d, { roughness: 0.35 }), boiler = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 20), red, 0.08, 0.32, 0, g); boiler.rotation.z = Math.PI / 2;
    mesh(new RoundedBoxGeometry(0.2, 0.34, 0.28, 2, 0.02), std(0x1c5a43), -0.17, 0.36, 0, g); mesh(new THREE.BoxGeometry(0.26, 0.04, 0.34), red, -0.17, 0.54, 0, g); mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.17, 12), std(0x22282f), 0.16, 0.5, 0, g);
    mesh(new THREE.BoxGeometry(0.52, 0.05, 0.22), std(0x22282f), 0, 0.18, 0, g); mesh(G.dot, new THREE.MeshBasicMaterial({ color: 0xfff0b0 }), 0.27, 0.33, 0, g); chimney.position.set(0.16, 0.62, 0); g.add(chimney); glowSprite(0xffe9a8, 0.45, 0.8, g).position.set(0.3, 0.33, 0);
  });
  [[0xd0872f, 0x2f6ea5], [0x1c5a43, 0xd9495c], [0x31588a, 0xe3b657]].forEach(([c, load]) => wagon((g) => { mesh(new RoundedBoxGeometry(0.46, 0.16, 0.28, 2, 0.02), std(c), 0, 0.26, 0, g); mesh(new THREE.BoxGeometry(0.48, 0.03, 0.3), gold, 0, 0.34, 0, g); mesh(new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.02), std(load), -0.08, 0.43, 0, g); mesh(G.knot, gold, 0.13, 0.4, 0, g); }));

  // ---------- sparks ----------
  const NS = 420, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3), sparks = Array.from({ length: NS }, () => ({ life: 0 }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sparkPts = new THREE.Points(sg, pointsMat(0.3)); sparkPts.frustumCulled = false; world.add(sparkPts);
  let slot = 0; const at = new THREE.Vector3();
  function emit(p, vx, vy, vz, life, c, grav = 4) { Object.assign(sparks[slot], { x: p.x, y: p.y, z: p.z, vx, vy, vz, life, max: life, c, grav }); slot = (slot + 1) % NS; }
  const R = (a, b) => a + Math.random() * (b - a);
  function burst(obj, n, power) {
    if (!lively()) return;
    obj.getWorldPosition(at); world.worldToLocal(at);
    for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.2, 1) * power; emit(at, Math.cos(a) * q * 0.6, R(0.2, 1) * power, Math.sin(a) * q * 0.6, R(0.6, 1.5), lightCols[i % 4]); }
  }
  const steam = new THREE.Color(0xd8e2ea);
  function puff(n) { if (!lively()) return; chimney.getWorldPosition(at); world.worldToLocal(at); for (let i = 0; i < n; i++) emit(at, R(-0.2, 0.2), R(0.4, 0.9), R(-0.2, 0.2), R(0.8, 1.4), steam, -0.2); }
  const NR = 170, rp = new Float32Array(NR * 3), rc = new Float32Array(NR * 3), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.BufferAttribute(rc, 3));
  const swirl = new THREE.Points(rg, pointsMat(0.26)); swirl.frustumCulled = false; scene.add(swirl);
  const NF = 130, fp = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) fp.set([rnd(-3, 3), rnd(0, 7.4), rnd(-3, 3)], i * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ map: DOT, color: mu ? 0xff6a3a : 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })));

  // ---------- controls ----------
  function poke(o) { o.spin = 13; o.kick = 1; if (lively()) burst(o.turn, 22, 2.4); const i = hangs.indexOf(o) % 12; fx.bell([523 + i * 45, 784 + i * 45]); }
  let choice = mu ? 'dodo' : LIST.includes('ginger') ? 'ginger' : 'bauble';
  function decorate(a, y) {
    const o = hang(choice, a, Math.min(5.2, Math.max(1.2, y)), 1.15); o.scale = 0.01; added.push(o); burst(o.turn, 26, 2.2); fx.bell([659, 880, 1319]);
    if (added.length > 40) drop(added.shift());
    clear.hidden = false; say(`${NAMES[choice]} added. ${added.length} on the tree.`);
  }
  function drop(o) { tree.remove(o.g); targets.splice(targets.indexOf(o.hit), 1); hangs.splice(hangs.indexOf(o), 1); }
  const NAMES = { bauble: 'Bauble', ginger: 'Gingerbread', bell: 'Bell', star: 'Star', cane: 'Candy cane', flake: 'Snowflake', dodo: 'Dodo', bloom: 'Flamboyant flower' };
  const ICON = {
    bauble: '<circle cx="12" cy="14" r="8" fill="var(--orn1)"/><path d="M10 3h4v4h-4z" fill="#e3b657"/>', ginger: '<circle cx="12" cy="7" r="5" fill="#c98343"/><path d="M4 12h16v4h-4l2 6h-4l-2-3-2 3H6l2-6H4z" fill="#c98343"/>',
    bell: '<path d="M12 3c6 0 5 9 8 14H4C7 12 6 3 12 3z" fill="#e3b657"/><circle cx="12" cy="19" r="3" fill="#b98a34"/>', star: '<path d="M12 2l3 7 7 .5-5.500 4.700 2 7.300-6.500-4-6.500 4 2-7.300L2 9.500 9 9z" fill="#ffd76a"/>',
    dodo: '<ellipse cx="10" cy="15" rx="7" ry="6" fill="#a2a6b8"/><circle cx="15" cy="7" r="4" fill="#e9e2d6"/><path d="M17 6l6 3-6 2z" fill="#e3b657"/><path d="M8 20v3M12 20v3" stroke="#e3b657" stroke-width="2"/>', bloom: '<g fill="#ff5a34"><circle cx="12" cy="6" r="4"/><circle cx="18" cy="11" r="4"/><circle cx="16" cy="18" r="4"/><circle cx="8" cy="18" r="4"/><circle cx="6" cy="11" r="4"/></g><circle cx="12" cy="12.500" r="3" fill="#ffd76a"/>',
    cane: '<path d="M8 21V8a4 4 0 0 1 8 0" fill="none" stroke="#fff" stroke-width="5"/><path d="M8 21V8a4 4 0 0 1 8 0" fill="none" stroke="#d8293f" stroke-width="5" stroke-dasharray="4 4"/>', flake: '<path d="M12 2v20M3 7l18 10M21 7L3 17" stroke="#eaf7ff" stroke-width="2.500" stroke-linecap="round"/>',
  };
  const bar = document.createElement('div'); bar.className = 'deco'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Decorate the tree');
  const live = document.createElement('p'); live.className = 'sr'; live.setAttribute('role', 'status'); const say = (t) => { live.textContent = t; };
  const picks = [...new Set(LIST)].map((k) => { const b = document.createElement('button'); b.type = 'button'; b.title = NAMES[k]; b.setAttribute('aria-label', `Hang: ${NAMES[k]}`); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`; b.addEventListener('click', () => { choice = k; mark(); decorate(Math.PI / 2 + yaw + R(-0.8, 0.8), R(2.2, 4.8)); wake(); }); b.dataset.k = k; bar.append(b); return b; });
  const mark = () => picks.forEach((b) => b.classList.toggle('on', b.dataset.k === choice)); mark();
  const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'txt'; clear.textContent = 'Clear mine'; clear.hidden = true; clear.addEventListener('click', () => { added.splice(0).forEach(drop); clear.hidden = true; say('Your decorations were removed.'); picks[0].focus(); wake(); }); bar.append(clear);
  const hint = document.createElement('p'); hint.className = 'deco-hint'; hint.textContent = 'Drag to spin. Tap the tree to decorate it. Try the presents and the train too.';
  box.after(bar, hint, live);

  const SHOWS = ['Twinkle', 'Chase', 'Waterfall', 'Heartbeat'], btn = document.getElementById('tree-btn');
  let show = 0, held = -99, amount = 0.5, starOn = false, shake = 0, yaw = 0.3, vel = 0, drag = null, time = 2, hop = 0, nextPoke = 2;
  const setShow = (i) => { show = i % 4; btn.querySelector('span').textContent = SHOWS[show]; };
  btn.addEventListener('click', () => { held = time; setShow(show + 1); shake = 1; fx.bell([659, 784, 1047]); wake(); }); setShow(0);
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) { const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, cam); const hits = ray.intersectObjects(targets, false); const first = hits[0]; if (!first) return null; // an ornament just under the surface still counts
    return hits.find((h) => h.object !== skin && h.distance < first.distance + 0.35 && (!h.object.userData.off)) || first; }
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false }; cv.setPointerCapture(e.pointerId); vel = 0; });
  cv.addEventListener('pointermove', (e) => {
    if (drag) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true; if (drag.moved) { const d = (e.clientX - drag.last) * 0.011; yaw += d; vel = vel * 0.6 + d * 60 * 0.4; cv.classList.add('dragging'); wake(); } drag.last = e.clientX; } else if (e.pointerType === 'mouse') { const h = pick(e); cv.style.cursor = h ? (h.object === skin ? 'copy' : 'pointer') : 'grab'; }
  });
  const end = (e) => {
    if (!drag) return; const tap = !drag.moved && e.type === 'pointerup'; drag = null; cv.classList.remove('dragging'); if (fx.still || fx.isPaused()) vel = 0;
    if (tap) { const h = pick(e); if (h) { if (h.object === skin) { const p = tree.worldToLocal(h.point.clone()); decorate(Math.atan2(p.z, p.x), p.y + 0.2); } else h.object.userData.act(); } else { shake = 1; hop = 1; } wake(); }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', '3D Christmas tree. Press the left and right arrow keys to turn it.');
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (!d) return; e.preventDefault(); yaw += d; wake(); });

  // ---------- loop ----------
  const c2 = new THREE.Color();
  function frame(dt) {
    time += dt;
    if (!drag) { vel *= Math.exp(-dt * 1.6); yaw += (vel + (lively() ? 0.16 : 0)) * dt; }
    shake *= Math.exp(-dt * 2.6); hop *= Math.exp(-dt * 3);
    world.rotation.y = yaw; tree.rotation.z = Math.sin(time * 1.1) * 0.012 + Math.sin(time * 15) * shake * 0.05; tree.rotation.x = Math.cos(time * 0.9) * 0.01; world.position.y = Math.abs(Math.sin(time * 7)) * hop * 0.25;
    wind.value = time + shake * 2;
    bulbs.forEach((b, i) => {
      const on = b.rank < amount ? 1 : 0;
      let k = [0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.8 + b.r)), ((i / 10 + time * 0.8) % 1) < 0.45 ? 1 : 0.15, ((b.y * 0.36 + time * 0.6) % 1) < 0.45 ? 1 : 0.15, 0.3 + 0.7 * Math.pow(Math.abs(Math.sin(time * 2.2)), 6)][show];
      b.v += (on * k - b.v) * (dt ? Math.min(1, dt * 9) : 1); k = b.v + shake * on * 0.4;
      c2.copy(show === 3 ? lightCols[1] : lightCols[(i + show) % 4]); hc[i * 3] = c2.r * k * 0.7; hc[i * 3 + 1] = c2.g * k * 0.7; hc[i * 3 + 2] = c2.b * k * 0.7;
      bulbMesh.setColorAt(i, c2.multiplyScalar(0.22 + k).lerp(snowC, Math.min(0.5, k * 0.35)));
    });
    bulbMesh.instanceColor.needsUpdate = hg.attributes.color.needsUpdate = true;
    for (const o of hangs) {
      if (dt) { o.v += ((o.want - o.scale) * 130 - o.v * 11) * dt; o.scale += o.v * dt; o.kick *= Math.exp(-dt * 1.5); o.spin *= Math.exp(-dt * 1.7); o.turn.rotation.y += o.spin * dt; if (o.spin < 0.6) { const q = Math.round(o.turn.rotation.y / TAU) * TAU; o.turn.rotation.y += (q - o.turn.rotation.y) * Math.min(1, dt * 3); } } else o.scale = o.want;
      o.g.visible = o.scale > 0.02; o.g.scale.setScalar(Math.max(0.001, o.scale)); o.hit.userData.off = !o.g.visible;
      o.swing.rotation.z = Math.sin(time * 1.9 + o.ph) * (0.09 + shake * 0.5 + o.kick * 0.5); o.swing.rotation.x = -0.12 + Math.sin(time * 1.5 + o.ph * 2) * (0.04 + shake * 0.2);
    }
    starSpin *= Math.exp(-dt * 1.4); topper.rotation.y = Math.sin(time * 0.7) * 0.5 - yaw * 0.999 + (topper.userData.s = (topper.userData.s || 0) + starSpin * dt);
    const beat = 0.5 + 0.5 * Math.sin(time * 2.4); starMat.emissiveIntensity = (starOn ? 1.5 : 0.45) + beat * 0.25; starGlow.material.opacity = (starOn ? 0.55 : 0.36) + beat * 0.12; starGlow.scale.setScalar((starOn ? 3.8 : 2.8) + beat * 0.5);
    if (dt && Math.random() < dt * (starOn ? 26 : 6)) { topper.getWorldPosition(at); world.worldToLocal(at); const a = R(0, TAU), q = R(0.2, starOn ? 1.5 : 0.7); emit(at, Math.cos(a) * q, R(0.2, 1.6), Math.sin(a) * q, R(0.9, 1.8), lightCols[0], 2.4); }
    for (const p of presents) { p.t += dt; const u = p.t < 2.4 ? Math.sin(Math.min(1, p.t / 0.35) * Math.PI / 2) * (p.t > 1.9 ? Math.max(0, 1 - (p.t - 1.9) / 0.5) : 1) : 0; p.lid.position.y = p.h + u * 0.55; p.lid.rotation.z = u * 0.6; p.g.position.y = 0.04 + (p.t < 2.4 ? 0 : Math.max(0, Math.sin(time * 1.6 + p.hue * 1.3) - 0.93) * 1.1); }
    rush *= Math.exp(-dt * 0.5); const step = (0.32 + rush * 1.5) * dt; trainA -= step;
    cars.forEach((g, i) => { const a = trainA + i * 0.265; g.position.set(Math.cos(a) * TR, 0.02, Math.sin(a) * TR); g.rotation.y = -a + Math.PI / 2; }); wheels.forEach((w) => { w.rotation.y += step * 30; });
    if (dt && Math.random() < dt * (3 + rush * 14)) puff(1);
    for (let i = 0; i < NS; i++) { const s = sparks[i]; if (s.life > 0) { s.life -= dt; s.vy -= s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const k = Math.max(0, s.life / s.max); sp[i * 3] = s.x; sp[i * 3 + 1] = s.y; sp[i * 3 + 2] = s.z; sc[i * 3] = s.c.r * k; sc[i * 3 + 1] = s.c.g * k; sc[i * 3 + 2] = s.c.b * k; } else sp[i * 3 + 1] = -99; }
    sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
    for (let i = 0; i < NR; i++) { const u = (i / NR + time * 0.03) % 1, y = 0.4 + u * 5.9, a = u * 19 + time * 0.5 + (i % 3) * 0.05, r = radius(Math.max(BASE, y)) + 0.36, k = Math.min(1, u * 6, (1 - u) * 6) * (0.45 + 0.4 * Math.sin(time * 5 + i * 7)), q = lightCols[i % 2 ? 0 : (season === 'winter' ? 3 : 0)]; rp[i * 3] = Math.cos(a) * r; rp[i * 3 + 1] = y; rp[i * 3 + 2] = Math.sin(a) * r; rc[i * 3] = q.r * k; rc[i * 3 + 1] = q.g * k; rc[i * 3 + 2] = q.b * k; }
    rg.attributes.position.needsUpdate = rg.attributes.color.needsUpdate = true;
    for (let i = 0; i < NF; i++) { fp[i * 3 + 1] -= dt * (0.35 + (i % 7) * 0.07); fp[i * 3] += Math.sin(time + i) * dt * 0.12; if (fp[i * 3 + 1] < 0) fp[i * 3 + 1] += 7.4; } fg.attributes.position.needsUpdate = true;
    if (dt && time > nextPoke) { nextPoke = time + 3; const o = hangs[Math.floor(Math.random() * hangs.length)]; if (o.want) { o.spin = 9; o.kick = 0.6; } if (time - held > 22 && Math.random() < 0.33) setShow(show + 1); }
    renderer.render(scene, cam);
  }
  let raf = 0, last = 0, seen = true, dead = false, dpr = Math.min(devicePixelRatio || 1, 2), slow = 16, n = 0;
  const lively = () => !fx.still && !fx.isPaused();
  function size() {
    const w = box.clientWidth, h = box.clientHeight, H = cv.clientHeight; if (!w || dead) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, H, false); cam.aspect = w / h;
    cam.fov = 30; const dist = Math.max(16.2, 16.2 * 0.74 / cam.aspect); cam.position.set(0, 4.9, dist); cam.lookAt(0, 3.12, 0); cam.setViewOffset(w, h, 0, h - H, w, H); frame(0); // the canvas reaches above the box to fit the star's glow
  }
  function loop(t) { const ms = t - last; last = t; frame(Math.min(0.05, ms / 1000)); raf = requestAnimationFrame(loop); if (ms < 200) { slow = slow * 0.95 + ms * 0.05; if (++n > 60 && slow > 28 && dpr > 0.8) { dpr = Math.max(0.75, dpr - 0.5); n = 0; slow = 16; size(); } } }
  function sync() { cancelAnimationFrame(raf); raf = 0; room.classList.toggle('asleep', !seen); if (!dead && lively() && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  let once = 0; // with motion off, redraw only when something is changed
  const wake = () => { if (!raf && !once && !dead) once = requestAnimationFrame(() => { once = 0; frame(0); }); };
  new ResizeObserver(size).observe(box);
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; sync(); }).observe(room);
  document.addEventListener('visibilitychange', sync); document.addEventListener('airmotion', sync);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; sync(); bar.remove(); hint.remove(); live.remove(); onLost(); });
  size(); sync();
  return {
    light(p) { amount = p; wake(); },
    step(k, done) { if (k === 2) bows.forEach((o) => { o.want = done ? o.size : 0; }); else { if (done && !starOn) burst(topper, 120, 4); starOn = done; } wake(); },
    shimmy() { shake = 1; wake(); },
    info: renderer.info,
  };
}
