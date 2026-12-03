// Live 3D London street for the landing page. Everything is drawn in code: no image files.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// repeatable randomness, so the street looks the same on every visit
let seed = 7;
let SEASON = 'christmas', SALE = false; // set by start()
const festive = () => SEASON === 'christmas' || SEASON === 'sale'; // trees and wreaths
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const pick = (a) => a[Math.floor(rnd(0, a.length))];

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const glowMat = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

const [dotC, dg] = canvas(64, 64);
{ const g = dg.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffffffb0'); g.addColorStop(1, '#fff0'); dg.fillStyle = g; dg.fillRect(0, 0, 64, 64); }
const DOT = tex(dotC);
function halo(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); return s;
}

// ---------- terraced buildings ----------
function facade(style, shop) {
  const W = 640, H = 960, [c, g] = canvas(W, H), [ec, e] = canvas(W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  g.fillStyle = style.wall; g.fillRect(0, 0, W, H);
  if (style.brick) for (let y = 0, r = 0; y < H; y += 9, r++) for (let x = (r % 2) * -12; x < W; x += 24) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,190,150' : '0,0,0'},${rnd(0.02, 0.16)})`; g.fillRect(x + 1, y + 1, 22, 7); }
  else for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${rnd(0, 0.06)})`; g.fillRect(rnd(0, W), rnd(0, H), rnd(4, 60), rnd(3, 30)); }
  const soot = g.createLinearGradient(0, 0, 0, H); soot.addColorStop(0, '#0008'); soot.addColorStop(0.5, '#0000'); g.fillStyle = soot; g.fillRect(0, 0, W, H);
  // rusticated corner stones and bands between floors
  g.fillStyle = style.trim; for (let y = 0; y < 700; y += 44) { const w = (y / 44) % 2 ? 22 : 34; g.fillRect(0, y, w, 38); g.fillRect(W - w, y, w, 38); }
  for (const y of [18, 246, 470, 688]) { g.fillStyle = style.trim; g.fillRect(0, y, W, 16); g.fillStyle = '#0006'; g.fillRect(0, y + 16, W, 5); }
  const warm = ['#ffc46b', '#ffd998', '#ffb04f', '#ffe3ad'];
  [[60, 150], [285, 165], [510, 152]].forEach(([y, h], row) => {
    for (let k = 0; k < 3; k++) {
      const w = 96, x = 78 + k * 194, on = rnd() < 0.66, col = pick(warm);
      g.fillStyle = style.trim; g.fillRect(x - 14, y - 16, w + 28, h + 28); g.fillStyle = '#0005'; g.fillRect(x - 14, y - 4, w + 28, 4);
      if (row === 1) { g.fillStyle = style.trim; g.beginPath(); g.moveTo(x - 20, y - 16); g.lineTo(x + w / 2, y - 42); g.lineTo(x + w + 20, y - 16); g.fill(); }
      const draw = (t, full) => {
        const gr = t.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col); gr.addColorStop(1, '#b8651f');
        t.fillStyle = on ? gr : full ? '#101b2a' : '#000'; t.fillRect(x, y, w, h);
        if (on) { t.fillStyle = '#7a2f18b0'; t.fillRect(x, y, 16, h); t.fillRect(x + w - 16, y, 16, h); }
        if (on && rnd() < 0.18 && festive()) { t.fillStyle = '#173d24'; t.beginPath(); t.moveTo(x + 48, y + h - 70); t.lineTo(x + 78, y + h); t.lineTo(x + 18, y + h); t.fill(); }
      };
      draw(g, true); draw(e, false);
      for (const t of [g, e]) { t.fillStyle = t === g ? '#f4efe2' : '#000'; t.fillRect(x + w / 2 - 2, y, 4, h); for (const q of [0.25, 0.5, 0.75]) t.fillRect(x, y + h * q - 2, w, q === 0.5 ? 6 : 3); }
      g.fillStyle = '#f5faff'; g.beginPath(); g.ellipse(x + w / 2, y + h + 12, w / 2 + 18, 9, 0, 0, 7); g.fill();
      if (row === 2 && style.balcony) { g.fillStyle = '#0a0d10'; g.fillRect(x - 18, y + h - 46, w + 36, 4); for (let b = -16; b < w + 18; b += 9) g.fillRect(x + b, y + h - 46, 3, 48); }
    }
  });
  // shopfront
  if (shop.clinic) {
    g.fillStyle = '#e9ddcb'; g.fillRect(16, 690, W - 32, 270); e.fillStyle = '#6a5a46'; e.fillRect(16, 690, W - 32, 92);
    for (const t of [g, e]) { const on = t === g; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = on ? '#5a4033' : '#1a0f08'; t.font = '600 64px "Cormorant Upright", Georgia'; t.fillText('Lunavé', W / 2, 724); t.font = '600 17px Montserrat, Arial'; t.fillText('Laser  |  Skin  |  Aesthetics', W / 2, 764);
      const sg = t.createLinearGradient(0, 795, 0, 940); sg.addColorStop(0, on ? '#fff3dc' : '#f4d9a6'); sg.addColorStop(1, on ? '#e8c592' : '#b98f5c'); t.fillStyle = sg; t.fillRect(44, 800, 376, 120); t.fillRect(470, 800, 112, 128);
      t.fillStyle = on ? '#cdbba3' : '#2a1d12'; t.fillRect(228, 800, 8, 120); t.fillRect(44, 836, 376, 5); t.fillRect(470, 836, 112, 5); if (on) { t.fillStyle = '#fbf5ec'; t.fillRect(90, 880, 90, 30); t.fillRect(280, 880, 90, 30); } t.fillStyle = on ? '#8a6a55' : '#241509'; t.font = 'italic 500 34px "Cormorant Garamond", Georgia'; t.fillText('gift cards', 328, 820); }
  } else {
  g.fillStyle = shop.color; g.fillRect(16, 706, W - 32, 254);
  g.fillStyle = '#0007'; g.fillRect(16, 775, W - 32, 6);
  for (const t of [g, e]) {
    t.fillStyle = t === g ? '#f7dea0' : '#d8ad55'; t.textAlign = 'center'; t.textBaseline = 'middle';
    let fs = 52; do { t.font = `600 ${fs}px Cormorant Upright, Georgia, serif`; fs -= 2; } while (t.measureText(shop.name).width > W - 100); t.fillText(shop.name, W / 2, 743);
    const sg = t.createLinearGradient(0, 795, 0, 940); sg.addColorStop(0, '#fff0c4'); sg.addColorStop(1, '#e89a3d'); t.fillStyle = sg; t.fillRect(44, 795, 330, 138); t.fillRect(466, 812, 110, 92);
    for (let i = 0; i < 9; i++) { const bx = 56 + i * 35, bh = rnd(18, 62); t.fillStyle = pick(['#8d1f2c', '#245b42', '#6f4420', '#274a72', '#c99a44']); t.fillRect(bx, 932 - bh, 28, bh); t.fillStyle = '#ffe9b0'; t.fillRect(bx + 12, 932 - bh, 4, bh); }
    t.fillStyle = t === g ? shop.color : '#000'; for (const x of [150, 258]) t.fillRect(x, 795, 7, 138); t.fillRect(518, 812, 5, 92);
  }
  if (SALE) for (const t of [g, e]) { t.fillStyle = '#c4142b'; t.fillRect(150, 812, 112, 52); t.fillStyle = '#fff3d4'; t.font = '700 40px Montserrat, Arial'; t.fillText('SALE', 206, 840); }
  if (festive()) { g.strokeStyle = '#2f6b45'; g.lineWidth = 13; g.beginPath(); g.arc(521, 850, 25, 0, 7); g.stroke(); g.fillStyle = '#d32a40'; g.fillRect(510, 872, 22, 12); }
  }
  return new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0xffffff, emissiveMap: tex(ec), emissiveIntensity: 1.25 });
}

let clinicZ = -15;
function buildings(scene, brand) {
  const styles = [
    { wall: '#80422f', trim: '#d9cdb6', brick: true, balcony: true }, { wall: '#e6dbc3', trim: '#fbf5e6', balcony: true }, { wall: '#4d7d94', trim: '#eef0e8' },
    { wall: '#a85d63', trim: '#f4e7dd', balcony: true }, { wall: '#614a38', trim: '#cfc0a0', brick: true }, { wall: '#c4a256', trim: '#f7edd2' }, { wall: '#5e7f67', trim: '#eef1e2', balcony: true }, { wall: '#93512f', trim: '#e7dbc6', brick: true },
  ];
  const names = ['Tea Rooms', 'Bookshop', 'Toys & Games', 'Bakery', 'Florist', 'Chocolates', 'Antiques', 'Records', 'Cheese & Wine', 'Hats'];
  const paint = ['#173a2f', '#5c1420', '#14294a', '#2c2c30', '#3d2350', '#0e3c46'];
  const snow = lam(0xeaf3ff), dark = lam(0x2c2b2e), slate = lam(0x39424d), pot = lam(0x9a4f32), side = lam(0x3a302b);
  let k = 0;
  for (const s of [-1, 1]) {
    for (let z = 10, i = 0; z > -72; i++, k++) {
      const w = rnd(9.2, 10.8), h = rnd(13.6, 17.2), st = styles[(k * 3 + (s > 0 ? 1 : 0)) % styles.length];
      const isBrand = s > 0 && i === 2; if (isBrand) clinicZ = z - w / 2;
      const front = facade(st, isBrand ? { clinic: true } : { name: names[k % names.length], color: paint[k % paint.length] });
      const b = new THREE.Group(); b.position.set(s * 11, 0, z - w / 2); b.rotation.y = -s * Math.PI / 2;
      b.add(box(w, h, 9, side, 0, h / 2, -4.5));
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front); f.position.set(0, h / 2, 0.02); b.add(f);
      const trim = lam(st.trim);
      b.add(box(w + 0.1, 0.5, 0.7, trim, 0, h - 0.1, 0.25), box(w + 0.2, 0.25, 0.9, snow, 0, h + 0.26, 0.25), box(w - 0.2, 0.22, 0.5, trim, 0, h * 0.272, 0.2), box(w - 0.2, 0.12, 0.56, snow, 0, h * 0.272 + 0.16, 0.2));
      // sloped slate roof with snow, dormers and chimneys
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, w * 0.707, 2.6, 4, 1), i % 2 ? snow : slate); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; roof.position.set(0, h + 1.6, -4.5); b.add(roof);
      for (const cx of [-w / 2 + 0.8, w / 2 - 0.8]) if (rnd() < 0.7) { b.add(box(1, 2.6, 1.6, dark, cx, h + 1.4, -2.4), box(1.15, 0.2, 1.75, snow, cx, h + 2.75, -2.4)); for (const pz of [-2.8, -2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 8), pot); p.position.set(cx, h + 3.1, pz); b.add(p); } }
      // awning over the shop window
      const [ac, ag] = canvas(256, 64); for (let q = 0; q < 16; q++) { ag.fillStyle = q % 2 ? '#f6efdf' : isBrand ? brand.colors.accent : pick(['#9c1d30', '#9c1d30', '#1c5a43', '#24406e']); ag.fillRect(q * 16, 0, 16, 64); }
      if (!isBrand) { const aw = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, 1.5), new THREE.MeshLambertMaterial({ map: tex(ac), side: THREE.DoubleSide })); aw.position.set(-w * 0.17, h * 0.175, 0.7); aw.rotation.x = -0.95; b.add(aw); }
      scene.add(b); z -= w;
    }
  }
}

// ---------- road, pavements, kerb snow ----------
function ground(scene) {
  const L = 230, mid = -80;
  const mirror = new Reflector(new THREE.PlaneGeometry(22, L), { textureWidth: 640, textureHeight: 640, color: 0x8a94a6, clipBias: 0.003, multisample: 0 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -0.03, mid); scene.add(mirror);
  const [c, g] = canvas(512, 1024), img = g.createImageData(512, 1024);
  for (let i = 0; i < img.data.length; i += 4) { const x = (i / 4) % 512, y = Math.floor(i / 2048), n = Math.sin(x * 0.021 + Math.sin(y * 0.0123) * 3) * Math.sin(y * 0.01227 + Math.sin(x * 0.03) * 2), v = 18 + rnd(0, 16); img.data.set([v, v + 2, v + 7, 205 - Math.max(0, n + 0.25) * 125], i); }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#e9edf1'; for (let y = 40; y < 1024; y += 256) g.fillRect(250, y, 12, 130);
  g.fillStyle = '#e3bf45'; g.fillRect(18, 0, 6, 1024); g.fillRect(30, 0, 6, 1024); g.fillRect(476, 0, 6, 1024); g.fillRect(488, 0, 6, 1024);
  const t = tex(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, L), new THREE.MeshLambertMaterial({ map: t, transparent: true })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, mid); scene.add(road);
  const [pc, pg] = canvas(256, 256); pg.fillStyle = '#6a6c73'; pg.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { pg.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd(0, 0.16)})`; pg.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  const pt = tex(pc); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(2, 60);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4.2, L), new THREE.MeshLambertMaterial({ map: pt })); p.rotation.x = -Math.PI / 2; p.position.set(s * 9.05, 0.18, mid); scene.add(p);
    scene.add(box(0.25, 0.26, L, lam(0x8c9099), s * 7, 0.08, mid));
    for (let z = 8; z > -90; z -= rnd(2.5, 5)) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), lam(0xe6f0fb)); m.scale.set(rnd(0.25, 0.5), rnd(0.12, 0.28), rnd(0.9, 2)); m.position.set(s * rnd(7.1, 7.4), 0.16, z); scene.add(m); }
  }
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), lam(0x1a2430)); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.12, -175); scene.add(far);
  return mirror;
}

