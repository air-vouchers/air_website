// New Year centrepiece: a gold clock tower with fireworks, champagne and balloons.
import { THREE, stage, paint, TAU, R } from './scene3d.js';

export function start({ canvas, box, room, fx, onLost, region }) {
  const mu = region === 'mu'; // Mauritius: the Albion lighthouse instead of the clock tower
  const CY = 3.95, FACE = 0.84;
  const S = stage({ canvas, box, room, fx, onLost, home: true, sparks: 1500, label: mu ? '3D New Year lighthouse' : '3D New Year clock tower', hint: mu ? 'Tap the sky for fireworks. Tap the lighthouse to ring in the New Year. Pop the champagne and the balloons.' : 'Tap the sky for fireworks. Drag the clock hands to midnight. Pop the champagne and the balloons.', onDrop, onMiss: (ray) => { const p = new THREE.Vector3(); ray.ray.at(17, p); firework(p); } });
  const { world, std, metal, gold, mesh, bx, cyl, ball, glow, hit, burst, emit } = S;
  S.base(0x1b2768, 0x2b3a8c);
  const navy = std(0x24347f, { roughness: 0.45 }), cream = std(0xf3dfae, { roughness: 0.7 }), dark = std(0x1b2348);
  // ---- tower ----
  let beam = null;
  const T = new THREE.Group(); world.add(T);
  const clockTower = () => {
  bx(2.1, 0.25, 2.1, navy, 0, 0.15, 0, T); bx(1.8, 0.2, 1.8, gold, 0, 0.36, 0, T);
  bx(1.36, 2.6, 1.36, cream, 0, 1.7, 0, T);
  const win = new THREE.MeshBasicMaterial({ color: 0xffc860 });
  for (let f = 0; f < 4; f++) {
    const g = new THREE.Group(); g.rotation.y = f * Math.PI / 2; T.add(g);
    for (let i = -2; i <= 2; i++) bx(0.07, 2.5, 0.08, gold, i * 0.31, 1.7, 0.7, g);
    for (let r = 0; r < 4; r++) for (let i = -1.5; i <= 1.5; i++) bx(0.1, 0.36, 0.03, win, i * 0.31, 0.86 + r * 0.58, 0.69, g);
    for (let r = 0; r < 4; r++) bx(1.42, 0.05, 0.06, gold, 0, 1.14 + r * 0.58, 0.69, g);
    bx(1.5, 0.3, 0.08, dark, 0, 5.18, 0.83, g);
    for (let i = -2; i <= 2; i++) bx(0.16, 0.2, 0.06, win, i * 0.27, 5.18, 0.86, g);
  }
  bx(1.66, 0.16, 1.66, gold, 0, 3.02, 0, T); bx(1.74, 1.78, 1.74, cream, 0, CY, 0, T); bx(1.94, 0.14, 1.94, gold, 0, 4.92, 0, T); bx(1.64, 0.34, 1.64, dark, 0, 5.16, 0, T); bx(1.86, 0.1, 1.86, gold, 0, 5.36, 0, T);
  for (const x of [-0.84, 0.84]) for (const z of [-0.84, 0.84]) { cyl(0.09, 0.09, 1.9, gold, x, CY, z, T, 10); mesh(new THREE.ConeGeometry(0.11, 0.5, 8), gold, x, 5.2, z, T); }
  const roof = mesh(new THREE.ConeGeometry(1.24, 1.15, 4), navy, 0, 5.98, 0, T); roof.rotation.y = Math.PI / 4;
  };
  const lighthouse = () => {
    const red = std(0xd22a20, { roughness: 0.5 }), white = std(0xfff4e8), rock = std(0x4a4048, { flatShading: true, roughness: 0.95 });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; mesh(new THREE.DodecahedronGeometry(0.42 + (i % 3) * 0.1), rock, Math.cos(a) * 1.05, 0.18, Math.sin(a) * 1.05, T); }
    for (let i = 0; i < 7; i++) { const a = 1.0 - i * 0.075; cyl(a - 0.075, a, 0.68, i % 2 ? white : red, 0, 0.5 + i * 0.68, 0, T, 40); }
    for (const [a, y] of [[0.2, 1.3], [2.3, 2.3], [4.2, 3.3], [1.4, 3.9], [5.4, 1.9]]) { const g = new THREE.Group(); g.rotation.y = a; T.add(g); bx(0.18, 0.32, 0.06, new THREE.MeshBasicMaterial({ color: 0xffc860 }), 0, y, 1.04 - y * 0.11, g); }
    bx(0.42, 0.75, 0.1, navy, 0, 0.6, 1.0, T); cyl(0.78, 0.6, 0.16, white, 0, 5.02, 0, T, 36); mesh(new THREE.TorusGeometry(0.76, 0.025, 8, 50), gold, 0, 5.36, 0, T).rotation.x = Math.PI / 2; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; cyl(0.014, 0.014, 0.28, gold, Math.cos(a) * 0.76, 5.22, Math.sin(a) * 0.76, T, 6); }
    cyl(0.42, 0.42, 0.75, new THREE.MeshBasicMaterial({ color: 0xfff0b8 }), 0, 5.48, 0, T, 24); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cyl(0.025, 0.025, 0.75, gold, Math.cos(a) * 0.44, 5.48, Math.sin(a) * 0.44, T, 6); }
    mesh(new THREE.ConeGeometry(0.62, 0.6, 30), red, 0, 6.15, 0, T); cyl(0.03, 0.03, 0.5, gold, 0, 6.6, 0, T, 8); glow(0xffe6a0, 3, 0.55, 0, 5.48, 0, T);
    beam = new THREE.Group(); beam.position.y = 5.48; T.add(beam); const tex = paint(256, 8, (g) => { const l = g.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, 256, 8); });
    for (const s of [0, Math.PI]) { const g = new THREE.ConeGeometry(0.75, 3.4, 24, 1, true); g.rotateZ(Math.PI / 2); g.translate(1.9, 0, 0); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 3.7, 0.5); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, color: 0xffe0a0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.rotation.y = s; beam.add(m); }
    hit(T, 1.7, 5.6, 1.7, 0, 3.1, 0, () => midnight());
  };
  if (mu) lighthouse(); else clockTower();
  cyl(0.03, 0.06, 0.6, gold, 0, 6.75, 0, T, 8); const tip = ball(0.11, gold, 0, 6.98, 0, T); const tipGlow = glow(0xffd76a, 1.2, 0.6, 0, 6.98, 0, T);
  const faceTex = paint(512, 512, (g) => {
    g.fillStyle = '#fff5d6'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.strokeStyle = '#b98a34'; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 244, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 160, 0, 7); g.stroke();
    g.fillStyle = '#1b2768'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 6); g.fillText(t, 0, -198); g.restore(); });
    for (let i = 0; i < 60; i++) { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 30); g.fillRect(-2, -236, i % 5 ? 3 : 6, 14); g.restore(); }
  });
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, color: 0xf0e4c4 }), hands = [], plane = new THREE.Plane(), P = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let f = 0; f < (mu ? 0 : 4); f++) {
    const g = new THREE.Group(); g.rotation.y = f * Math.PI / 2; T.add(g);
    const face = new THREE.Group(); face.position.set(0, CY, 0.9); g.add(face);
    mesh(new THREE.CircleGeometry(0.8, 60), faceMat, 0, 0, 0, face); mesh(new THREE.TorusGeometry(0.8, 0.055, 10, 60), gold, 0, 0, 0, face);
    const H = new THREE.Group(), M = new THREE.Group(); face.add(H, M); bx(0.075, 0.48, 0.03, dark, 0, 0.18, 0.04, H); bx(0.05, 0.7, 0.03, dark, 0, 0.28, 0.07, M); ball(0.06, gold, 0, 0, 0.08, face);
    hands.push([H, M]);
    hit(face, 1.6, 1.6, 0.1, 0, 0, 0, () => midnight(), { grab: (ray, obj) => turnHands(ray, obj) });
  }
  // ---- hands: real time unless someone is playing with them (minutes on a 12-hour dial) ----
  const real = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: mu ? 'Indian/Mauritius' : 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()); const q = (t) => Number(p.find((x) => x.type === t).value); return (q('hour') % 12) * 60 + q('minute') + q('second') / 60; };
  let dial = real(), held = 0, prev = null, strike = -1, struck = 0;
  function turnHands(ray, obj) {
    strike = -1; obj.getWorldPosition(P); N.set(0, 0, 1).transformDirection(obj.matrixWorld); plane.setFromNormalAndCoplanarPoint(N, P);
    if (!ray.ray.intersectPlane(plane, Q)) return; obj.worldToLocal(Q);
    const a = Math.atan2(Q.x, Q.y); if (prev !== null) { let d = a - prev; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const before = dial; dial += d * 60 / TAU * 4; const b0 = Math.floor(before / 720), b1 = Math.floor(dial / 720); if (b0 !== b1) { dial = b1 > b0 ? b1 * 720 : b0 * 720; chime(); } }
    prev = a; held = 6;
  }
  function onDrop() { prev = null; held = 5; const m = ((dial % 720) + 720) % 720; if (Math.min(m, 720 - m) < 14) { dial = Math.round(dial / 720) * 720; chime(); } }
  const chimeNotes = [659, 523, 587, 392, 392, 587, 659, 523];
  function chime() { if (S.time() - struck < 2) return; struck = S.time(); held = 7; fx.bell(chimeNotes); S.say(mu ? 'Happy New Year!' : 'Midnight! Happy New Year!'); show = 4.5; burst(tip, 160, 4.5); fx.confetti(canvas, document.body, 150); }
  function midnight() { if (strike >= 0) return; if (!S.lively()) { dial = Math.ceil(dial / 720) * 720; held = 1e9; chime(); return; } strike = 0; from = dial; to = Math.ceil((dial + 1) / 720) * 720; }
  let from = 0, to = 0, show = 0;

  // ---- fireworks ----
  const PAL = [['#ffd76a', '#fff3c4', '#ffb52e'], ['#ff5f8a', '#7ab8ff', '#8affc1', '#ffd05a', '#c58bff'], ['#ffffff', '#c9d5ff', '#9fb4ff']].map((a) => a.map((c) => new THREE.Color(c)));
  let pal = 1, amount = 0.5, next = 2.5; const shells = [];
  function firework(p) { if (!S.lively()) return; shells.push({ x: p.x, y: Math.max(3.4, p.y), z: Math.min(-0.2, p.z), t: 0 }); }
  function explode(s) {
    const cs = PAL[pal], c = cs[Math.floor(R(0, cs.length))], c2 = cs[Math.floor(R(0, cs.length))], n = 70 + amount * 90, pw = 1.9 + amount * 2;
    const kind = Math.floor(R(0, 3)); P.set(s.x, s.y, s.z);
    for (let i = 0; i < n; i++) { let u = R(-1, 1), a = R(0, TAU), k = R(0.85, 1); if (kind === 1) { u = Math.sin(a) * 0.65; k = 1.05; } const q = Math.sqrt(1 - u * u); emit(P, Math.cos(a) * q * pw * k, u * pw * k, Math.sin(a) * q * pw * k, R(1.3, 2.2), kind === 2 && i % 2 ? c2 : c, 1.1); }
    fx.bell([196]);
  }
  // ---- champagne ----
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f1ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }), fizz = std(0xffcf5a, { emissive: 0xc98a1e, emissiveIntensity: 0.5, roughness: 0.2 });
  const bowl = new THREE.LatheGeometry([[0.02, 0], [0.1, 0.05], [0.16, 0.22], [0.17, 0.42], [0.14, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 24), fills = [];
  function flute(x, y, z, k = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); world.add(g); cyl(0.13, 0.14, 0.02, glass, 0, 0.01, 0, g); cyl(0.016, 0.016, 0.3, glass, 0, 0.16, 0, g, 8); const f = cyl(0.145, 0.06, 0.4, fizz, 0, 0.51, 0, g); mesh(bowl, glass, 0, 0.3, 0, g); f.scale.y = 0.001; f.visible = false; fills.push({ f, g }); hit(g, 0.4, 0.95, 0.4, 0, 0.45, 0, () => { burst(g, 14, 2); fx.bell([1319, 1568]); }); }
  for (let i = 0; i < 3; i++) flute(-1.95 + i * 0.36, 0.04, 1.35 + (i % 2) * 0.28); flute(1.15, 0.04, 1.85); flute(0.75, 0.04, 2.12);
  const bottle = new THREE.Group(); bottle.position.set(1.85, 0.04, 1.15); world.add(bottle);
  mesh(new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.25, 0.75], [0.2, 0.95], [0.08, 1.2], [0.08, 1.42], [0, 1.42]].map(([x, y]) => new THREE.Vector2(x, y)), 28), std(0x14502f, { roughness: 0.15, metalness: 0.2 }), 0, 0, 0, bottle);
  cyl(0.256, 0.256, 0.36, gold, 0, 0.5, 0, bottle); cyl(0.095, 0.1, 0.28, gold, 0, 1.29, 0, bottle);
  const cork = new THREE.Group(); cork.position.y = 1.46; bottle.add(cork); ball(0.1, std(0xc99a5e), 0, 0.06, 0, cork); cyl(0.07, 0.07, 0.14, std(0xc99a5e), 0, 0, 0, cork); let popT = 9;
  function pop() { if (popT < 4) return; popT = 0; burst(cork, 90, 4.5); fx.bell([1047, 1568, 2093]); S.say('Pop! The champagne is open.'); }
  hit(bottle, 0.7, 1.9, 0.7, 0, 0.85, 0, pop);
  // ---- balloons ----
  const balloons = [], bc = [0xe3b657, 0xe9edff, 0x5d74dc, 0xf6d98c];
  [[-2.2, 2.5, 0.2], [-1.95, 3.2, -0.5], [-1.55, 2.2, -0.9], [2.2, 2.6, 0], [1.75, 3.3, -0.6], [2.35, 2.1, -0.8]].forEach(([x, y, z], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const b = ball(0.33, std(bc[i % 4], { roughness: 0.18, metalness: 0.35 }), 0, 0, 0, g); b.scale.y = 1.18; mesh(new THREE.ConeGeometry(0.06, 0.1, 10), b.material, 0, -0.42, 0, g);
    cyl(0.008, 0.008, y - 0.45, std(0xd8ddf5), 0, -y / 2 - 0.22, 0, g, 5);
    const o = { g, b, y, t: 9, i }; balloons.push(o); hit(g, 0.75, 0.95, 0.75, 0, 0, 0, () => { if (o.t < 3) return; o.t = 0; burst(g, 40, 3); fx.bell([784, 1175]); S.say('A balloon popped.'); });
  });
  // ---- year sign ----
  const now = new Date(), year = String(now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear());
  const sign = mesh(new THREE.PlaneGeometry(2.1, 0.8), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: paint(512, 196, (g) => { const r = g.createLinearGradient(0, 20, 0, 180); r.addColorStop(0, '#fff6d0'); r.addColorStop(0.5, '#f0c24b'); r.addColorStop(1, '#b57d1e'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '176px Gloock, Georgia, serif'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#141d55'; g.strokeText(year, 256, 104); g.fillStyle = r; g.fillText(year, 256, 104); }) }), 0, 0.62, 1.62);
  glow(0xffd76a, 2.2, 0.25, 0, 0.6, 1.55);

  S.button('Launch a firework', () => { firework({ x: R(-2, 2), y: R(4.5, 6.6), z: -1.5 }); if (!S.lively()) S.say('Motion is off, so fireworks are paused.'); });
  S.button('Pop the champagne', pop); S.button(mu ? 'Ring in the New Year' : 'Strike midnight', midnight);
  S.corner('Fireworks', ['Rainbow', 'Silver', 'Gold'], (i) => { pal = [1, 2, 0][i]; firework({ x: R(-1.5, 1.5), y: R(5, 6.4), z: -1.5 }); });
  let full = false, bright = false, shake = 0;
  S.run((dt, t) => {
    shake *= Math.exp(-dt * 3); T.rotation.z = Math.sin(t * 22) * shake * 0.015;
    if (strike >= 0) { strike += dt / 2.6; const u = Math.min(1, strike), k = u * u * (3 - 2 * u); dial = from + (to - from) * k; if (u >= 1) { strike = -1; chime(); } }
    else if (held > 0) held -= dt; else { let d = real() - (((dial % 720) + 720) % 720); if (d > 360) d -= 720; if (d < -360) d += 720; dial += dt ? d * (1 - Math.exp(-dt * 2)) : d; }
    if (beam) beam.rotation.y += dt * (0.5 + (strike >= 0 ? 9 * Math.min(1, strike * 2) : 0) + show * 0.6);
    for (const [H, M] of hands) { H.rotation.z = -dial / 720 * TAU; M.rotation.z = -dial / 60 * TAU; }
    if (dt) { next -= dt; show = Math.max(0, show - dt); if (next < 0) { next = show ? 0.22 : (1.7 - amount * 1.1) * R(0.7, 1.3); firework({ x: R(-2.5, 2.5), y: R(4.2, 6.9), z: R(-2.6, -0.8) }); } }
    for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.t += dt * 1.9; P.set(s.x * (0.5 + 0.5 * s.t), 0.6 + (s.y - 0.6) * (1 - (1 - s.t) ** 2), s.z); emit(P, 0, -0.3, 0, 0.45, PAL[0][1], 0.5); if (s.t >= 1) { explode(s); shells.splice(i, 1); } }
    for (const { f } of fills) { const k = dt ? f.scale.y + ((full ? 1 : 0.001) - f.scale.y) * (1 - Math.exp(-dt * 2.2)) : full ? 1 : 0.001; f.scale.y = k; f.position.y = 0.31 + 0.2 * k; f.visible = k > 0.02; }
    if (full && dt && Math.random() < dt * 7) { const { g } = fills[Math.floor(R(0, fills.length))]; g.getWorldPosition(P); P.y += 0.55; emit(P, R(-0.1, 0.1), R(0.4, 0.8), R(-0.1, 0.1), 0.8, PAL[0][0], 0); }
    popT += dt; cork.visible = popT > 3.4; cork.position.y = 1.46; if (popT < 1.3) { cork.visible = true; cork.position.y = 1.46 + 6 * popT - 4.4 * popT * popT; cork.rotation.z = popT * 9; if (dt && popT < 0.9) { bottle.getWorldPosition(P); P.y += 1.5; for (let i = 0; i < 3; i++) emit(P, R(-0.6, 0.6), R(2, 4), R(-0.6, 0.6), 1, PAL[0][1], 6); } } else cork.rotation.z = 0;
    for (const b of balloons) { b.t += dt; b.g.position.y = b.y + Math.sin(t * 1.1 + b.i * 2) * 0.12; b.g.rotation.z = Math.sin(t * 0.8 + b.i) * 0.06; const k = b.t < 2.4 ? 0.001 : Math.min(1, (b.t - 2.4) * 1.6); b.b.scale.set(k, 1.18 * k, k); }
    tipGlow.material.opacity = (bright ? 0.9 : 0.45) + Math.sin(t * 2.5) * 0.12; tipGlow.scale.setScalar(bright ? 2.6 : 1.3); faceMat.color.setScalar(bright ? 1.25 : 0.95); sign.position.y = 0.62 + Math.sin(t * 1.5) * 0.03;
  });
  return {
    light(p) { amount = p; S.wake(); },
    step(k, done) { if (k === 2) full = done; else { if (done && !bright) midnight(); bright = done; } S.wake(); },
    shimmy() { shake = 1; firework({ x: R(-2, 2), y: R(4.5, 6.6), z: -1.4 }); S.wake(); },
    midnight,
  };
}
