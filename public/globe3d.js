// Winter centrepiece: a giant snow globe with a little London, skaters and a snowman to dress.
import { THREE, stage, paint, ADD, TAU, R } from './scene3d.js';

export function start({ canvas, box, room, fx, onLost }) {
  const RAD = 2.62, CY = 3.2, GY = 2.05;
  const S = stage({ canvas, box, room, fx, onLost, look: 2.95, dist: 15.4, label: '3D snow globe', hint: 'Drag to spin. Tap the glass to make it snow. Tap the skaters, or dress the snowman.' });
  const { world, std, gold, mesh, bx, rbx, cyl, ball, glow, hit, burst } = S;
  const white = std(0xf4faff, { roughness: 0.9 }), coal = std(0x1c2430), wood = std(0x6b4428);
  // ---- stand ----
  mesh(new THREE.LatheGeometry([[0, -0.3], [2.5, -0.3], [2.55, -0.1], [2.3, 0.1], [2.2, 0.5], [2.02, 0.85], [2.08, 1.02], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 72), std(0x1c628f, { roughness: 0.35 }), 0, 0, 0);
  for (const [r, y] of [[2.54, -0.15], [2.3, 0.1], [2.07, 0.96]]) mesh(new THREE.TorusGeometry(r, 0.045, 8, 80), gold, 0, y, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const b = ball(0.085, gold, Math.cos(a) * 2.24, 0.42, Math.sin(a) * 2.24); b.scale.z = 0.5; }
  // ---- snowy ground, a cap of the sphere ----
  const gr = Math.sqrt(RAD * RAD - (CY - GY) ** 2) - 0.03;
  mesh(new THREE.SphereGeometry(RAD - 0.04, 60, 24, 0, TAU, Math.PI - Math.acos((CY - GY) / RAD), Math.acos((CY - GY) / RAD)), white, 0, CY, 0);
  mesh(new THREE.CylinderGeometry(gr, gr, 0.03, 60), white, 0, GY, 0);
  const ice = mesh(new THREE.RingGeometry(0.98, 1.62, 80), new THREE.MeshStandardMaterial({ color: 0x9fd4f2, roughness: 0.06, metalness: 0.45, side: THREE.DoubleSide }), 0, GY + 0.03, 0); ice.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; for (const r of [0.96, 1.64]) { const b = ball(0.09 + (i * 7 % 5) * 0.008, white, Math.cos(a) * r, GY + 0.02, Math.sin(a) * r); b.scale.y = 0.55; } }
  // ---- village ----
  const panes = [];
  const pane = (g, x, y, z, w = 0.09, h = 0.12) => { const m = bx(w, h, 0.02, new THREE.MeshBasicMaterial({ color: 0x2a3a4a }), x, y, z, g); panes.push(m); };
  [[0.62, 0.3, 0xb8664a], [1.75, 0.42, 0xd9c7a5], [2.85, 0.34, 0x5d7f9e], [3.95, 0.46, 0xa84a44], [5.15, 0.36, 0xcdb48c]].forEach(([a, h, c], i) => {
    const g = new THREE.Group(); g.position.set(Math.cos(a) * 0.62, GY, Math.sin(a) * 0.62); g.rotation.y = Math.PI / 2 - a; world.add(g);
    const H = 0.45 + h; bx(0.44, H, 0.36, std(c), 0, H / 2, 0, g);
    const roof = new THREE.Shape(); roof.moveTo(-0.28, 0); roof.lineTo(0, 0.28); roof.lineTo(0.28, 0); roof.closePath();
    const rg = new THREE.ExtrudeGeometry(roof, { depth: 0.42, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); mesh(rg, white, 0, H, -0.21, g);
    bx(0.08, 0.24, 0.08, std(0x7a3f30), 0.13, H + 0.2, 0, g); bx(0.11, 0.2, 0.03, std([0x8a1f2d, 0x1c5a43, 0x24347f][i % 3]), 0, 0.1, 0.185, g);
    for (let y = 0.3; y < H - 0.06; y += 0.2) for (const x of [-0.13, 0.13]) pane(g, x, y, 0.185); for (const s of [1, -1]) for (const z of [-0.08, 0.08]) { const p = bx(0.02, 0.11, 0.08, new THREE.MeshBasicMaterial({ color: 0x2a3a4a }), s * 0.225, 0.36, z, g); panes.push(p); }
  });
  const T = new THREE.Group(); T.position.y = GY; world.add(T); const stone = std(0xe2c990);
  bx(0.36, 2, 0.36, stone, 0, 1, 0, T); bx(0.46, 0.46, 0.46, stone, 0, 2.15, 0, T); for (const y of [0.9, 1.4, 1.9, 2.4]) bx(0.44, 0.04, 0.44, gold, 0, y, 0, T); const r = mesh(new THREE.ConeGeometry(0.34, 0.55, 4), std(0x3a5a78), 0, 2.68, 0, T); r.rotation.y = Math.PI / 4; const tip = ball(0.04, gold, 0, 2.98, 0, T);
  const dial = new THREE.MeshBasicMaterial({ map: paint(128, 128, (g) => { g.fillStyle = '#fff5d0'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.fillStyle = '#2a2f45'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillRect(-3, -56, 6, 13); } g.rotate(0.6); g.fillRect(-3, -44, 6, 46); g.rotate(1.6); g.fillRect(-4, -30, 8, 32); }) });
  for (let f = 0; f < 4; f++) { const g = new THREE.Group(); g.rotation.y = f * Math.PI / 2; T.add(g); mesh(new THREE.CircleGeometry(0.18, 30), dial, 0, 2.15, 0.236, g); for (let y = 1.05; y < 1.9; y += 0.25) for (const x of [-0.09, 0.09]) pane(g, x, y, 0.185, 0.06, 0.14); }
  // lamps and bare, frosted trees
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), lampGlow = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, g = new THREE.Group(); g.position.set(Math.cos(a) * 1.82, GY, Math.sin(a) * 1.82); world.add(g); cyl(0.018, 0.028, 0.62, coal, 0, 0.31, 0, g, 8); ball(0.06, bulb, 0, 0.66, 0, g); lampGlow.push(glow(0xffc46b, 0.7, 0.55, 0, 0.66, 0, g)); }
  const bark = std(0xb9c6cf, { roughness: 1 });
  function twig(p, len, rad, depth) { const g = new THREE.Group(); p.add(g); cyl(rad * 0.6, rad, len, bark, 0, len / 2, 0, g, 6); if (depth) for (let i = 0; i < 3; i++) { const k = twig(g, len * 0.66, rad * 0.6, depth - 1); k.position.y = len * 0.92; k.rotation.set(0, i * 2.1 + depth, 0); k.rotateX(0.62); } return g; }
  for (const a of [0.95, 2.3, 3.6, 4.75]) { const k = twig(world, 0.36, 0.035, 2); k.position.set(Math.cos(a) * 1.92, GY, Math.sin(a) * 1.92); k.rotation.y = a; }
  // ---- skaters ----
  const skaters = [[0xd9344a, 0xf6e2b8], [0xe3b657, 0x24347f], [0x1f8a6a, 0xd9344a]].map(([coat, scarf], i) => {
    const g = new THREE.Group(), b = new THREE.Group(); world.add(g); g.add(b);
    for (const s of [-1, 1]) { bx(0.04, 0.16, 0.05, coal, s * 0.045, 0.1, 0, b); bx(0.03, 0.02, 0.16, gold, s * 0.045, 0.015, 0, b); const arm = cyl(0.025, 0.03, 0.2, std(coat), s * 0.13, 0.33, 0, b, 8); arm.rotation.z = s * 1.1; }
    mesh(new THREE.ConeGeometry(0.13, 0.32, 14), std(coat), 0, 0.32, 0, b); mesh(new THREE.TorusGeometry(0.06, 0.025, 8, 16), std(scarf), 0, 0.45, 0, b).rotation.x = Math.PI / 2; ball(0.075, std([0xf1c9a5, 0x8d5a3b, 0xc98e62][i]), 0, 0.54, 0, b); mesh(new THREE.ConeGeometry(0.075, 0.12, 14), std(scarf), 0, 0.63, 0, b); ball(0.03, white, 0, 0.7, 0, b);
    const o = { g, b, a: i * 2.1 + 0.5, spin: 0, n: i }; hit(g, 0.5, 0.85, 0.5, 0, 0.4, 0, () => twirl(o)); return o;
  });
  function twirl(o) { o.spin = 18; burst(o.g, 14, 1.6); fx.bell([880, 1109, 1319]); S.say('A skater twirled.'); }
  // ---- snowman ----
  const M = new THREE.Group(); M.position.set(Math.cos(1.35) * 1.95, GY, Math.sin(1.35) * 1.95); M.rotation.y = Math.PI / 2 - 1.35; M.scale.setScalar(1.12); world.add(M);
  ball(0.26, white, 0, 0.22, 0, M); ball(0.2, white, 0, 0.55, 0, M); const head = ball(0.145, white, 0, 0.83, 0, M);
  for (const s of [-1, 1]) { ball(0.02, coal, s * 0.05, 0.87, 0.13, M); const a = cyl(0.012, 0.016, 0.32, wood, s * 0.29, 0.62, 0, M, 6); a.rotation.z = -s * 1.1; } for (const y of [0.48, 0.58]) ball(0.02, coal, 0, y, 0.195, M);
  const parts = { hat: new THREE.Group(), scarf: new THREE.Group(), nose: new THREE.Group() }; M.add(...Object.values(parts));
  cyl(0.17, 0.17, 0.025, coal, 0, 0.95, 0, parts.hat); cyl(0.11, 0.115, 0.17, coal, 0, 1.04, 0, parts.hat); cyl(0.117, 0.117, 0.04, std(0xd9344a), 0, 0.985, 0, parts.hat);
  const sc = std(0xd9344a); mesh(new THREE.TorusGeometry(0.135, 0.042, 10, 26), sc, 0, 0.71, 0, parts.scarf).rotation.x = Math.PI / 2; rbx(0.09, 0.26, 0.03, sc, 0.08, 0.57, 0.18, parts.scarf).rotation.x = -0.1;
  const cone = mesh(new THREE.ConeGeometry(0.03, 0.17, 10), std(0xf08a2c), 0, 0.82, 0.2, parts.nose); cone.rotation.x = Math.PI / 2;
  const worn = { hat: false, scarf: false, nose: false }, pop = { hat: 0, scarf: 0, nose: 0 }, btns = {};
  const NAME = { hat: 'Hat', scarf: 'Scarf', nose: 'Carrot nose' };
  function wear(k, on, quiet) { worn[k] = on; btns[k].setAttribute('aria-pressed', String(on)); btns[k].classList.toggle('on', on); if (!quiet) { burst(M, 16, 1.8); fx.bell([659, 880]); S.say(`${NAME[k]} ${on ? 'added to' : 'taken off'} the snowman.`); } }
  for (const k of Object.keys(parts)) { btns[k] = S.button(NAME[k], () => wear(k, !worn[k])); wear(k, false, true); }
  S.button('Twirl the skaters', () => skaters.forEach(twirl));
  hit(M, 0.75, 1.2, 0.6, 0, 0.55, 0, () => { const k = Object.keys(worn).find((x) => !worn[x]); if (k) wear(k, true); else { hop = 1; fx.bell([523, 659, 784]); } });
  let hop = 0;
  // ---- northern lights ----
  const aur = { t: { value: 0 }, k: { value: 0 } }, curtains = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.CylinderGeometry(1.5 + i * 0.28, 1.5 + i * 0.28, 1.1, 60, 1, true, 0, TAU);
    const m = new THREE.ShaderMaterial({ uniforms: { ...aur, o: { value: i * 2 }, c: { value: new THREE.Color([0x35ffa8, 0x4fc8ff, 0xb07bff][i]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...ADD,
      vertexShader: 'uniform float t,o;varying vec2 u;void main(){u=uv;vec3 p=position;float w=sin(uv.x*25.+t*.7+o)*.1;p.xz*=1.+w;p.y+=sin(uv.x*18.8+t*.5+o)*.14;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float t,k,o;uniform vec3 c;varying vec2 u;void main(){float a=smoothstep(0.,.25,u.y)*pow(1.-u.y,1.5)*(.45+.55*sin(u.x*62.8+t+o)*sin(u.x*37.7-t*.6));a*=.5+.5*sin(u.x*6.283*2.+t*.3+o);gl_FragColor=vec4(c,max(0.,a)*k);}' });
    m.uniforms.t = aur.t; m.uniforms.k = aur.k; const c = mesh(g, m, 0, CY + 1.25 - i * 0.08, 0); c.renderOrder = 2; curtains.push(c);
  }
  // ---- snow and glass ----
  const NF = 420, fp = new Float32Array(NF * 3), fv = []; for (let i = 0; i < NF; i++) { const u = Math.cbrt(Math.random()) * (RAD - 0.12), a = R(0, TAU), z = R(-1, 1), q = Math.sqrt(1 - z * z); fp.set([Math.cos(a) * q * u, z * u, Math.sin(a) * q * u], i * 3); fv.push({ s: R(0.16, 0.4), p: R(0, 7), rest: i > 150 }); if (i > 150) fp[i * 3 + 1] = GY - CY; }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ map: S.DOT, size: 0.15, transparent: true, opacity: 0.95, depthWrite: false })); flakes.position.y = CY; flakes.renderOrder = 3; world.add(flakes);
  const back = mesh(new THREE.SphereGeometry(RAD, 64, 40), new THREE.MeshBasicMaterial({ color: 0x0b2c47, transparent: true, opacity: 0.4, side: THREE.BackSide, depthWrite: false }), 0, CY, 0); back.renderOrder = -1;
  const shell = mesh(new THREE.SphereGeometry(RAD, 64, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,e;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,e;void main(){vec3 N=normalize(n),E=normalize(e);float f=pow(1.-max(0.,dot(N,E)),2.6);float h=smoothstep(.965,.99,dot(N,normalize(vec3(-.45,.62,.64))))*.75+smoothstep(.985,.995,dot(N,normalize(vec3(.55,-.3,.75))))*.25;gl_FragColor=vec4(vec3(.82,.94,1.),min(.9,f*.75+h*.7));}' }), 0, CY, 0); shell.renderOrder = 4;
  hit(world, 3.3, 3.2, 3.3, 0, CY + 0.35, 0, () => shakeIt(), { low: true });
  let storm = 0, wob = 0, amount = 0.5, north = false, step2 = false;
  function shakeIt() { storm = 1; wob = 1; fx.bell([1319, 1568, 2093]); S.say('It is snowing.'); if (!S.lively()) { scatter(); } }
  function scatter() { for (let i = 151; i < NF; i++) fp[i * 3 + 1] = R(GY - CY, 1.6); fg.attributes.position.needsUpdate = true; }
  S.corner('Shake the globe', null, shakeIt);
  const lit = new THREE.Color(0xffc860), off = new THREE.Color(0x2a3a4a);
  S.run((dt, t) => {
    storm *= Math.exp(-dt * 0.35); wob *= Math.exp(-dt * 2.4); hop *= Math.exp(-dt * 2.2);
    world.rotation.z = Math.sin(t * 17) * wob * 0.06; world.position.x = Math.sin(t * 21) * wob * 0.12;
    panes.forEach((p, i) => { const on = (i * 0.618) % 1 < amount; p.material.color.lerp(on ? lit : off, dt ? 1 - Math.exp(-dt * 6) : 1); });
    lampGlow.forEach((g, i) => { g.material.opacity = 0.5 + Math.sin(t * 2 + i) * 0.08; });
    for (const o of skaters) { o.a += dt * (0.42 + o.n * 0.05); o.spin *= Math.exp(-dt * 1.1); const rr = 1.3 + Math.sin(t * 0.9 + o.n * 2) * 0.14; o.g.position.set(Math.cos(o.a) * rr, GY + 0.035, Math.sin(o.a) * rr); o.g.rotation.y = -o.a; o.b.rotation.y = o.spin > 0.5 ? o.b.rotation.y + o.spin * dt : Math.sin(t * 2 + o.n) * 0.25; o.b.rotation.z = Math.sin(t * 2.4 + o.n) * 0.1; }
    for (const k of Object.keys(parts)) { pop[k] += ((worn[k] ? 1 : 0) - pop[k]) * (dt ? 1 - Math.exp(-dt * 8) : 1); parts[k].visible = pop[k] > 0.02; parts[k].position.y = (1 - pop[k]) * 0.5; }
    M.rotation.z = Math.sin(t * 1.4) * 0.03; M.position.y = GY + Math.abs(Math.sin(t * 8)) * hop * 0.2;
    aur.t.value = t; aur.k.value += ((north ? 1 : 0) - aur.k.value) * (dt ? 1 - Math.exp(-dt * 1.2) : 1); for (const c of curtains) c.visible = aur.k.value > 0.01;
    const lim = (RAD - 0.1) ** 2;
    if (dt) for (let i = 0; i < NF; i++) {
      const f = fv[i], j = i * 3; if (f.rest && storm < 0.03 && fp[j + 1] <= GY - CY + 0.04) continue;
      fp[j] += Math.sin(t * 1.3 + f.p) * dt * 0.14 - fp[j + 2] * storm * dt * 2.2; fp[j + 2] += Math.cos(t * 1.1 + f.p) * dt * 0.14 + fp[j] * storm * dt * 2.2; fp[j + 1] += (storm > 0.25 ? Math.sin(f.p * 9 + t * 2) * 1.3 * storm + 0.75 * storm : 0) * dt - f.s * dt;
      const d = fp[j] ** 2 + fp[j + 1] ** 2 + fp[j + 2] ** 2; if (d > lim) { const q = Math.sqrt(lim / d); fp[j] *= q; fp[j + 1] *= q; fp[j + 2] *= q; }
      if (fp[j + 1] < GY - CY + 0.03) { if (f.rest) fp[j + 1] = GY - CY + 0.02; else { const a = R(0, TAU), q = R(0, 1.3); fp[j] = Math.cos(a) * q; fp[j + 2] = Math.sin(a) * q; fp[j + 1] = 2.1; } }
    }
    fg.attributes.position.needsUpdate = true;
  });
  return {
    light(p) { amount = p; S.wake(); },
    step(k, done) { if (k === 2) { if (done !== step2) { step2 = done; for (const x of Object.keys(worn)) wear(x, done, true); } } else { if (done && !north) burst(tip, 60, 2.2); north = done; } S.wake(); },
    shimmy() { storm = Math.max(storm, 0.6); wob = 0.6; S.wake(); },
  };
}