// ---------- street furniture ----------
function furniture(scene) {
  const iron = lam(0x10171b), lampGlow = glowMat(0xffd796, 1.3), red = lam(0xc4101f, { emissive: 0x3a0208 });
  for (let z = 3; z > -74; z -= 13) for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 7.5, 0.18, z + (s > 0 ? -6 : 0));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 4.6, 8), iron); pole.position.y = 2.3;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.8, 8), iron); base.position.y = 0.4;
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.72, 6), lampGlow); lan.position.y = 4.95;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.36, 6), lam(0xe9f2fb)); cap.position.y = 5.5;
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 8, 18), lam(0x2a6a43, { emissive: 0x06180d })); wreath.position.set(0, 3.5, 0.14);
    const bow = box(0.3, 0.2, 0.12, red, 0, 3.14, 0.24), h = halo(0xffb85c, 2.3, 0.28); h.position.y = 4.95;
    g.add(pole, base, lan, cap, h); if (festive()) g.add(wreath, bow); scene.add(g);
  }
  for (const [x, z] of [[-4.5, -20], [4.5, -20], [-4.5, -48], [4.5, -48]]) { const l = new THREE.PointLight(0xffb469, 65, 26, 1.7); l.position.set(x, 6, z); scene.add(l); }
  // phone boxes
  const [c, g] = canvas(256, 640), [ec, e] = canvas(256, 640);
  e.fillStyle = '#100002'; e.fillRect(0, 0, 256, 640); g.fillStyle = '#c21424'; g.fillRect(0, 0, 256, 640);
  for (const t of [g, e]) { t.fillStyle = t === g ? '#fff5d8' : '#dcc489'; t.fillRect(28, 34, 200, 46); t.fillStyle = '#111'; t.font = '700 30px Montserrat, Arial'; t.textAlign = 'center'; t.fillText('TELEPHONE', 128, 68); for (let r = 0; r < 8; r++) for (const [x, w] of [[34, 36], [78, 100], [186, 36]]) { t.fillStyle = t === g ? '#ffe9b5' : '#c99f55'; t.fillRect(x, 118 + r * 56, w, 47); } }
  const pm = new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0xffffff, emissiveMap: tex(ec), emissiveIntensity: 0.9 });
  for (const [x, z] of [[-8.4, -9], [-8.4, -10.6], [8.5, -17], [-8.4, -38], [8.5, -44]]) {
    const b = new THREE.Group(); b.position.set(x, 0.18, z); b.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.75, 1.1, 2, 0.06), pm));
    b.children[0].position.y = 1.38; const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 6, 0, 7, 0, 0.9), red); dome.position.y = 2.3; b.add(dome, box(1.12, 0.1, 1.12, lam(0xf1f7ff), 0, 2.82, 0)); scene.add(b);
  }
  for (const [x, z] of [[8.2, -6], [-8.2, -27]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.5, 18), red); p.position.set(x, 0.95, z); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.46, 0.26, 18), lam(0xf1f7ff)); d.position.set(x, 1.8, z); const slot = box(0.1, 0.07, 0.34, lam(0x050505), x - Math.sign(x) * 0.34, 1.42, z); scene.add(p, d, slot); }
}

