// End-of-year centrepiece: a little shop with a turning gift display, shutter, bell and swinging tags.
import { THREE, stage, paint, fitText, TAU, R } from './scene3d.js';

export function start({ canvas, box, room, fx, onLost, brand, offers, region }) {
  const S = stage({ canvas, box, room, fx, onLost, home: true, look: 2.7, dist: 14.6, label: '3D gift shop', hint: 'Drag to look around. Tap a gift to open it, ring the bell, or work the shutter.' });
  const { world, std, metal, gold, mesh, bx, rbx, cyl, ball, glow, hit, burst } = S;
  S.base(S.berry, region === 'mu' ? 0xf0d7a2 : 0xe9e4dc);
  const shade = brand.colors.voucherBg, paintM = std(shade, { roughness: 0.4 }), trim = std(0xf3e3bd), brick = std(0xffffff, { roughness: 0.9, map: paint(256, 256, (g) => { g.fillStyle = '#8d4a38'; g.fillRect(0, 0, 256, 256); for (let y = 0, r = 0; y < 256; y += 16, r++) for (let x = r % 2 * -16; x < 256; x += 32) { g.fillStyle = `hsl(${12 + (x * y) % 8} 42% ${36 + (x * 7 + y * 3) % 10}%)`; g.fillRect(x + 1, y + 1, 30, 14); } }) });
  const G = new THREE.Group(); G.position.z = -0.25; world.add(G);
  // ---- building: 4 wide, open front ----
  bx(4, 0.16, 2.3, std(0x7a5236), 0, 0.12, 0, G); bx(4, 4.7, 0.14, brick, 0, 2.4, -1.1, G);
  for (const s of [-1, 1]) { bx(0.14, 4.7, 2.2, brick, s * 1.95, 2.4, 0, G); rbx(0.3, 3.3, 0.22, paintM, s * 1.88, 1.75, 1.08, G); bx(0.36, 0.14, 0.28, gold, s * 1.88, 3.36, 1.08, G); bx(0.36, 0.2, 0.28, trim, s * 1.88, 0.2, 1.08, G); }
  bx(4, 1.5, 0.2, paintM, 0, 4.0, 1.02, G); bx(4.06, 1.46, 2.26, std(0x7b4434), 0, 4.0, -0.1, G); bx(4.3, 0.14, 2.6, trim, 0, 4.8, 0, G); bx(4.1, 0.26, 2.4, std(0x394049), 0, 4.98, 0, G); cyl(0.14, 0.17, 0.6, std(0x8d4a38), 1.2, 5.35, -0.5, G, 12); cyl(0.14, 0.17, 0.6, std(0x8d4a38), 1.55, 5.35, -0.5, G, 12);
  bx(3.7, 3, 0.04, std(0xf2dcae, { emissive: 0x6a4a20, emissiveIntensity: 0.5 }), 0, 1.75, -1, G); rbx(3.5, 0.5, 0.2, paintM, 0, 0.42, 1.08, G);
  for (let i = -3; i <= 3; i++) bx(0.36, 0.28, 0.03, std(0xffffff, { color: new THREE.Color(shade).multiplyScalar(1.5) }), i * 0.49, 0.42, 1.19, G);
  // back of the shop: door and window
  bx(0.8, 1.7, 0.06, paintM, -0.8, 1, -1.19, G); bx(1.1, 1, 0.06, new THREE.MeshBasicMaterial({ color: 0xffcf7a }), 0.85, 1.6, -1.19, G); bx(1.2, 0.06, 0.1, trim, 0.85, 1.6, -1.2, G); bx(0.06, 1.1, 0.1, trim, 0.85, 1.6, -1.2, G);
  const lampL = new THREE.PointLight(0xffc98a, 9, 6, 1.6); lampL.position.set(0, 2.9, 0.3); G.add(lampL);
  // ---- sign ----
  const signTex = paint(1024, 230, (g, w, h) => { g.fillStyle = shade; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3b657'; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#f9e6b8'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, brand.name, w / 2, h / 2 + 6, w - 110, 110); });
  const signM = new THREE.MeshBasicMaterial({ map: signTex }); mesh(new THREE.PlaneGeometry(3.7, 0.83), signM, 0, 4.2, 1.135, G);
  const bulbs = []; for (let i = 0; i < 34; i++) { const u = i / 34 * 2 * (3.8 + 0.95); let x, y; if (u < 3.8) { x = -1.9 + u; y = 4.67; } else if (u < 4.75) { x = 1.9; y = 4.67 - (u - 3.8); } else if (u < 8.55) { x = 1.9 - (u - 4.75); y = 3.72; } else { x = -1.9; y = 3.72 + (u - 8.55); } const m = new THREE.MeshBasicMaterial({ color: 0x5d4a2a, toneMapped: false }); ball(0.05, m, x, y, 1.18, G); bulbs.push({ m, g: glow(0xffd27a, 0.5, 0, x, y, 1.22, G) }); }
  // ---- awning ----
  const aw = new THREE.Group(); aw.position.set(0, 3.62, 1.13); aw.rotation.x = 0.62; G.add(aw);
  for (let i = 0; i < 12; i++) { const m = std(i % 2 ? 0xfff4e0 : 0xb81f35, { side: THREE.DoubleSide, roughness: 0.75 }), x = -1.92 + i * 0.349; const p = mesh(new THREE.BoxGeometry(0.349, 0.04, 0.85), m, x, 0, 0.42, aw); const s = mesh(new THREE.CircleGeometry(0.174, 16, Math.PI, Math.PI), m, x, 0.01, 0.85, aw); s.rotation.x = -0.62; s.scale.y = 0.95; p.castShadow = false; }
  // ---- tags ----
  const onSale = offers && offers.length, tags = [];
  for (let i = 0; i < 3; i++) {
    const text = onSale ? ['SALE', window.AIR.money(offers[i % offers.length].value), 'SALE'][i] : ['Last', 'gifts', 'of the year'][i], sub = onSale && i === 1 ? `for ${window.AIR.money(offers[i % offers.length].price)}` : '';
    const g = new THREE.Group(); g.position.set(-1.15 + i * 1.15, 3.05, 1.95); G.add(g); cyl(0.008, 0.008, 0.3, gold, 0, -0.1, 0, g, 5);
    const tex = paint(220, 200, (c) => { c.fillStyle = i === 1 ? '#fff1cf' : '#c81f38'; c.beginPath(); c.moveTo(110, 4); c.lineTo(212, 62); c.lineTo(212, 194); c.lineTo(8, 194); c.lineTo(8, 62); c.fill(); c.strokeStyle = '#e3b657'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#3b2317'; c.beginPath(); c.arc(110, 34, 9, 0, 7); c.fill(); c.fillStyle = i === 1 ? '#8a1526' : '#fff1cf'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, text, 110, sub ? 98 : 122, 176, 74); if (sub) fitText(c, sub, 110, 158, 176, 46); });
    const m = mesh(new THREE.PlaneGeometry(0.62, 0.56), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }), 0, -0.5, 0, g); m.renderOrder = 2;
    const o = { g, kick: 0, i }; tags.push(o); hit(g, 0.65, 0.6, 0.1, 0, -0.5, 0, () => { o.kick = 1; fx.bell([784 + i * 110]); });
  }
  // ---- shelves ----
  const stock = [], wood = std(0x8a5a36), cols = [0xd9495c, 0xe3b657, 0x2f6ea5, 0xf1e3c4, 0x1f7a55, 0xb98ad0];
  for (let s = 0; s < 3; s++) {
    const y = 1.1 + s * 0.72; bx(3.5, 0.07, 0.4, wood, 0, y, -0.75, G);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group(); g.position.set(-1.5 + i * 0.43, y + 0.035, -0.72); G.add(g); const c = std(cols[(i * 5 + s * 2) % 6], { roughness: 0.35 }), k = (i + s) % 4;
      if (k === 0) { cyl(0.1, 0.12, 0.26, c, 0, 0.13, 0, g, 18); cyl(0.04, 0.05, 0.13, gold, 0, 0.32, 0, g, 12); } // bottle
      else if (k === 1) { cyl(0.13, 0.09, 0.15, gold, 0, 0.075, 0, g, 18); ball(0.14, c, 0, 0.19, 0, g).scale.y = 0.75; ball(0.04, std(0xd9344a), 0, 0.31, 0, g); } // cupcake
      else if (k === 2) { rbx(0.27, 0.27, 0.27, c, 0, 0.14, 0, g); bx(0.28, 0.28, 0.05, trim, 0, 0.14, 0, g); } // box
      else { cyl(0.12, 0.12, 0.2, c, 0, 0.1, 0, g, 18); cyl(0.125, 0.125, 0.06, trim, 0, 0.22, 0, g, 18); } // jar
      stock.push({ g, rank: ((s * 8 + i) * 0.618) % 1, k: 0 });
    }
  }
  // ---- turning display ----
  const D = new THREE.Group(); D.position.set(0, 0.2, 0.1); G.add(D); cyl(0.12, 0.16, 2.3, gold, 0, 1.15, 0, D, 16); let turn = 0;
  const gifts = [];
  [[0.62, 0.8, 5, 0.27], [1.32, 0.62, 4, 0.25], [1.94, 0.42, 3, 0.22]].forEach(([y, r, n, w], t) => {
    cyl(r, r - 0.04, 0.06, trim, 0, y, 0, D, 40); mesh(new THREE.TorusGeometry(r, 0.025, 8, 50), gold, 0, y, 0, D).rotation.x = Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + t, g = new THREE.Group(), q = gifts.length; g.position.set(Math.cos(a) * (r - 0.22), y + 0.03, Math.sin(a) * (r - 0.22)); g.rotation.y = -a; D.add(g); const c = std(cols[q % 6], { roughness: 0.35 }), rb = std([0xfff1cf, 0xb81f35, 0xe3b657][q % 3]);
      rbx(w, w, w, c, 0, w / 2, 0, g); bx(w + 0.02, w, 0.06, rb, 0, w / 2, 0, g); const lid = new THREE.Group(); lid.position.y = w; g.add(lid); rbx(w + 0.04, 0.07, w + 0.04, c, 0, 0, 0, lid, 0.02);
      const bow = new THREE.Group(); lid.add(bow); for (const s of [1, -1]) { const l = mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 18), rb, s * 0.07, 0.09, 0, bow); l.rotation.z = s * 0.5; } ball(0.045, gold, 0, 0.06, 0, bow);
      const o = { g, lid, w, t: 9, bow, b: 0 }; gifts.push(o); hit(g, w + 0.1, w + 0.2, w + 0.1, 0, w / 2, 0, () => open(o));
    }
  });
  const toy = ball(0.17, metal(0xe3b657), 0, 2.4, 0, D);
  function open(o) { if (o.t > 2.4) o.t = 0; burst(o.lid, 34, 2.6); spin = 3; fx.bell([659, 784, 1047]); S.say('A gift opened.'); }
  // ---- shutter: slats that gather under the sign ----
  const slats = []; for (let i = 0; i < 15; i++) slats.push(rbx(3.5, 0.185, 0.04, std(i % 2 ? 0xc3c9d0 : 0xaab2bb, { metalness: 0.5, roughness: 0.4 }), 0, 3.2, 0.96, G, 0.01));
  let shut = false, sk = 1, spin = 0; // sk 1 = closed at first, then it rolls up as a welcome
  const btn = S.button('Close the shutter', () => setShut(!shut));
  function setShut(v) { shut = v; btn.textContent = v ? 'Open the shutter' : 'Close the shutter'; fx.bell(v ? [523, 392] : [392, 523, 659]); S.say(v ? 'The shutter is closed.' : 'The shutter is open.'); if (!S.lively()) sk = v ? 1 : 0; }
  const shutHit = hit(G, 3.5, 2.7, 0.06, 0, 1.95, 1.0, () => setShut(false));
  // ---- door bell ----
  const bell = new THREE.Group(); bell.position.set(2.28, 2.75, 1.05); G.add(bell); bx(0.36, 0.05, 0.05, gold, -0.14, 0.2, 0, bell); const bm = metal(0xe3b657); bm.side = THREE.DoubleSide; const bg = new THREE.Group(); bg.position.y = 0.18; bell.add(bg);
  mesh(new THREE.LatheGeometry([[0.01, 0], [0.09, -0.02], [0.13, -0.15], [0.16, -0.3], [0.24, -0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 24), bm, 0, 0, 0, bg); ball(0.06, gold, 0, -0.42, 0, bg); let ringK = 0;
  function ring() { ringK = 1; fx.bell([1319, 1047, 1319, 1047]); burst(bell, 22, 2); S.say('Ding dong!'); } hit(bell, 0.6, 0.75, 0.5, 0, -0.05, 0, ring);
  S.button('Ring the bell', ring); S.button('Open a gift', () => { if (shut) setShut(false); open(gifts[Math.floor(R(0, gifts.length))]); });
  // ---- pavement ----
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 2.0, 0.03, 1.5); world.add(g); cyl(0.2, 0.15, 0.3, gold, 0, 0.15, 0, g, 20); cyl(0.025, 0.03, 0.4, std(0x5b3420), 0, 0.45, 0, g, 8); ball(0.28, std(0x2f7a4f, { roughness: 0.9 }), 0, 0.78, 0, g); }
  const neon = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35, toneMapped: false, map: paint(256, 110, (c) => { c.strokeStyle = '#ffb3c0'; c.lineWidth = 7; c.beginPath(); c.roundRect(10, 10, 236, 90, 30); c.stroke(); c.fillStyle = '#fff1cf'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '66px Gloock, serif'; c.fillText('OPEN', 128, 60); }) }); mesh(new THREE.PlaneGeometry(0.8, 0.34), neon, -1.28, 2.85, 0.9, G);
  let show = 0, amount = 0.5, ribbons = false, signOn = false, shake = 0; S.corner('Sign', ['Chase', 'Sparkle', 'Glow'], (i) => { show = i; });
  const warm = new THREE.Color(0xffe09a), dim = new THREE.Color(0x6b5532);
  S.run((dt, t) => {
    sk += dt ? Math.max(-dt * 0.6, Math.min(dt * 0.6, (shut ? 1 : 0) - sk)) : 0; if (!S.lively()) sk = shut ? 1 : 0;
    slats.forEach((s, i) => { s.position.y = 3.24 - i * 0.185 * sk; s.position.z = 0.96 - (1 - sk) * (i % 3) * 0.03; s.visible = sk > 0.02 || i < 2; }); shutHit.userData.off = sk < 0.5; shutHit.position.y = sk < 0.5 ? -50 : 1.95;
    spin *= Math.exp(-dt * 0.8); turn += dt * (0.35 + spin); D.rotation.y = turn; toy.position.y = 2.42 + Math.sin(t * 2) * 0.03;
    shake *= Math.exp(-dt * 2.4); G.rotation.z = Math.sin(t * 16) * shake * 0.012; G.position.y = Math.abs(Math.sin(t * 9)) * shake * 0.1;
    for (const s of stock) { s.k += ((s.rank < amount ? 1 : 0) - s.k) * (dt ? 1 - Math.exp(-dt * 7) : 1); s.g.visible = s.k > 0.02; s.g.scale.setScalar(Math.max(0.001, s.k)); }
    for (const o of gifts) { o.t += dt; const u = o.t < 2.4 ? Math.sin(Math.min(1, o.t / 0.3) * Math.PI / 2) * (o.t > 1.9 ? Math.max(0, 1 - (o.t - 1.9) / 0.5) : 1) : 0; o.lid.position.y = o.w + u * 0.26; o.lid.rotation.z = u * 0.6; o.b += ((ribbons ? 1 : 0) - o.b) * (dt ? 1 - Math.exp(-dt * 6) : 1); o.bow.visible = o.b > 0.02; o.bow.scale.setScalar(Math.max(0.001, o.b * 1.3)); }
    for (const g of tags) { g.kick *= Math.exp(-dt * 1.4); g.g.rotation.z = Math.sin(t * 1.8 + g.i) * (0.1 + g.kick * 0.5 + shake * 0.4); g.g.rotation.x = Math.sin(t * 1.3 + g.i * 2) * 0.1; }
    ringK *= Math.exp(-dt * 1.3); bg.rotation.z = Math.sin(t * 14) * ringK * 0.6 + Math.sin(t * 1.3) * 0.04;
    bulbs.forEach((b, i) => { const k = show === 0 ? (((i / 5 - t * 1.5) % 1) + 1) % 1 < 0.45 ? 1 : 0.12 : show === 1 ? 0.2 + 0.8 * Math.pow(Math.abs(Math.sin(t * 1.9 + i * 2.4)), 3) : 0.7 + 0.3 * Math.sin(t * 2); const p = (signOn ? 1 : 0.4) * k; b.m.color.lerpColors(dim, warm, p); b.g.material.opacity = p * (signOn ? 0.8 : 0.5); });
    signM.color.setScalar(signOn ? 1.5 : 0.9); neon.opacity = signOn ? 0.85 + Math.sin(t * 9) * 0.12 : 0.3; lampL.intensity = signOn ? 16 : 10;
  });
  return {
    light(p) { amount = p; S.wake(); },
    step(k, done) { if (k === 2) ribbons = done; else { if (done && !signOn) { burst(toy, 80, 3.4); spin = 4; } signOn = done; } S.wake(); },
    shimmy() { shake = 1; spin = Math.max(spin, 2); S.wake(); },
  };
}
