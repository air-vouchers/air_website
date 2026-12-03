// Festive effects: snow, string lights, street scene, confetti, scroll reveals.
(function () {
  'use strict';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false;
  try { paused = localStorage.getItem('lunavePaused') === '1'; } catch { /* ignore */ }
  const rnd = (a, b) => a + Math.random() * (b - a);

  function fit(cv) {
    const d = Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * d; cv.height = h * d;
    const ctx = cv.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w, h };
  }

  function snow(cv) {
    let g, flakes = [], raf = 0, seen = true, wind = 0, last = 0;
    const size = () => {
      g = fit(cv);
      flakes = Array.from({ length: Math.min(150, Math.round(g.w * g.h / 7000)) }, () => ({ x: rnd(0, g.w), y: rnd(0, g.h), r: rnd(0.8, 3.2), p: rnd(0, 7) }));
      draw(0);
    };
    function draw(dt) {
      const { ctx, w, h } = g;
      ctx.clearRect(0, 0, w, h);
      const island = document.documentElement.dataset.region === 'mu'; // flamboyant petals instead of snow
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.p += dt; f.y += f.r * 17 * dt; f.x += (Math.sin(f.p) * 9 + wind * f.r) * dt;
        if (f.y > h + 5) { f.y = -5; f.x = rnd(0, w); }
        if (f.x > w + 5) f.x = -5; else if (f.x < -5) f.x = w + 5;
        ctx.globalAlpha = 0.25 + f.r / 5;
        if (island) { ctx.fillStyle = f.r > 2 ? '#ff5a34' : '#ffb04a'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * 1.7, f.r * 0.8, f.p, 0, 7); ctx.fill(); continue; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
      }
    }
    function loop(t) { draw(Math.min(0.05, (t - last) / 1000)); last = t; raf = requestAnimationFrame(loop); }
    function sync() {
      cancelAnimationFrame(raf);
      if (!still && !paused && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }
    size(); sync();
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; sync(); }).observe(cv);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('airmotion', sync);
    window.addEventListener('pointermove', (e) => { wind = (e.clientX / innerWidth - 0.5) * 30; }, { passive: true });
  }

  function lights(svg) {
    const colors = ['var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)']; // per season, in styles.css
    let width = 0;
    const draw = () => {
      const w = svg.clientWidth;
      if (!w || w === width) return;
      width = w;
      const n = Math.max(2, Math.round(w / 260)), span = w / n;
      let d = 'M0 6', bulbs = '';
      for (let i = 0; i < n; i++) {
        const x = i * span;
        d += ` Q${x + span / 2} 64 ${x + span} 6`;
        for (let k = 1; k <= 5; k++) {
          const t = k / 6, y = 6 + 58 * 2 * t * (1 - t);
          bulbs += `<g class="bulb" style="--c:${colors[(i * 5 + k) % 4]};animation-delay:-${rnd(0, 3).toFixed(2)}s"><rect x="${x + span * t - 3}" y="${y - 2}" width="6" height="7" rx="1" fill="#0c1416"/><ellipse cx="${x + span * t}" cy="${y + 12}" rx="5.5" ry="8" style="animation-delay:-${rnd(0, 3).toFixed(2)}s"/></g>`;
        }
      }
      svg.innerHTML = `<path d="${d}"/>${bulbs}`;
    };
    draw(); new ResizeObserver(draw).observe(svg);
  }

  // originEl: burst starts from its centre. host: dialog or body (must be inside an open dialog to show above it).
  function confetti(originEl, host = document.body, count = 130) {
    if (still) return;
    const cv = document.createElement('canvas');
    cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    const { ctx, w, h } = fit(cv), r = originEl.getBoundingClientRect();
    const cols = { newyear: ['#ffd76a', '#fff3c4', '#ffffff', '#9fb4ff', '#d9a441'], winter: ['#d3b68c', '#f3e3c6', '#d9b3a2', '#ffffff', '#8a6a55'] }[document.documentElement.dataset.season] || ['#d3b68c', '#f3e3c6', '#d9b3a2', '#ffffff', '#8a6a55'];
    const bits = Array.from({ length: count }, () => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: rnd(-1, 1) * 480, vy: rnd(-900, -160), s: rnd(4, 10), a: rnd(0, 7), va: rnd(-9, 9), c: cols[Math.floor(rnd(0, 5))] }));
    let last = performance.now(); const start = last;
    (function step(t) {
      const dt = Math.min(0.04, Math.max(0, t - last) / 1000); last = t;
      const life = 1 - (t - start) / 3200;
      if (life <= 0 || !cv.isConnected) { cv.remove(); return; }
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = Math.max(0, Math.min(1, life * 2));
      for (const b of bits) {
        b.vy += 850 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.scale(1, Math.cos(b.a * 2));
        ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.65); ctx.restore();
      }
      requestAnimationFrame(step);
    })(last);
  }

  // Christmas tree: swaying tiers, light shows, ornaments to poke, and a ribbon of sparks.
  // Bulbs follow the amount, bows and the star follow the steps.
  function tree(svg) {
    const cols = ['var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)'];
    const season = document.documentElement.dataset.season;
    const tiers = [[70, 105, 190], [150, 160, 310], [255, 205, 440], [365, 250, 575]];
    const shades = [['#3a9a6c', '#1b5a3f'], ['#2f8760', '#174d37'], ['#267352', '#13432f'], ['#1f6146', '#0f3826']];
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same tree every visit
    const flakePath = (r) => [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M0 0V${-r}M0 ${-r * 0.6}l${r * 0.26} ${-r * 0.24}M0 ${-r * 0.6}l${-r * 0.26} ${-r * 0.24}"/>`).join('');
    const starPts = (R, r) => Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r : R, a = i * Math.PI / 5 - Math.PI / 2; return `${(q * Math.cos(a)).toFixed(1)},${(q * Math.sin(a)).toFixed(1)}`; }).join(' ');
    // every ornament hangs from 0,0
    const ORN = {
      bauble: (c) => `<rect x="-4" y="4" width="8" height="6" rx="2" fill="#e6c277"/><circle cy="23" r="15" fill="${c}"/><path d="M-14 20Q0 30 14 20M-13 27Q0 37 13 27" fill="none" stroke="#fff9" stroke-width="2"/><ellipse cx="-5" cy="17" rx="3" ry="5" fill="#fffb" transform="rotate(25 -5 17)"/>`,
      cane: () => '<path d="M-5 40V13a8 8 0 0 1 16 0v4" fill="none" stroke="#fff6ee" stroke-width="8" stroke-linecap="round"/><path d="M-5 40V13a8 8 0 0 1 16 0v4" fill="none" stroke="#d8293f" stroke-width="8" stroke-dasharray="6 7"/>',
      ginger: () => '<path d="M0 6a9 9 0 0 1 7 15l11-2a5 5 0 0 1 1 10l-10 2 6 13a5 5 0 0 1-9 5L0 38l-6 11a5 5 0 0 1-9-5l6-13-10-2a5 5 0 0 1 1-10l11 2A9 9 0 0 1 0 6Z" fill="#b5702f" stroke="#fff1d8" stroke-width="1.6"/><g fill="#fff6e6"><circle cx="-3" cy="13" r="1.5"/><circle cx="3" cy="13" r="1.5"/><circle cy="27" r="1.8"/><circle cy="34" r="1.8"/></g><path d="M-3 17q3 3 6 0" fill="none" stroke="#fff6e6" stroke-width="1.4"/>',
      bell: () => '<circle cy="33" r="5" fill="#8d6420"/><path d="M0 5c10 0 11 10 12 17 1 5 5 7 5 10h-34c0-3 4-5 5-10 1-7 2-17 12-17Z" fill="#e9bd5b"/><path d="M-7 12q-3 8-4 15" stroke="#fff3cf" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-9 4l9 4 9-4-3 9-6-3-6 3z" fill="var(--berry)"/>',
      star: (c) => `<g transform="translate(0 22)"><polygon points="${starPts(19, 8)}" fill="${c}" stroke="#fff8" stroke-width="1.5" stroke-linejoin="round"/></g>`,
      flake: () => `<g transform="translate(0 22)" stroke="#f4fbff" stroke-width="3.2" stroke-linecap="round" fill="none">${flakePath(18)}</g>`,
    };
    const kinds = { winter: ['flake', 'bauble', 'bell', 'flake', 'star'], newyear: ['star', 'bauble', 'bell', 'bauble', 'star'] }[season] || ['bauble', 'cane', 'ginger', 'bauble', 'bell'];
    const BOW = '<path d="M0 0C-8-16-30-16-27 1S-8 12 0 0C8-16 30-16 27 1S8 12 0 0ZM0 0L-13 27l9-3 4-11 4 11 9 3Z" fill="var(--berry)" stroke="#fff3" stroke-width="1.5"/><circle r="6" fill="#e9bd5b"/>';
    let defs = '', html = '', n = 0, o = 0, bow = 0;
    tiers.slice().reverse().forEach(([top, half, bot], r) => {
      const k = 3 - r, tip = top - 25, sc = half / 3;
      let d = `M260 ${tip}Q${260 - half * 0.35} ${bot - 45} ${260 - half} ${bot}`, snowy = '';
      for (let i = 0; i < 6; i++) {
        d += `q${sc / 2} 22 ${sc} 0`;
        snowy += `<path d="M${260 - half + i * sc + sc * 0.16} ${bot + 5}q${sc * 0.34} 11 ${sc * 0.68} 0"/>`;
      }
      d += `Q${260 + half * 0.35} ${bot - 45} 260 ${tip}Z`;
      defs += `<linearGradient id="tg${k}" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="${shades[k][0]}"/><stop offset="1" stop-color="${shades[k][1]}"/></linearGradient>`;
      // needles give the branches texture
      let needles = '';
      for (let i = 0; i < 26 + k * 10; i++) {
        const v = 0.24 + rand() * 0.7, u = rand() * 2 - 1, w = half * v * v * 0.8, x = 260 + u * w, y = tip + (bot - tip) * v;
        needles += `M${x.toFixed(0)} ${y.toFixed(0)}q${(u * 11).toFixed(0)} 3 ${(u * 17).toFixed(0)} 14`;
      }
      let g = `<path d="${d}" fill="url(#tg${k})"/><path d="${needles}" fill="none" stroke="#8fe0b52e" stroke-width="3" stroke-linecap="round"/><g fill="none" stroke="#ffffffd0" stroke-width="5" stroke-linecap="round">${snowy}</g><path d="M260 ${tip}Q${260 - half * 0.35} ${bot - 45} ${260 - half} ${bot}" fill="none" stroke="#ffffff40" stroke-width="5"/>`;
      const gy = top + (bot - top) * 0.66, gw = half * 0.5;
      g += `<path class="garland" d="M${260 - gw} ${gy - 16}Q260 ${gy + 40} ${260 + gw} ${gy - 12}"/><path class="garland glint" d="M${260 - gw} ${gy - 16}Q260 ${gy + 40} ${260 + gw} ${gy - 12}" style="animation-delay:-${k * 0.7}s"/>`;
      for (const row of [0.46, 0.9]) {
        const w = half * row * 0.76, y0 = top + (bot - top) * row - 18, c = 4 + k + (row > 0.6 ? 2 : 0);
        for (let i = 0; i < c; i++) {
          const t = i / (c - 1) * 2 - 1, x = 260 + t * w, y = y0 + (1 - t * t) * 13;
          g += `<g class="tl" data-n="${n}" style="--i:${n};--r:-${(rand() * 2.4).toFixed(2)}s;--run:${((n % 8) / 8 * 1.6 - 1.6).toFixed(2)}s;--fall:${((y - 60) / 520 * 2.2 - 2.2).toFixed(2)}s"><circle class="hal" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/><circle class="bul" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5"/></g>`;
          n++;
        }
      }
      for (const sx of [-0.78, 0.04, 0.78]) {
        const kind = kinds[(o * 3 + k) % kinds.length];
        g += `<g transform="translate(${(260 + sx * half * 0.92).toFixed(0)} ${bot - 2}) scale(${(0.82 + k * 0.1).toFixed(2)})"><g class="orn" style="--d:-${(rand() * 3).toFixed(2)}s"><circle cy="24" r="27" fill="#0000"/><path d="M0-6V6" stroke="#e6c277" stroke-width="1.5"/><g class="turn">${ORN[kind](['var(--orn1)', 'var(--orn2)', 'var(--orn3)'][o % 3])}</g></g></g>`;
        o++;
      }
      for (const sx of k ? [-0.42, 0.42] : [0.3]) g += `<g transform="translate(${260 + sx * half} ${bot - 16}) scale(${0.62 + k * 0.1})"><g class="bow" style="--i:${bow++}">${BOW}</g></g>`;
      html += `<g class="tier" style="--k:${k};transform-origin:260px ${bot}px">${g}</g>`;
    });
    let rays = '';
    for (let i = 0; i < 12; i++) rays += `<path transform="rotate(${i * 30})" d="M0-36L-4-${i % 2 ? 66 : 84}h8Z"/>`;
    defs += '<radialGradient id="tglow"><stop stop-color="#fff0bd" stop-opacity=".85"/><stop offset=".4" stop-color="#ffd76a" stop-opacity=".3"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient><linearGradient id="tpot" x2="1"><stop stop-color="#7d1020"/><stop offset=".4" stop-color="#d63a50"/><stop offset="1" stop-color="#5c0a17"/></linearGradient>';
    const top = season === 'winter' ? `<g class="star flake-top">${flakePath(36)}</g>` : `<polygon class="star" points="${starPts(33, 14)}"/>`;
    svg.innerHTML = `<defs>${defs}</defs><rect x="238" y="556" width="44" height="50" fill="#54311f"/><path d="M196 588h128l-12 46H208Z" fill="url(#tpot)"/><g class="sway">${html}<g transform="translate(260 38)"><circle class="top-glow" r="92" fill="url(#tglow)"/><g class="rays" fill="#ffe08a">${rays}</g><g class="topper">${top}</g></g></g>`;

    const stage = svg.parentElement, room = stage.closest('.room') || stage;
    const bulbs = [...svg.querySelectorAll('.tl')], orns = [...svg.querySelectorAll('.orn')];
    // fixed scattered order, so lights come on all over the tree
    const order = bulbs.map((b, i) => [b, (i * 0.618) % 1]).sort((x, y) => x[1] - y[1]).map((x) => x[0]);

    // ---- sparks: a ribbon winding up the tree, a fountain from the star, bursts from ornaments ----
    const back = document.createElement('canvas'), front = document.createElement('canvas');
    for (const cv of [back, front]) { cv.className = 'tree-fx'; cv.setAttribute('aria-hidden', 'true'); }
    stage.insertBefore(back, svg); svg.after(front);
    const dot = (color) => {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, color); gr.addColorStop(1, color + '00');
      x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c;
    };
    const glow = ({ newyear: ['#ffd76a', '#c9d5ff', '#fff3c4'], winter: ['#bfe6ff', '#ffffff', '#8ec9ff'] }[season] || ['#ffd27a', '#ff9d7a', '#fff0c8']).map(dot);
    const N = 110;
    let gb, gf, sc = 1, ox = 0, oy = 0, bits = [], raf = 0, last = 0, clock = 3, seen = true, stepped = false, spurt = 0;
    const px = (x) => x * sc + ox, py = (y) => y * sc + oy;
    const halfAt = (y) => 24 + (y - 60) * 0.46; // tree half-width at height y
    function spark(x, y, count, power) {
      if (still || paused) return;
      for (let i = 0; i < count && bits.length < 260; i++) { const a = rnd(0, 6.3), v = rnd(0.2, 1) * power; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.5, life: rnd(0.7, 1.5), s: rnd(5, 12), c: i % 3 }); }
    }
    function paint(dt) {
      clock += dt;
      for (const g of [gb, gf]) { g.ctx.clearRect(0, 0, g.w, g.h); g.ctx.globalCompositeOperation = 'lighter'; }
      for (let i = 0; i < N; i++) {
        const u = (i / N + clock * 0.035) % 1, y = 590 - u * 530, a = u * 21 + clock * 0.9;
        const z = Math.sin(a), x = 260 + Math.cos(a) * (halfAt(y) + 10), g = z > 0 ? gf : gb;
        const s = (5 + 5 * Math.abs(z) + 3 * Math.sin(i * 7 + clock * 5)) * Math.max(0.7, sc);
        g.ctx.globalAlpha = (0.4 + 0.5 * Math.abs(z)) * Math.min(1, u * 8, (1 - u) * 8);
        g.ctx.drawImage(glow[i % 3], px(x) - s, py(y + z * 9) - s, s * 2, s * 2);
      }
      spurt += dt * (stepped ? 34 : 9);
      for (; spurt > 1; spurt--) spark(260, 38, 1, stepped ? 110 : 55);
      bits = bits.filter((b) => (b.life -= dt) > 0);
      for (const b of bits) {
        b.vy += 130 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const s = b.s * sc; gf.ctx.globalAlpha = Math.min(1, b.life);
        gf.ctx.drawImage(glow[b.c], px(b.x) - s, py(b.y) - s, s * 2, s * 2);
      }
    }
    function size() {
      gb = fit(back); gf = fit(front);
      const s = stage.getBoundingClientRect(), m = svg.getScreenCTM(), c = back.getBoundingClientRect();
      if (!m || !s.width) return;
      sc = m.a; ox = m.e - c.left; oy = m.f - c.top;
      paint(0);
    }
    function loop(t) { paint(Math.min(0.05, (t - last) / 1000)); last = t; raf = requestAnimationFrame(loop); }
    const awake = () => !still && !paused && seen && !document.hidden;
    function sync() { cancelAnimationFrame(raf); room.classList.toggle('asleep', !seen); if (awake()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    new ResizeObserver(size).observe(stage);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; sync(); }).observe(room);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('airmotion', sync);

    // ---- light shows ----
    const SHOWS = ['Twinkle', 'Chase', 'Waterfall', 'Heartbeat'];
    let show = 0, held = 0;
    const btn = document.getElementById('tree-btn');
    function setShow(i) {
      show = i % SHOWS.length;
      svg.dataset.show = show;
      bulbs.forEach((b) => b.style.setProperty('--c', show === 3 ? cols[1] : cols[(Number(b.dataset.n) + show) % 4]));
      if (btn) btn.querySelector('span').textContent = SHOWS[show];
    }
    setShow(0);
    function poke(el) {
      const r = el.getBoundingClientRect(), c = back.getBoundingClientRect();
      const x = (r.left + r.width / 2 - c.left - ox) / sc, y = (r.top + r.height / 2 - c.top - oy) / sc;
      spark(x, y, 22, 120);
      if (!still && !paused) {
        el.querySelector('.turn').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }], { duration: 1100, easing: 'ease-out' });
      }
    }
    const shimmy = () => { svg.classList.remove('shimmy'); void svg.getBoundingClientRect(); svg.classList.add('shimmy'); setTimeout(() => svg.classList.remove('shimmy'), 900); };
    svg.addEventListener('click', (e) => {
      const el = e.target.closest('.orn');
      if (el) { const i = orns.indexOf(el); poke(el); bell([523 + i * 45, 784 + i * 45]); } else { shimmy(); bell([659, 988]); }
    });
    if (btn) btn.addEventListener('click', () => { held = Date.now(); setShow(show + 1); bell([659, 784, 1047]); shimmy(); orns.forEach((el, i) => { if (i % 3 === 0) poke(el); }); });
    let beat = 0;
    setInterval(() => {
      if (!awake()) return;
      beat++;
      poke(orns[Math.floor(Math.random() * orns.length)]);
      if (beat % 4 === 0 && Date.now() - held > 20000) setShow(show + 1);
    }, 2200);
    size(); sync();
    return {
      // p runs from 0 to 1
      light(p) { const on = Math.round(order.length * p); order.forEach((b, i) => b.classList.toggle('on', i < on)); },
      step(k, done) {
        if (k === 3) { if (done && !stepped) spark(260, 38, 90, 240); stepped = done; }
        svg.classList.toggle('s' + k, done);
      },
      shimmy,
    };
  }

  // Flat stand-ins for the 3D clock, globe and shop, for devices without 3D
  function flatScene(svg, season) {
    const btn = document.getElementById('tree-btn'); if (btn) btn.hidden = true;
    let lit = '';
    const win = (x, y, w, h) => { lit += `<rect class="tl" style="--c:#ffd27a;--r:-${rnd(0, 2).toFixed(1)}s" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"></rect>`; };
    let art = '';
    if (season === 'newyear') {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) win(212 + c * 26, 320 + r * 42, 16, 28);
      let ticks = ''; for (let i = 0; i < 12; i++) ticks += `<path transform="rotate(${i * 30} 260 210)" d="M260 150v14"/>`;
      art = `<path d="M196 290h128v300H196Z" fill="#f3dfae"/><path d="M180 120h160v176H180Z" fill="#e8cf95"/><path d="M180 120L260 10l80 110Z" fill="#24347f"/><circle cx="260" cy="210" r="70" fill="#fff5d6" stroke="#b98a34" stroke-width="8"/><g stroke="#1b2768" stroke-width="5">${ticks}<path d="M260 210V158M260 210l-3-38" stroke-width="7"/></g><path d="M150 590h220v30H150Z" fill="#24347f"/>`;
    } else if (season === 'winter') {
      for (let h = 0; h < 4; h++) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) win(128 + h * 70 + c * 24, 318 + r * 34, 15, 20);
      art = '<circle cx="260" cy="280" r="215" fill="#0b2c47aa"/><path d="M60 360q200-50 400 0a215 215 0 0 1-400 0Z" fill="#f4faff"/>' + [0, 1, 2, 3].map((i) => `<path d="M${118 + i * 70} 300h62v92h-62Z" fill="${['#b8664a', '#d9c7a5', '#5d7f9e', '#a84a44'][i]}"/><path d="M${110 + i * 70} 302l39-40 39 40Z" fill="#fff"/>`).join('') + '<circle cx="260" cy="280" r="215" fill="none" stroke="#d9efff" stroke-width="6"/><path d="M110 490h300l30 120H80Z" fill="#1c628f"/><path d="M110 484h300v14H110Z" fill="#e3b657"/>';
    } else {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) win(96 + c * 58, 330 + r * 74, 36, 46);
      art = '<path d="M60 120h400v480H60Z" fill="#8d4a38"/><path d="M50 90h420v40H50Z" fill="#f3e3bd"/><path d="M70 146h380v76H70Z" fill="var(--v-bg)" stroke="#e3b657" stroke-width="5"/><path d="M80 290h360v260H80Z" fill="#f2dcae"/>' + Array.from({ length: 10 }, (_, i) => `<path d="M${56 + i * 41} 230h41v56a20 20 0 0 1-41 0Z" fill="${i % 2 ? '#fff4e0' : '#b81f35'}"/>`).join('') + '<path d="M60 560h400v40H60Z" fill="var(--v-bg)"/>';
    }
    svg.innerHTML = `<g class="flat">${art}${lit}</g>`;
    const all = [...svg.querySelectorAll('.tl')];
    return {
      light(p) { all.forEach((b, i) => { const on = (i * 0.618) % 1 < p; b.classList.toggle('on', on); b.style.fill = on ? 'var(--c)' : '#4a3a2c'; }); },
      step(k, done) { svg.classList.toggle('s' + k, done); },
      shimmy() { svg.classList.remove('shimmy'); void svg.getBoundingClientRect(); svg.classList.add('shimmy'); },
    };
  }

  // Quiet bell notes, off until the visitor turns them on
  let ac = null, soundOn = false;
  function bell(notes) {
    if (!soundOn) return;
    notes.forEach((f, i) => [1, 2.76].forEach((m, k) => {
      const t = ac.currentTime + i * 0.11, osc = ac.createOscillator(), g = ac.createGain();
      osc.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.025 : 0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + 1.2);
    }));
  }
  function soundButton(btn) {
    btn.addEventListener('click', () => {
      soundOn = !soundOn;
      if (soundOn) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); }
      btn.textContent = soundOn ? 'Sound on' : 'Sound off';
      btn.setAttribute('aria-pressed', String(soundOn));
      bell([784, 988, 1175]);
    });
  }

  // Throw a copy of `el` in an arc to `target`
  function fly(el, target) {
    if (still || !el.animate) return Promise.resolve();
    const a = el.getBoundingClientRect(), b = target.getBoundingClientRect(), c = el.cloneNode(true);
    c.classList.add('flyer');
    Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    c.style.setProperty('--p', getComputedStyle(el).getPropertyValue('--p')); c.style.setProperty('--r', getComputedStyle(el).getPropertyValue('--r')); c.style.setProperty('--pat', getComputedStyle(el).getPropertyValue('--pat'));
    document.body.appendChild(c);
    const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    return c.animate([
      { transform: 'none' },
      { transform: `translate(${x * 0.45}px,${Math.min(0, y) - 130}px) rotate(-160deg) scale(1.1)`, offset: 0.5 },
      { transform: `translate(${x}px,${y}px) rotate(-360deg) scale(.15)`, opacity: 0.4 },
    ], { duration: 750, easing: 'cubic-bezier(.4,.1,.5,1)' }).finished.catch(() => {}).then(() => c.remove());
  }

  // Snow globes: each takes its turn to glow; a click shakes it
  function globes() {
    const items = [...document.querySelectorAll('.globe-item')];
    items.forEach((li, n) => {
      let dots = '';
      for (let i = 0; i < 34; i++) dots += `<circle cx="${rnd(22, 218).toFixed(0)}" cy="${rnd(-5, 10).toFixed(0)}" r="${rnd(1.2, 3.2).toFixed(1)}" style="animation-duration:${rnd(4, 8).toFixed(1)}s;animation-delay:-${rnd(0, 8).toFixed(1)}s;--dx:${rnd(-26, 26).toFixed(0)}px"/>`;
      li.querySelector('.g-snow').innerHTML = dots;
      const b = li.querySelector('.globe');
      b.addEventListener('click', () => {
        go(n);
        b.classList.remove('shook'); void b.offsetWidth; b.classList.add('shook');
        setTimeout(() => b.classList.remove('shook'), 2600);
        bell([1047, 1319, 1568, 2093]);
      });
      li.addEventListener('pointerenter', () => { held = true; go(n); });
      li.addEventListener('pointerleave', () => { held = false; next(); });
    });
    let at = -1, timer = 0, seen = false, held = false;
    function go(n) { at = n; items.forEach((li, i) => li.classList.toggle('now', i === n)); next(); }
    function next() { clearTimeout(timer); if (seen && !held && !still && !paused && !document.hidden) timer = setTimeout(() => go((at + 1) % items.length), 3600); }
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; document.getElementById('how').classList.toggle('asleep', !seen); if (seen && at < 0) go(0); else next(); }, { threshold: 0.1 }).observe(document.getElementById('globes'));
    document.addEventListener('airmotion', next); document.addEventListener('visibilitychange', next);
    const pines = document.querySelector('.pines');
    if (document.documentElement.dataset.region === 'mu') {
      document.querySelectorAll('.globe').forEach((b) => b.setAttribute('aria-label', b.getAttribute('aria-label').replace('snow globe', 'globe')));
      for (let i = 0; i < 13; i++) { const x = i * 7.8 + rnd(0, 4), h = rnd(70, 150); pines.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 80 120" style="left:${x.toFixed(1)}%;height:${h.toFixed(0)}px;bottom:${rnd(0, 26).toFixed(0)}px${i % 2 ? ';transform:scaleX(-1)' : ''}" aria-hidden="true"><path d="M38 120Q34 70 44 36L49 37Q42 74 46 120Z" fill="#4a2f3a"/><path d="M46 36Q24 18 4 34Q22 28 44 40Q18 40 12 62Q28 44 46 42Q40 58 48 76Q52 56 50 42Q66 46 76 62Q72 40 50 38Q70 26 78 34Q64 14 48 34Q48 14 32 6Q42 18 46 36Z" fill="#1d5a4c"/></svg>`); }
      return;
    }
    for (let i = 0; i < 16; i++) { const x = i * 6.2 + rnd(0, 4), h = rnd(44, 110); pines.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 60 100" style="left:${x.toFixed(1)}%;height:${h.toFixed(0)}px;bottom:${rnd(0, 34).toFixed(0)}px" aria-hidden="true"><path d="M30 2L46 34H38L52 62H42L58 92H2L18 62H8L22 34H14Z" fill="#17405a"/><path d="M30 2L46 34Q38 28 30 33T14 34ZM22 46L30 34L52 62Q42 55 34 61Z" fill="#eef6fd"/></svg>`); }
  }

  function reveal() {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  }

  function motionButtons() {
    const btns = document.querySelectorAll('.motion:not(.sound)');
    const sync = () => {
      document.documentElement.classList.toggle('paused', paused);
      btns.forEach((b) => { b.textContent = paused ? 'Play motion' : 'Pause motion'; });
      document.dispatchEvent(new Event('airmotion'));
    };
    btns.forEach((b) => b.addEventListener('click', () => {
      paused = !paused;
      try { localStorage.setItem('lunavePaused', paused ? '1' : '0'); } catch { /* ignore */ }
      sync();
    }));
    sync();
  }

  const giftHTML = (card, label) => `<div class="gift-card">${card}</div><${label ? `button type="button" aria-label="${label}"` : 'div'} class="box"><span class="inside"></span><span class="rise-stars"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="box-tag">for you</span><span class="lid"><svg viewBox="0 0 100 50" fill="none" stroke="var(--v-gold)" stroke-width="8" stroke-linejoin="round" aria-hidden="true"><path d="M50 46C20 50 2 34 8 16S44 8 50 46C56 8 86-2 92 16S80 50 50 46Z"/></svg></span></${label ? 'button' : 'div'}>`;
  const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
  async function unwrap(el, host) {
    el.classList.remove('open'); void el.offsetWidth;
    el.classList.add('shaking'); await wait(1150); el.classList.remove('shaking');
    el.classList.add('open'); confetti(el.querySelector('.box'), host);
    await wait(1000);
  }

  document.querySelectorAll('canvas.snow').forEach(snow);
  document.querySelectorAll('svg.lights').forEach(lights);
  motionButtons(); reveal();
  window.FX = { tree, flatScene, bell, soundButton, fly, confetti, giftHTML, unwrap, globes, still, isPaused: () => paused };
})();