// Twinkling points, used for every fairy light
const twinkles = [];
function sparkle(scene, pts, size = 0.42) {
  const n = pts.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n), q = new THREE.Color();
  pts.forEach(([x, y, z, c], i) => { pos.set([x, y, z], i * 3); q.set(c); col.set([q.r, q.g, q.b], i * 3); ph[i] = rnd(0, 6.3); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, s: { value: size }, px: { value: 800 }, map: { value: DOT } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aColor;attribute float aPhase;uniform float t,s,px;varying vec3 vC;void main(){vC=aColor*(1.15+.85*sin(t*2.2+aPhase));vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(13.,max(1.5,s*px/-m.z));gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform sampler2D map;varying vec3 vC;void main(){gl_FragColor=vec4(vC*.5,texture2D(map,gl_PointCoord).a);}',
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; scene.add(p); twinkles.push(mat); return p;
}

function overheadLights(scene) {
  const pts = [];
  for (let z = -10, i = 0; z > -72; z -= 12, i++) {
    for (let k = 0; k <= 46; k++) { const u = k / 46 * 2 - 1, x = u * 10.6, y = 8.7 + u * u * 2.1; pts.push([x, y, z, k % 5 ? 0xfff0cc : { newyear: 0xffc23d, winter: 0x9fd2f7 }[SEASON] || 0xff5c6c]); if (k % 3 === 0) for (let d = 1; d < 2 + (k % 4); d++) pts.push([x, y - d * 0.36, z, 0xcfe6ff]); }
    if (i % 2 === 0 && SEASON !== 'winter') { // winged spirits, like Regent Street's
      for (const s of [-1, 1]) for (let f = 0; f < 9; f++) for (let k = 2; k < 18; k++) { const a = 0.95 - f * 0.17, r = k * 0.25 * (1 - f * 0.05); pts.push([s * Math.cos(a) * r, 9 + Math.sin(a) * r - r * r * 0.05, z - 2, f % 3 ? 0xe4f1ff : 0xffe2a4]); }
      for (let k = 0; k < 18; k++) { const w = k * 0.05; pts.push([-w, 9.2 - k * 0.14, z - 2, 0xffefc4], [w, 9.2 - k * 0.14, z - 2, 0xffefc4]); }
      for (let k = 0; k < 10; k++) pts.push([Math.cos(k * 0.628) * 0.28, 9.65 + Math.sin(k * 0.628) * 0.28, z - 2, 0xffd36b]);
    } else for (let r = 0; r < 10; r++) for (let k = 1; k < 9; k++) pts.push([Math.cos(r * 0.6283) * k * (r % 2 ? 0.1 : 0.2), 8.4 + Math.sin(r * 0.6283) * k * (r % 2 ? 0.1 : 0.2), z, 0xffd36b]);
  }
  for (const s of [-1, 1]) for (let z = 6; z > -72; z -= 0.75) pts.push([s * 10.6, 4.4 + Math.sin(z * 1.2) * 0.28, z, ({ newyear: [0xffd76a, 0xfff3c4, 0xffb52e, 0xc9d5ff], winter: [0xffffff, 0xcfe9ff, 0xfff3d6, 0x9fd2f7] }[SEASON] || [0xffd27a, 0xff5064, 0x62e3a1, 0x74bdff])[Math.floor(Math.abs(z)) % 4]]);
  sparkle(scene, pts, 0.17);
  if (SALE) for (const z of [-16, -40]) { // banners across the street
    const [c, q] = canvas(1024, 160); q.fillStyle = '#b3172c'; q.fillRect(0, 0, 1024, 160); q.strokeStyle = '#f0cf86'; q.lineWidth = 8; q.strokeRect(10, 10, 1004, 140); q.fillStyle = '#fff3d4'; q.font = '96px Cormorant Upright, Georgia'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('End of Year Sale', 512, 84);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(13, 2), new THREE.MeshBasicMaterial({ map: tex(c), side: THREE.DoubleSide, color: 0xd8d0c8 })); b.position.set(0, 12.4, z); scene.add(b);
  }
  if (!festive()) return;
  // Christmas trees at the end of the street
  const lights = [];
  for (const [x, z, h] of [[-8.7, -66, 7], [8.7, -66, 7], [8.8, -29, 4.2], [-8.8, -53, 4.2]]) {
    for (let k = 0; k < 4; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(h * (0.3 - k * 0.055), h * 0.4, 14), lam(0x1d5636)); cone.position.set(x, 0.2 + h * (0.24 + k * 0.2), z); scene.add(cone); }
    for (let k = 0; k < 110; k++) { const u = k / 110, a = u * 44, r = h * 0.29 * (1 - u) + 0.1; lights.push([x + Math.cos(a) * r, 0.5 + u * h, z + Math.sin(a) * r, pick(SEASON === 'newyear' ? [0xffd76a, 0xfff3c4, 0xffb52e] : [0xffd27a, 0xff5064, 0x74bdff, 0xfff3d4])]); }
    const st = halo(0xffe27a, 1.5, 0.6); st.position.set(x, h + 0.6, z); scene.add(st);
  }
  sparkle(scene, lights, 0.22);
}

