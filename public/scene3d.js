// Shared 3D stage for the seasonal centrepieces: clock3d.js, globe3d.js and shop3d.js. (tree3d.js has its own.)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };

export const TAU = Math.PI * 2;
export const R = (a, b) => a + Math.random() * (b - a);
// adds light without adding opacity, so glows never darken the page behind
export const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// biggest font that fits the width
export function fitText(g, text, x, y, max, size, font = 'Gloock') {
  let s = size; do g.font = `${s}px ${font}, serif`; while (g.measureText(text).width > max && --s > 10); g.fillText(text, x, y);
}

// o: { canvas, box, room, fx, onLost, label, hint, home, sparks, look, dist }
export function stage(o) {
  const { canvas: cv, box, room, fx, onLost } = o;
  const css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim();
  const lights = ['--l0', '--l1', '--l2', '--l3'].map((n) => new THREE.Color(v(n))), berry = v('--berry');
  const dotC = document.createElement('canvas'); dotC.width = dotC.height = 64;
  { const g = dotC.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.2, '#ffffffc0'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const DOT = new THREE.CanvasTexture(dotC);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 60), world = new THREE.Group(); scene.add(world);
  const env = new THREE.Scene(); env.background = new THREE.Color(0x1c2030);
  for (const [x, y, z, w, h, c] of [[0, 6, 2, 8, 3, 0xfff0d0], [-6, 2, 3, 2, 5, 0xffc890], [6, 1, 3, 2, 6, 0x9fc4ff], [0, 1, -7, 6, 3, 0xa0b0ff]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.55; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x4a3a30, 1.1));
  for (const [c, k, x, y, z] of [[0xfff0d8, 2.4, 4, 8, 7], [0xffa05a, 0.8, -6, 3, 3], [0x8fb4ff, 1.3, -2, 5, -8]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }

  const std = (color, p = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...p });
  const metal = (color) => std(color, { roughness: 0.22, metalness: 0.75 }), gold = metal(0xe3b657);
  const mesh = (g, m, x = 0, y = 0, z = 0, p = world) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); p.add(a); return a; };
  const bx = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const rbx = (w, h, d, m, x, y, z, p, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z, p);
  const cyl = (a, b, h, m, x, y, z, p, n = 24) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 24, 16), m, x, y, z, p);
  const glow = (color, size, opacity, x, y, z, p = world) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color, opacity, transparent: true, depthWrite: false, ...ADD })); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s; };
  function base(color, top = 0xf6fbff) {
    cyl(2.75, 2.75, 0.3, std(color), 0, -0.2, 0, world, 72); cyl(2.72, 2.8, 0.1, std(top, { roughness: 0.85 }), 0, -0.02, 0, world, 72);
    for (const y of [-0.08, -0.34]) mesh(new THREE.TorusGeometry(2.78, 0.035, 8, 90), gold, 0, y, 0).rotation.x = Math.PI / 2;
  }

  // ---- things to tap ----
  const targets = [], none = new THREE.MeshBasicMaterial();
  function hit(parent, w, h, d, x, y, z, act, extra) { const m = mesh(new THREE.BoxGeometry(w, h, d), none, x, y, z, parent); m.visible = false; Object.assign(m.userData, { act }, extra); targets.push(m); return m; }
  const live = document.createElement('p'); live.className = 'sr'; live.setAttribute('role', 'status'); const say = (t) => { live.textContent = t; };
  const bar = document.createElement('div'); bar.className = 'deco'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Play with the scene');
  function button(text, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'txt'; b.textContent = text; b.addEventListener('click', () => { fn(b); wake(); }); bar.append(b); return b; }
  const hint = document.createElement('p'); hint.className = 'deco-hint'; hint.textContent = o.hint; box.after(bar, hint, live);
  // the pill in the corner; replaced so a fallback scene never inherits its listeners
  const pill = document.getElementById('tree-btn'); let onPill = () => {};
  const pillFn = () => { onPill(); wake(); }; pill.addEventListener('click', pillFn);
  const corner = (label, names, fn) => { let i = 0; const put = () => { pill.innerHTML = `${label}${names ? ': <span></span>' : ''}`; if (names) pill.firstElementChild.textContent = names[i]; }; put(); onPill = () => { if (names) i = (i + 1) % names.length; put(); fn(i); }; };

  // ---- sparks ----
  const NS = o.sparks || 420, sp = new Float32Array(NS * 3).fill(-99), sc = new Float32Array(NS * 3), pool = Array.from({ length: NS }, () => ({ life: 0 }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const pts = new THREE.Points(sg, new THREE.PointsMaterial({ map: DOT, size: 0.3, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, ...ADD })); pts.frustumCulled = false; scene.add(pts);
  let slot = 0; const at = new THREE.Vector3();
  function emit(p, vx, vy, vz, life, c, grav = 4) { if (!lively()) return; Object.assign(pool[slot], { x: p.x, y: p.y, z: p.z, vx, vy, vz, life, max: life, c, grav }); slot = (slot + 1) % NS; }
  function burst(obj, n, power) { obj.getWorldPosition(at); for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.2, 1) * power; emit(at, Math.cos(a) * q * 0.6, R(0.2, 1) * power, Math.sin(a) * q * 0.6, R(0.6, 1.5), lights[i % 4]); } }

  // ---- turning and tapping ----
  let yaw = o.yaw || 0, vel = 0, drag = null, time = 2, idle = 9, fn = () => {}, raf = 0, last = 0, seen = true, dead = false, dpr = Math.min(devicePixelRatio || 1, 2), slow = 16, n = 0, once = 0;
  const lively = () => !fx.still && !fx.isPaused();
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function aim(e) { const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, cam); return ray; }
  // 'low' targets are big catch-alls, such as the globe's glass: anything inside them wins
  const find = (e) => { const h = aim(e).intersectObjects(targets, false); return h.find((x) => !x.object.userData.low) || h[0]; };
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; const h = find(e), grab = h && h.object.userData.grab;
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false, grab, obj: h && h.object }; cv.setPointerCapture(e.pointerId); vel = 0;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType === 'mouse') cv.style.cursor = find(e) ? 'pointer' : 'grab'; return; }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true;
    if (drag.moved) { cv.classList.add('dragging'); if (drag.grab) drag.grab(aim(e), drag.obj); else { const d = (e.clientX - drag.last) * 0.011; yaw += d; vel = vel * 0.6 + d * 24; idle = 0; } wake(); }
    drag.last = e.clientX;
  });
  const end = (e) => {
    if (!drag) return; const tap = !drag.moved && e.type === 'pointerup', was = drag; drag = null; cv.classList.remove('dragging'); if (!lively()) vel = 0;
    if (was.moved && was.grab && o.onDrop) o.onDrop();
    if (tap) { const h = find(e); if (h) h.object.userData.act(h); else if (o.onMiss) o.onMiss(aim(e)); wake(); }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', `${o.label}. Press the left and right arrow keys to turn it.`);
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (!d) return; e.preventDefault(); yaw += d; idle = 0; wake(); });

  function frame(dt) {
    time += dt; idle += dt;
    if (!drag) {
      vel *= Math.exp(-dt * 1.6); yaw += vel * dt;
      if (lively()) { if (!o.home) yaw += 0.15 * dt; else if (idle > 3) { const q = Math.round(yaw / TAU) * TAU + Math.sin(time * 0.4) * 0.28; yaw += (q - yaw) * (1 - Math.exp(-dt * 1.2)); } }
    }
    world.rotation.y = yaw; fn(dt, time, yaw);
    for (let i = 0; i < NS; i++) { const s = pool[i]; if (s.life > 0) { s.life -= dt; s.vy -= s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.drag) { const k = Math.exp(-dt * s.drag); s.vx *= k; s.vy *= k; s.vz *= k; } const k = Math.max(0, s.life / s.max); sp[i * 3] = s.x; sp[i * 3 + 1] = s.y; sp[i * 3 + 2] = s.z; sc[i * 3] = s.c.r * k; sc[i * 3 + 1] = s.c.g * k; sc[i * 3 + 2] = s.c.b * k; } else sp[i * 3 + 1] = -99; }
    sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
    renderer.render(scene, cam);
  }
  function size() {
    const w = box.clientWidth, h = box.clientHeight, H = cv.clientHeight; if (!w || dead) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, H, false); cam.aspect = w / h;
    const d = o.dist || 16.2, dist = Math.max(d, d * 0.74 / cam.aspect); cam.position.set(0, (o.look || 3.12) + 1.78, dist); cam.lookAt(0, o.look || 3.12, 0); cam.setViewOffset(w, h, 0, h - H, w, H); frame(0);
  }
  function loop(t) { const ms = t - last; last = t; frame(Math.min(0.05, ms / 1000)); raf = requestAnimationFrame(loop); if (ms < 200) { slow = slow * 0.95 + ms * 0.05; if (++n > 60 && slow > 28 && dpr > 0.8) { dpr = Math.max(0.75, dpr - 0.5); n = 0; slow = 16; size(); } } }
  function sync() { cancelAnimationFrame(raf); raf = 0; room.classList.toggle('asleep', !seen); if (!dead && lively() && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  const wake = () => { if (!raf && !once && !dead) once = requestAnimationFrame(() => { once = 0; frame(0); }); };
  function run(f) {
    fn = f;
    new ResizeObserver(size).observe(box);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; sync(); }).observe(room);
    document.addEventListener('visibilitychange', sync); document.addEventListener('airmotion', sync);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; sync(); pill.removeEventListener('click', pillFn); bar.remove(); hint.remove(); live.remove(); onLost(); });
    size(); sync();
  }
  return { scene, world, cam, renderer, lights, berry, DOT, std, metal, gold, mesh, bx, rbx, cyl, ball, glow, base, hit, say, button, corner, emit, burst, pool, lively, wake, run, time: () => time, setYaw: (y) => { yaw = y; } };
}