// ---------- vehicles ----------
function busTextures() {
  const side = () => {
    const [c, g] = canvas(1024, 480), [ec, e] = canvas(1024, 480); e.fillStyle = '#1a0204'; e.fillRect(0, 0, 1024, 480); g.fillStyle = '#c60f20'; g.fillRect(0, 0, 1024, 480); g.fillStyle = '#eac56a'; g.fillRect(0, 232, 1024, 5);
    for (const t of [g, e]) { for (const [y, h] of [[58, 118], [268, 112]]) for (let k = 0; k < 8; k++) { const gr = t.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fff3cf'); gr.addColorStop(1, '#d89a4b'); t.fillStyle = gr; t.beginPath(); t.roundRect(22 + k * 124, y, 112, h, 12); t.fill(); if ((k * 7 + y) % 3) { t.fillStyle = '#3b2016'; t.beginPath(); t.arc(78 + k * 124, y + h - 40, 17, 0, 7); t.fill(); t.fillRect(54 + k * 124, y + h - 26, 48, 26); } } t.fillStyle = t === g ? '#f7e9c5' : '#8f7641'; t.textAlign = 'center'; t.font = '46px Cormorant Upright, Georgia'; t.fillText({ sale: SALE ? 'End of Year Sale' : 'Season’s Greetings', newyear: 'Happy New Year, London', winter: 'Discover London' }[SEASON] || 'Merry Christmas, London', 512, 222); }
    return [tex(c), tex(ec)];
  };
  const end = (front) => {
    const [c, g] = canvas(300, 480), [ec, e] = canvas(300, 480); e.fillStyle = '#1a0204'; e.fillRect(0, 0, 300, 480); g.fillStyle = '#c60f20'; g.fillRect(0, 0, 300, 480);
    for (const t of [g, e]) { t.fillStyle = front ? '#ffe9bb' : '#e6b46a'; t.beginPath(); t.roundRect(26, 54, 248, 118, 18); t.fill(); t.fillStyle = t === g ? '#33424f' : '#54431f'; t.beginPath(); t.roundRect(26, 250, 248, 124, 18); t.fill(); t.fillStyle = '#0a0a0a'; t.fillRect(60, 184, 180, 48); t.fillStyle = '#ffc54a'; t.font = '700 27px Montserrat, Arial'; t.textAlign = 'center'; t.fillText(front ? '25 WESTMINSTER' : '25', 150, 218, 170); t.fillStyle = front ? '#fffbe8' : '#ff2a1e'; for (const x of [44, 256]) { t.beginPath(); t.arc(x, 420, 21, 0, 7); t.fill(); } }
    return [tex(c), tex(ec)];
  };
  const m = ([a, b]) => new THREE.MeshLambertMaterial({ map: a, emissive: 0xffffff, emissiveMap: b, emissiveIntensity: 0.55 });
  return [m(side()), m(end(true)), m(end(false))];
}
function wheels(g, xs, zs, r) {
  const geo = new THREE.CylinderGeometry(r, r, 0.3, 18); geo.rotateZ(Math.PI / 2); const hub = new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.32, 6); hub.rotateZ(Math.PI / 2);
  const out = []; for (const x of xs) for (const z of zs) { const w = new THREE.Mesh(geo, lam(0x0b0b0c)); w.add(new THREE.Mesh(hub, lam(0xa9adb3))); w.position.set(x, r, z); g.add(w); out.push(w); } return out;
}
function lampsOn(g, w, y, zf, zb) {
  for (const s of [-1, 1]) { const a = halo(0xfff1cf, 1.1, 0.7); a.position.set(s * w, y, zf); const b = halo(0xff2418, 0.8, 0.7); b.position.set(s * w, y, zb); g.add(a, b); }
  const [c, q] = canvas(128, 256), gr = q.createRadialGradient(64, 250, 5, 64, 220, 190); gr.addColorStop(0, '#ffe9b8aa'); gr.addColorStop(1, '#ffe9b800'); q.fillStyle = gr; q.fillRect(0, 0, 128, 256);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(w * 3.4, 9), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.16 })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, zf - 4.6); g.add(beam);
}
function vehicles(scene) {
  const [side, front, back] = busTextures(), list = [], roof = lam(0xe9f0f8);
  const bus = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(2.6, 4.2, 9.4, 4, 0.28), [side, side, roof, lam(0x111111), back, front]); b.position.y = 2.55; g.add(b, box(2.3, 0.14, 8.8, roof, 0, 4.68, 0)); g.userData.wheels = wheels(g, [-1.2, 1.2], [-2.9, 2.8], 0.55); lampsOn(g, 0.95, 0.95, -4.8, 4.8); return g; };
  const black = lam(0x15171b, { emissive: 0x050506 }), glass = lam(0x2c3a47, { emissive: 0x2e2412 });
  const cab = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.95, 4.5, 4, 0.25), black); b.position.y = 0.88; const t = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.95, 2.6, 4, 0.3), glass); t.position.set(0, 1.62, 0.35); const r = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.2, 2.2, 3, 0.1), black); r.position.set(0, 2.08, 0.35); g.add(b, t, r); for (const z of [-0.8, 0.35, 1.5]) g.add(box(1.72, 0.9, 0.1, black, 0, 1.6, z)); const [c, q] = canvas(128, 48); q.fillStyle = '#ffb52e'; q.fillRect(0, 0, 128, 48); q.fillStyle = '#201000'; q.font = '700 34px Montserrat, Arial'; q.textAlign = 'center'; q.fillText('TAXI', 64, 37); g.add(box(0.6, 0.24, 0.18, new THREE.MeshBasicMaterial({ map: tex(c) }), 0, 2.28, -0.5)); g.userData.wheels = wheels(g, [-0.85, 0.85], [-1.4, 1.4], 0.36); lampsOn(g, 0.68, 0.82, -2.3, 2.3); return g; };
  // Britain drives on the left: the left lane heads away from us, the right lane comes towards us
  [[bus, -1, 0], [cab, -1, 34], [bus, -1, 66], [cab, -1, 88], [bus, 1, 18], [cab, 1, 48], [cab, 1, 66], [bus, 1, 88]].forEach(([make, dir, off]) => { const g = make(); g.position.x = dir * 3.1; if (dir > 0) g.rotation.y = Math.PI; scene.add(g); list.push({ g, dir, off }); });
  const span = 104;
  return { list, move(t) { for (const v of list) { const d = ((v.off + t * 5.2 + 6) % span + span) % span; v.g.position.z = v.dir < 0 ? 22 - d : -82 + d; v.g.position.y = Math.sin(t * 7 + v.off) * 0.012; for (const w of v.g.userData.wheels) w.rotation.x = -t * 9; } } };
}

// ---------- people ----------
function people(scene) {
  const list = [];
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group(), coat = lam(pick([0x7b1f2b, 0x233a5c, 0x2d4a3a, 0x3a3136, 0x9b7a45, 0x50304f])), skin = lam(pick([0xd9a07c, 0x8a5a3c, 0xf0c4a2, 0x5e3b28])), dark = lam(0x14151a);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.34, 1, 10), coat); body.position.y = 1.02;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin); head.position.y = 1.7;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 6, 12), lam(pick([0xd32c40, 0xe9c465, 0xf2f2f2]))); scarf.rotation.x = 1.57; scarf.position.y = 1.53;
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6, 0, 7, 0, 1.5), lam(pick([0xc32034, 0x2a5d48, 0x20242c]))); hat.position.y = 1.74;
    const legs = [-0.1, 0.1].map((x) => { const l = box(0.13, 0.62, 0.15, dark, 0, -0.3, 0), p = new THREE.Group(); p.position.set(x, 0.62, 0); p.add(l); g.add(p); return p; });
    g.add(body, head, scarf, hat);
    if (i % 3 === 0) { const u = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 6, 0, 7, 0, 1.15), lam(pick([0xb51d31, 0x22304a, 0x245a44]), { side: THREE.DoubleSide })); u.position.y = 1.72; u.scale.y = 0.75; g.add(u, box(0.03, 1.1, 0.03, dark, 0.2, 1.7, 0)); }
    else if (i % 3 === 1) g.add(box(0.3, 0.36, 0.2, lam(pick([0xd32c40, 0xe9c465, 0x2a6a50])), 0.36, 0.72, 0));
    const s = i % 2 ? 1 : -1, dir = rnd() > 0.5 ? 1 : -1; g.position.x = s * rnd(8.2, 10.2); g.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(g); list.push({ g, legs, dir, off: rnd(0, 84), v: rnd(0.8, 1.3) });
  }
  return (t) => { for (const p of list) { const d = (p.off + t * p.v) % 84; p.g.position.z = p.dir > 0 ? -74 + d : 10 - d; p.g.position.y = 0.18 + Math.abs(Math.sin(t * p.v * 4 + p.off)) * 0.04; p.legs.forEach((l, k) => { l.rotation.x = Math.sin(t * p.v * 4 + p.off + k * Math.PI) * 0.5; }); } };
}

// ---------- landmarks ----------
function bigBen(scene) {
  const g = new THREE.Group(); g.position.set(-12, 0, -118);
  const [c, q] = canvas(256, 1024), [ec, e] = canvas(256, 1024); q.fillStyle = '#b98b47'; q.fillRect(0, 0, 256, 1024);
  const up = q.createLinearGradient(0, 0, 0, 1024); up.addColorStop(0, '#ffdc8a66'); up.addColorStop(0.5, '#0000'); up.addColorStop(1, '#ffcf7099'); q.fillStyle = up; q.fillRect(0, 0, 256, 1024);
  e.fillStyle = '#4a2e0c'; e.fillRect(0, 0, 256, 1024); e.fillStyle = up; e.fillRect(0, 0, 256, 1024);
  for (const t of [q, e]) { for (let x = 0; x <= 256; x += 32) { t.fillStyle = '#4b3213'; t.fillRect(x - 4, 0, 8, 1024); t.fillStyle = '#f3cf86'; t.fillRect(x - 5, 0, 2, 1024); } for (let y = 30; y < 1024; y += 110) { t.fillStyle = '#e9c077'; t.fillRect(0, y - 18, 256, 8); t.fillStyle = '#5a3c16'; t.fillRect(0, y - 10, 256, 4); for (let x = 10; x < 250; x += 32) { t.fillStyle = '#1b1208'; t.beginPath(); t.moveTo(x, y + 78); t.lineTo(x, y + 14); t.quadraticCurveTo(x + 6, y - 2, x + 12, y + 14); t.lineTo(x + 12, y + 78); t.fill(); } } }
  const stone = new THREE.MeshLambertMaterial({ map: tex(c), emissive: 0xffffff, emissiveMap: tex(ec), emissiveIntensity: 1.5, fog: false });
  const gold = lam(0xd6a64e, { emissive: 0x7a4e12, fog: false }), slate = lam(0x415d68, { emissive: 0x14222a, fog: false }), snow = lam(0xeef5ff, { emissive: 0x2c3540, fog: false });
  g.add(box(7, 34, 7, stone, 0, 17, 0), box(8, 0.7, 8, gold, 0, 34, 0), box(8, 8, 8, stone, 0, 38, 0), box(8.8, 0.6, 8.8, gold, 0, 42.2, 0), box(6.6, 3.2, 6.6, glowMat(0xffc766, 0.9), 0, 44, 0));
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) g.add(box(0.4, 3.2, 0.4, gold, k * 1.08, 44, s * 3.5), box(0.4, 3.2, 0.4, gold, s * 3.5, 44, k * 1.08));
  const pyr = (r1, r2, h, y, m) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 4), m); p.rotation.y = Math.PI / 4; p.position.y = y; g.add(p); };
  pyr(2.7, 5.9, 5.6, 48.4, slate); g.add(box(4.2, 0.4, 4.2, snow, 0, 51.3, 0), box(3.4, 1.8, 3.4, glowMat(0xffd27a, 1), 0, 52.3, 0)); pyr(0.1, 2.9, 6.4, 56.4, slate);
  g.add(box(0.2, 3, 0.2, gold, 0, 60.6, 0)); for (const x of [-4, 4]) for (const z of [-4, 4]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4, 6), gold); p.position.set(x, 44.4, z); g.add(p); }
  const [fc, f] = canvas(512, 512), ft = tex(fc);
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.5, 48), new THREE.MeshBasicMaterial({ map: ft, fog: false, color: 0xc9c2b0 })); face.position.set(0, 38, 4.06); g.add(face);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.22, 10, 48), gold); ring.position.copy(face.position); g.add(ring); const h = halo(0xffdc8f, 13, 0.16); h.position.set(0, 38, 5); g.add(h);
  // the Palace of Westminster
  for (let k = 0; k < 4; k++) { g.add(box(9, 13, 8, stone, -8.2 - k * 9, 6.5, -1)); for (const x of [-4, 0, 4]) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 6), gold); s.position.set(-8.2 - k * 9 + x, 15, 1); g.add(s); } }
  g.add(box(8, 30, 8, stone, -40, 15, -8)); scene.add(g);
  let shown = '';
  return () => { // the clock shows the real time in London
    const now = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London' }).format(new Date()); if (now === shown) return; shown = now;
    const [hh, mm] = now.split(':').map(Number); f.fillStyle = '#fff1c9'; f.fillRect(0, 0, 512, 512); f.translate(256, 256); f.strokeStyle = '#3a2a12'; f.lineWidth = 10; f.beginPath(); f.arc(0, 0, 245, 0, 7); f.stroke(); f.lineWidth = 4; f.beginPath(); f.arc(0, 0, 185, 0, 7); f.stroke();
    f.fillStyle = '#2a1d0c'; f.font = '700 46px Georgia'; f.textAlign = 'center'; f.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { f.save(); f.rotate(i * Math.PI / 6); f.fillText(n, 0, -215); f.restore(); });
    for (const [a, l, w] of [[(hh % 12 + mm / 60) * Math.PI / 6, 120, 24], [mm * Math.PI / 30, 195, 14]]) { f.save(); f.rotate(a); f.fillRect(-w / 2, -l, w, l + 34); f.restore(); } f.beginPath(); f.arc(0, 0, 18, 0, 7); f.fill(); f.setTransform(1, 0, 0, 1, 0, 0); ft.needsUpdate = true;
  };
}
function londonEye(scene) {
  const g = new THREE.Group(); g.position.set(22, 25, -122); g.rotation.y = -0.22; const wheel = new THREE.Group(); g.add(wheel); const R = 20;
  const rim = glowMat(0x58a8ff, 0.85); for (const [r, z] of [[R, 0.6], [R, -0.6], [R - 1.3, 0]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 6, 90), rim); t.position.z = z; wheel.add(t); }
  const sp = [], pods = []; for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; sp.push(0, 0, i % 2 ? 1.4 : -1.4, Math.cos(a) * (R - 1.2), Math.sin(a) * (R - 1.2), 0); const b = a + Math.PI / 32; sp.push(Math.cos(a) * R, Math.sin(a) * R, 0.6, Math.cos(b) * (R - 1.3), Math.sin(b) * (R - 1.3), 0, Math.cos(a) * (R - 1.3), Math.sin(a) * (R - 1.3), 0, Math.cos(a) * R, Math.sin(a) * R, -0.6); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); wheel.add(new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0x86bdf2, transparent: true, opacity: 0.5, fog: false })));
  const pg = new THREE.SphereGeometry(0.95, 12, 8); pg.scale(1, 0.8, 1.35); const lights = [];
  for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, p = new THREE.Mesh(pg, glowMat(i % 2 ? 0xff9fc0 : 0xffe1a6, 0.9)); p.position.set(Math.cos(a) * (R + 1.2), Math.sin(a) * (R + 1.2), 0); wheel.add(p); pods.push(p); for (let k = 0; k < 5; k++) { const b = a + k * 0.039; lights.push([Math.cos(b) * R, Math.sin(b) * R, 0.8, [0x66b4ff, 0xd07bff, 0xff6ea8][i % 3]]); } }
  sparkle(wheel, lights, 0.8);
  const leg = lam(0xdbe8f5, { emissive: 0x33404f, fog: false }); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 28, 8), leg); l.position.set(s * 5, -12.4, 3); l.rotation.set(-0.2, 0, s * 0.38); g.add(l); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.4, 18), leg); hub.rotation.x = Math.PI / 2; g.add(hub); scene.add(g);
  return (t) => { wheel.rotation.z = -t * 0.06; };
}
function skyline(scene) {
  const [c, g] = canvas(2048, 512); g.fillStyle = '#132136'; const light = []; const bld = (x, w, h) => { g.fillRect(x, 512 - h, w, h); light.push([x, w, h]); };
  for (let x = 0; x < 2048; x += rnd(24, 56)) bld(x, rnd(26, 62), rnd(50, 150));
  g.beginPath(); g.moveTo(1440, 512); g.lineTo(1500, 40); g.lineTo(1510, 40); g.lineTo(1566, 512); g.fill(); light.push([1472, 60, 270]); // the Shard
  g.beginPath(); g.moveTo(560, 512); g.bezierCurveTo(540, 300, 560, 190, 600, 170); g.bezierCurveTo(640, 190, 660, 300, 640, 512); g.fill(); light.push([570, 60, 250]); // the Gherkin
  g.fillRect(830, 310, 170, 202); g.beginPath(); g.arc(915, 310, 62, Math.PI, 0); g.fill(); g.fillRect(907, 210, 16, 50); g.fillRect(820, 260, 26, 250); g.fillRect(984, 260, 26, 250); // St Paul's
  for (const x of [1080, 1240]) { g.fillRect(x, 270, 46, 242); g.beginPath(); g.moveTo(x - 4, 270); g.lineTo(x + 23, 205); g.lineTo(x + 50, 270); g.fill(); } g.fillRect(1100, 312, 160, 12); g.fillRect(960, 428, 420, 14); // Tower Bridge
  g.lineWidth = 5; g.strokeStyle = '#132136'; for (const [a, b] of [[1080, 960], [1286, 1400]]) { g.beginPath(); g.moveTo(a, 312); g.quadraticCurveTo((a + b) / 2, 425, b, 430); g.stroke(); }
  for (const [x, w, h] of light) for (let i = 0; i < w * h / 190; i++) { g.fillStyle = pick(['#ffd98acc', '#ffc46bb0', '#bcd9ff99']); g.fillRect(x + rnd(2, w - 3), 512 - rnd(6, h - 6), 2.5, 3); }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(210, 46), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, fog: false })); p.position.set(4, 21, -185); scene.add(p);
}
function sky(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=max(0.,p.y);vec3 c=mix(vec3(.19,.15,.23),vec3(.035,.075,.17),smoothstep(0.,.28,h));c=mix(c,vec3(.006,.013,.045),smoothstep(.2,.8,h));gl_FragColor=vec4(c*.42,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); scene.add(m);
  const stars = []; for (let i = 0; i < 260; i++) { const a = rnd(-1.3, 1.3), y = rnd(45, 190); stars.push([Math.sin(a) * 240, y, -Math.cos(a) * 240, 0x9fb4dd]); } sparkle(scene, stars, 0.9);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 40), glowMat(0xfff2d2, 0.8)); moon.position.set(5, 80, -230); moon.material.fog = false; scene.add(moon); const h = halo(0xbfd2ff, 40, 0.12); h.position.copy(moon.position); scene.add(h);
  // Santa's sleigh crossing the sky
  const [c, g] = canvas(1024, 256); g.fillStyle = g.strokeStyle = '#05080f'; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const x = 90 + i * 130, y = 120 + (i % 2) * 8; g.beginPath(); g.ellipse(x, y, 40, 17, -0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 46, y - 32, 18, 11, 0.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 28, y - 6); g.lineTo(x - 42, y - 28); g.moveTo(x - 38, y - 40); g.lineTo(x - 30, y - 68); g.moveTo(x - 34, y - 54); g.lineTo(x - 18, y - 62); g.moveTo(x - 25, y + 10); g.lineTo(x - 54, y + 44); g.moveTo(x - 15, y + 12); g.lineTo(x - 30, y + 54); g.moveTo(x + 24, y + 10); g.lineTo(x + 52, y + 46); g.moveTo(x + 18, y + 12); g.lineTo(x + 30, y + 54); g.stroke(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(60, 112); g.lineTo(670, 116); g.stroke(); g.beginPath(); g.moveTo(660, 118); g.quadraticCurveTo(690, 175, 780, 170); g.lineTo(880, 170); g.lineTo(900, 70); g.quadraticCurveTo(850, 95, 840, 120); g.lineTo(720, 124); g.quadraticCurveTo(690, 100, 660, 118); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(670, 196); g.lineTo(900, 196); g.stroke(); g.beginPath(); g.arc(780, 76, 22, 0, 7); g.ellipse(782, 118, 34, 38, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(760, 66); g.lineTo(826, 42); g.lineTo(798, 78); g.fill(); g.beginPath(); g.ellipse(862, 92, 42, 46, 0, 0, 7); g.fill();
  const santa = new THREE.Mesh(new THREE.PlaneGeometry(26, 6.5), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, fog: false, depthWrite: false })); scene.add(santa);
  const nose = halo(0xff2a2a, 2, 1); scene.add(nose);
  if (SEASON !== 'christmas') { santa.visible = nose.visible = false; return () => {}; }
  return (t) => { const k = ((t + 8) % 34) / 34; santa.position.set(130 - k * 260, 72 + Math.sin(k * 9) * 5, -205); santa.rotation.z = Math.cos(k * 9) * 0.1; nose.position.set(santa.position.x - 12.6, santa.position.y + 1, -204.5); };
}
function snowfall(scene, n) {
  const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([rnd(-24, 24), rnd(0, 26), rnd(-60, 16)], i * 3); r[i] = rnd(0.4, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, px: { value: 800 }, s: { value: 1 }, map: { value: DOT } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float r;uniform float t,px;varying float a;void main(){vec3 q=position;q.y=mod(q.y-t*(1.1+r*1.3),26.);q.x+=sin(t*.6+r*40.+q.y*.3)*.9;vec4 m=modelViewMatrix*vec4(q,1.);a=smoothstep(1.,5.,-m.z)*.85;gl_PointSize=clamp(.13*r*px/-m.z,1.2,16.);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(.9,.95,1.,texture2D(map,gl_PointCoord).a*a);}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); twinkles.push(m); return o;
}

// New Year fireworks above Big Ben and the London Eye
function fireworks(scene) {
  const N = 150, shells = [], tones = [0xffd05a, 0xff5f8a, 0x7ab8ff, 0xfff0c8, 0x8affc1, 0xc58bff];
  for (let i = 0; i < 7; i++) {
    const dir = new Float32Array(N * 3), r = new Float32Array(N);
    for (let k = 0; k < N; k++) { const u = rnd(-1, 1), a = rnd(0, 6.283), q = Math.sqrt(1 - u * u), v = i % 3 ? rnd(0.75, 1) : 1; dir.set([q * Math.cos(a) * v, u * v, q * Math.sin(a) * v], k * 3); r[k] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, age: { value: 2 }, px: { value: 800 }, size: { value: 12 }, c: { value: new THREE.Color() }, map: { value: DOT } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float r;uniform float age,px,size;varying float a;void main(){float k=1.-exp(-3.2*age);vec3 q=position*size*k;q.y-=age*age*2.4;a=smoothstep(2.4,.5,age)*step(0.,age)*(.65+.35*sin(age*38.+r*50.));vec4 m=modelViewMatrix*vec4(q,1.);gl_PointSize=clamp(1.15*px/-m.z,2.,12.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform vec3 c;uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(c*1.5,texture2D(map,gl_PointCoord).a*a);}' });
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); twinkles.push(m); shells.push({ p, m, off: i * 0.47, n: -1 });
  }
  return (t) => shells.forEach((s, i) => {
    const period = 3.3, x = t + s.off, n = Math.floor(x / period);
    if (n !== s.n) { s.n = n; s.p.position.set(Math.sin(n * 12.9 + i * 5.3) * 34 + 8, 50 + Math.sin(n * 7.1 + i * 3.7) * 12, -138); s.m.uniforms.c.value.set(tones[(n + i * 2) % tones.length]); s.m.uniforms.size.value = 10 + ((n * 7 + i * 3) % 7); }
    s.m.uniforms.age.value = x % period;
  });
}

// ---------- start ----------
// A.I.R's own banners: tall ones hanging from the buildings on both sides, and one across the street
const cloths = [];
function brandBanners(scene) {
  const lines = ['Lunavé', 'Gift', 'Cards'], iron = lam(0x14181c), gold = lam(0xd9ac55, { emissive: 0x4a3410 });
  const [c, q] = canvas(512, 1280), g = q.createLinearGradient(0, 0, 512, 1280); g.addColorStop(0, '#8d6f5c'); g.addColorStop(1, '#4a3429'); q.fillStyle = g; q.beginPath(); q.moveTo(0, 0); q.lineTo(512, 0); q.lineTo(512, 1280); q.lineTo(256, 1140); q.lineTo(0, 1280); q.closePath(); q.fill();
  q.strokeStyle = '#f0cf86'; q.lineWidth = 12; q.beginPath(); q.moveTo(26, 26); q.lineTo(486, 26); q.lineTo(486, 1226); q.lineTo(256, 1100); q.lineTo(26, 1226); q.closePath(); q.stroke();
  q.textAlign = 'center'; q.textBaseline = 'middle'; lines.forEach((l, i) => { let f = i ? 132 : 150; do { q.font = `600 ${f}px Cormorant Upright, Georgia`; f -= 4; } while (q.measureText(l).width > 410); q.fillStyle = i ? '#fff3d4' : '#f7d894'; q.fillText(l, 256, 390 + i * 190); });
  q.save(); q.translate(256, 180); q.strokeStyle = '#f7d894'; q.lineWidth = 9; q.lineCap = 'round'; for (let i = 0; i < 6; i++) { q.rotate(Math.PI / 3); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -82); q.moveTo(0, -48); q.lineTo(20, -68); q.moveTo(0, -48); q.lineTo(-20, -68); q.stroke(); } q.restore();
  const mat = new THREE.MeshBasicMaterial({ map: tex(c), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, color: 0xded6ce });
  for (const z of [-3, -14, -26, -39, -52]) for (const s of [-1, 1]) {
    if (z === -3 && s < 0) continue; // the headline sits here
    const x = z === -3 ? 8.3 : 9.1, top = z === -3 ? 11.9 : 12.4;
    const geo = new THREE.PlaneGeometry(2.4, 6, 4, 14).translate(0, -3, 0), m = new THREE.Mesh(geo, mat); m.position.set(s * x, top, z); m.rotation.y = -s * 0.22; scene.add(m); cloths.push({ geo, o: z + s, base: geo.attributes.position.array.slice() });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), iron); rod.rotation.z = Math.PI / 2; rod.position.set(s * (x + 0.25), top + 0.05, z); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), gold); knob.position.set(s * (x - 1.3), top + 0.05, z); scene.add(rod, knob);
  }
  if (!SALE) { // during the sale its own banners hang here
    const [d, t] = canvas(1280, 180); t.fillStyle = '#5f483a'; t.fillRect(0, 0, 1280, 180); t.strokeStyle = '#f0cf86'; t.lineWidth = 8; t.strokeRect(10, 10, 1260, 160); t.fillStyle = '#fff3d4'; t.font = '600 104px Cormorant Upright, Georgia'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(lines.join(' '), 640, 96);
    const geo = new THREE.PlaneGeometry(11.2, 1.6, 24, 2), b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(d), side: THREE.DoubleSide, color: 0xded6ce })); b.position.set(2.2, 12.6, -18); scene.add(b); cloths.push({ geo, o: 3, base: geo.attributes.position.array.slice(), wide: true });
  }
}
function sway(t) { for (const { geo, o, base, wide } of cloths) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], k = wide ? 0.12 : -y / 6 * 0.4; p.setZ(i, Math.sin(t * 1.7 + o + (wide ? x * 0.7 : y * 0.8)) * k); if (!wide) p.setX(i, x + Math.sin(t * 0.9 + o) * k * 0.22); } p.needsUpdate = true; } }

export async function start({ canvas: cv, hero, nav, brand, season, saleOn, still, isPaused }) {
  SEASON = season; SALE = saleOn;
  await Promise.race([Promise.all([document.fonts.load('600 40px "Cormorant Upright"'), document.fonts.load('700 30px Montserrat')]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const phone = innerWidth < 900;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !phone, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x1b2538, 0.0105);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.3, 600);
  scene.add(new THREE.HemisphereLight(0x93aee0, 0x4a3524, 1.25)); const moonL = new THREE.DirectionalLight(0xa9c4ff, 0.8); moonL.position.set(6, 30, 12); scene.add(moonL);
  const santa = sky(scene); skyline(scene); const clock = bigBen(scene), eye = londonEye(scene); buildings(scene, brand); const mirror = ground(scene); furniture(scene); overheadLights(scene); brandBanners(scene);
  const boom = season === 'newyear' ? fireworks(scene) : () => {};
  const cars = vehicles(scene), walk = people(scene); snowfall(scene, phone ? 900 : 2000);
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.26, 0.5, 0.92); composer.addPass(bloom); composer.addPass(new OutputPass());

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const views = [
    { name: 'The street', pos: V(0.3, 6, 15), look: V(0.4, 8.4, -50) },
    { name: 'Lunavé Clinic', pos: V(-1.5, 3.4, clinicZ + 7), look: V(11, 3.6, clinicZ - 1) },
    { name: 'Big Ben', pos: V(0, 7.4, -56), look: V(-6, 27, -118) },
    { name: 'Ride the bus', bus: true },
  ];
  let view = 0, scrollP = 0, mx = 0, my = 0; const look = V(0, 30, -90); cam.position.set(0, 34, 46);
  const buttons = views.map((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.name; b.addEventListener('click', () => { view = i; mark(); if (!running) jump(); }); nav.appendChild(b); return b; });
  const mark = () => { hero.dataset.view = view; buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === view))); }; mark();
  const rider = cars.list[0], P = V(), T = V();
  function target(t) {
    const v = views[view];
    if (v.bus) { const z = rider.g.position.z; P.set(-3.1, 6, z - 4.3); T.set(0, 7.2, z - 40); } else { P.copy(v.pos); T.copy(v.look); P.x += Math.sin(t * 0.16) * 0.7; P.y += Math.sin(t * 0.23) * 0.25; P.z -= Math.sin(t * 0.1) * 1.4; if (view === 0) P.z -= scrollP * 26; }
    P.x += mx * 1.1; P.y = Math.max(1.6, P.y - my * 0.6); T.x += mx * 3; T.y -= my * 2;
  }
  let w = 0, h = 0, dpr = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.5);
  function size() {
    w = hero.clientWidth; h = hero.clientHeight; renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setSize(w, h);
    cam.aspect = w / h; cam.fov = cam.aspect < 0.8 ? 62 : 46; if (w > 900) cam.setViewOffset(w, h, -w * 0.07, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); const px = h * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); twinkles.forEach((m) => { m.uniforms.px.value = px; }); if (!running) draw(0);
  }
  let time = 4, last = 0, raf = 0, running = false, seen = true, slow = 0, frames = 0, lastBusZ = null;
  function draw(dt) {
    time += dt; cars.move(time); walk(time); eye(time); santa(time); boom(time); clock(); sway(time); twinkles.forEach((m) => { m.uniforms.t.value = time; });
    target(time); const k = 1 - Math.exp(-dt * (views[view].bus ? 2.6 : 1.5));
    // when the ridden bus loops back to the start of the street, cut rather than fly backwards
    if (views[view].bus && lastBusZ !== null && rider.g.position.z - lastBusZ > 40) { cam.position.copy(P); look.copy(T); } lastBusZ = rider.g.position.z;
    cam.position.lerp(P, k); look.lerp(T, k); cam.lookAt(look); if (useBloom) composer.render(dt); else renderer.render(scene, cam);
  }
  let useBloom = true;
  function jump() { cars.move(time); target(time); cam.position.copy(P); look.copy(T); draw(0); }
  function loop(now) {
    const ms = now - last; last = now; draw(Math.min(0.05, ms / 1000)); raf = requestAnimationFrame(loop);
    if (ms < 200 && ++frames > 40) { slow = slow * 0.95 + ms * 0.05; if (slow > 30) { frames = 0; slow = 0; lighter(); } }
  }
  function lighter() { // slower computers: sharpness first, then reflections, then glow
    if (dpr > 1) { dpr = 1; size(); } else if (mirror.visible) mirror.visible = false; else if (useBloom) useBloom = false; else if (dpr > 0.7) { dpr = 0.7; size(); }
  }
  function sync() { const go = !still && !isPaused() && seen && !document.hidden; if (go === running) return; running = go; cancelAnimationFrame(raf); if (go) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new ResizeObserver(size).observe(hero); size(); if (still || isPaused()) jump();
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync); document.addEventListener('airmotion', sync);
  addEventListener('scroll', () => { scrollP = Math.min(1, Math.max(0, scrollY / (h || 1))); }, { passive: true });
  hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; cancelAnimationFrame(raf); cv.classList.remove('on'); });
  sync(); draw(0); cv.classList.add('on');
  cv.dispatchEvent(new Event('sceneready')); window.__scene = { fps: () => 1000 / slow, quality: () => ({ dpr, mirror: mirror.visible, useBloom }), info: renderer.info, draw, stop: () => { seen = false; sync(); } };
}

// shared with mauritius.js
export { canvas, tex, box, lam, glowMat, halo, DOT, sparkle, twinkles, fireworks, rnd, pick, sky, wheels, lampsOn };
export const useSeason = (s) => { SEASON = s; };
