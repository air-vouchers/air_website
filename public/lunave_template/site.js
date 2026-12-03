// The gift collection show, the menu bar and the crackers.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), { esc, money, countTo } = window.AIR, FX = window.FX;
  const bar = $('topbar');
  new IntersectionObserver((e) => { const on = !e[0].isIntersecting; bar.classList.toggle('on', on); bar.inert = !on; }).observe($('top'));
  const FILTERS = [['Everyone', () => true], ['Under £100', (t) => t.any || t.price < 100], ['Facials', (t) => /facial/.test(t.tags)], ['Laser', (t) => /laser/.test(t.tags)], ['Brows and lips', (t) => /brows/.test(t.tags)], ['Two people', (t) => /two/.test(t.tags)]];
  const NOTES = { led: 'You light up every room.', 'glass-express': 'For your dewiest day yet.', 'hydra-express': 'Lunch break? Glow break.', 'hydra-deluxe': 'You deserve the long version.', smooth: 'One less thing to do.', carbon: 'Out with the old. In with the glow.', 'glass-signature': 'One hour. No phone. Just you.', 'for-two': 'You, me and two comfy beds?', 'lip-blush': 'Wake up ready.', brows: 'Ten minutes back, every morning.', any: 'You choose. I insist.' };
  const PACE = 4200;

  // app.js calls this once the prices have loaded
  window.AIR.ready = (brand, choose) => {
    $('v-address').textContent = brand.address; $('v-phone').textContent = brand.phone; $('v-phone').href = `tel:${brand.phone.replace(/\s/g, '')}`; $('v-email').textContent = brand.email; $('v-email').href = `mailto:${brand.email}`; $('v-book').href = brand.booking;
    const all = [...brand.treatments, { id: 'any', any: true, name: 'Your Choice', what: `Any amount, ${money(brand.customMin)} to ${money(brand.customMax)}`, why: 'Can’t decide? Let them choose.', price: brand.customMin, img: '/lunave_template/img/shop.jpg', tags: '', time: '' }];
    const stage = $('cv'), ring = $('gcs');
    ring.innerHTML = all.map((t) => `<li class="gc" data-id="${esc(t.id)}" aria-label="${esc(t.name)}"><button type="button" class="gc-flip" aria-label="Turn over ${esc(t.name)}"><span class="gc-face"><img src="${esc(t.img)}" alt="" draggable="false"><span class="gc-panel"><img class="gc-logo" src="/lunave_template/img/logo-light.png" alt="" draggable="false"><span class="gc-name">${esc(t.name)}</span><span class="gc-price">${t.any ? 'From ' : ''}${money(t.price)}</span></span><span class="gc-shine"></span></span><span class="gc-rear"><span class="gc-note">${esc(NOTES[t.id] || t.why)}</span><span class="gc-seal">L</span><span class="gc-fine">Write your own note in the next step</span></span></button></li>`).join('');
    const els = [...ring.children], byId = (id) => els.find((x) => x.dataset.id === id);
    let list = all, at = 0, pos = 0, aim = 0, own = !FX.still, seen = false, hover = false, drag = null, spin = 0, raf = 0, last = 0, wait = 0;
    const n = () => list.length, mod = (x) => ((x % n()) + n()) % n();
    const gift = (t) => { if (t.any) { $('any').click(); $('buy').scrollIntoView({ behavior: FX.still ? 'auto' : 'smooth' }); } else choose(t.id); };

    // ---- where each card sits: a curve that bends away from the middle ----
    function place() {
      const w = Math.min(stage.clientWidth, 1500), card = els[0].offsetWidth, phone = w < 700;
      list.forEach((t, i) => {
        const el = byId(t.id); let d = i - pos; if (n() > 2) d -= Math.round(d / n()) * n();
        const a = Math.abs(d), s = Math.sign(d), k = Math.min(1, a);
        const x = s * (k * card * (phone ? 0.74 : 0.68) + Math.max(0, a - 1) * card * 0.4), z = -k * 190 - Math.max(0, a - 1) * 130;
        el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${(k * 8).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(-s * k * 46).toFixed(2)}deg)`;
        el.style.zIndex = 100 - Math.round(a * 10); el.style.opacity = a > 3.4 ? 0 : 1 - Math.max(0, a - 2.2) * 0.8; el.style.visibility = a > 3.6 ? 'hidden' : 'visible';
        el.style.setProperty('--dim', (Math.min(0.62, a * 0.3)).toFixed(3));
      });
    }
    // ---- the words, backdrop and price for the card in the middle ----
    let shownId = '';
    function arrive(quiet) {
      const t = list[at]; if (!t) return;
      els.forEach((x) => { const me = x.dataset.id === t.id; x.classList.toggle('now', me); if (!me) x.classList.remove('turned'); x.setAttribute('aria-hidden', String(!me)); x.querySelector('.gc-flip').tabIndex = me ? 0 : -1; });
      if (shownId === t.id) return; shownId = t.id;
      const b = document.createElement('i'); b.style.backgroundImage = `url(${t.img})`; $('cv-back').appendChild(b); requestAnimationFrame(() => b.classList.add('on'));
      [...$('cv-back').children].slice(0, -2).forEach((x) => x.remove());
      $('cv-info').innerHTML = `<div class="cv-words"><h3>${esc(t.what)}</h3><p>${esc(t.why)}${t.time ? ` <span>${esc(t.time)}</span>` : ''}</p></div><button type="button" class="pay-btn gold cv-go">Gift this for <b></b></button>`;
      const p = $('cv-info').querySelector('b'); p.dataset.v = 0;
      if (t.any) { $('cv-info').querySelector('.cv-go').textContent = 'Choose an amount'; } else countTo(p, t.price, (v) => money(Math.round(v)), 700);
      $('cv-info').querySelector('.cv-go').addEventListener('click', () => gift(t));
      if (!quiet && !playing()) $('found').textContent = `${t.name}, ${money(t.price)}`; // read out only when the visitor moved it
      if (!FX.still) sparkle(26);
    }
    const playing = () => own && seen && !hover && !drag && !spin && !FX.isPaused() && !document.hidden && !els.some((x) => x.classList.contains('turned'));
    function to(i, quick) { aim = Math.round(i); wait = 0; if (FX.still || quick) { pos = aim; place(); } at = mod(aim); arrive(); wake(); }
    const step = (d) => to(Math.round(aim) + d);

    // ---- gold dust behind the cards ----
    const cv = $('cv-dust'), g = cv.getContext('2d'); let bits = [], W = 0, H = 0;
    function size() { const dpr = Math.min(1.5, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); place(); }
    const R = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 70; i++) bits.push({ home: true, x: R(0, 1), y: R(0, 1), r: R(0.7, 2.2), p: R(0, 7), v: R(0.01, 0.035) });
    function sparkle(k) { for (let i = 0; i < k; i++) { const a = R(0, 6.28), v = R(60, 330); bits.push({ x: W / 2 + Math.cos(a) * 150, y: stage.offsetTop + stage.clientHeight / 2 + Math.sin(a) * 90, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, r: R(1, 2.8), life: 1 }); } }
    function dust(dt) {
      g.clearRect(0, 0, W, H); g.fillStyle = '#f3dcae';
      bits = bits.filter((b) => b.home || (b.life -= dt * 0.8) > 0);
      for (const b of bits) {
        let x, y;
        if (b.home) { b.p += dt; b.y -= b.v * dt; if (b.y < -0.02) b.y = 1.02; x = (b.x + Math.sin(b.p * 0.6) * 0.012) * W; y = b.y * H; g.globalAlpha = 0.25 + 0.35 * Math.sin(b.p * 1.6) ** 2; } else { b.vx *= 1 - dt * 1.6; b.vy *= 1 - dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; x = b.x; y = b.y; g.globalAlpha = b.life; }
        g.beginPath(); g.arc(x, y, b.r, 0, 7); g.fill();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (spin) { // Surprise me: fast, then slower, then it lands
        const k = Math.min(1, (now - spin.t0) / 3200), e = 1 - (1 - k) ** 4, before = Math.round(pos);
        pos = spin.from + (aim - spin.from) * e;
        if (Math.round(pos) !== before) FX.bell([880]);
        if (k === 1) { spin = 0; $('cv-spin').disabled = false; $('cards').classList.remove('spinning'); at = mod(aim); arrive(); const el = byId(list[at].id); FX.confetti(el, document.body, 140); FX.bell([523, 659, 784, 1047]); $('found').textContent = `We picked ${list[at].name}`; hold(); }
      } else if (!drag) pos += (aim - pos) * (1 - Math.exp(-dt * 6.5));
      if (playing()) { wait += dt * 1000; if (wait > PACE) step(1); }
      stage.style.setProperty('--t', playing() ? Math.min(1, wait / PACE) : 0);
      place(); dust(dt);
      raf = seen && !FX.isPaused() && !FX.still && !document.hidden ? requestAnimationFrame(frame) : 0;
    }
    // when motion is paused, moving a card still works: it just jumps
    function wake() { if (!raf && seen && !FX.still && !FX.isPaused() && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (!raf) { pos = aim; place(); } }
    function hold() { own = false; label(); }
    function label() { $('cv-play').textContent = own && !FX.isPaused() ? 'Pause' : 'Play'; }
    function spinNow() {
      if (spin || n() < 2) return;
      els.forEach((x) => x.classList.remove('turned'));
      const base = Math.round(pos), land = base + n() * Math.max(2, Math.round(24 / n())) + 1 + Math.floor(Math.random() * (n() - 1));
      if (FX.still || FX.isPaused()) { to(land, true); return; }
      aim = land; spin = { t0: performance.now(), from: pos }; $('cv-spin').disabled = true; $('cards').classList.add('spinning'); els.forEach((x) => x.classList.remove('now')); wake();
    }

    // ---- hands on ----
    stage.addEventListener('pointerdown', (e) => { if (e.button || spin) return; drag = { x: e.clientX, from: pos, moved: 0, id: e.pointerId }; wait = 0; });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 8 && !drag.moved) { drag.moved = 1; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); els.forEach((x) => x.classList.remove('turned')); }
      if (drag.moved) { pos = drag.from - dx / (els[0].offsetWidth * 0.68); drag.v = e.movementX; if (!raf) place(); const k = mod(Math.round(pos)); if (k !== at) { at = k; arrive(true); } }
    });
    const drop = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; stage.classList.remove('dragging'); if (d.moved) { hold(); to(Math.round(pos - (Math.abs(d.v || 0) > 6 ? Math.sign(d.v) * 0.45 : 0))); stage.dataset.just = '1'; setTimeout(() => { delete stage.dataset.just; }, 60); } };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    stage.addEventListener('click', (e) => {
      const el = e.target.closest('.gc'); if (!el || stage.dataset.just || spin) return;
      const i = list.findIndex((t) => t.id === el.dataset.id);
      if (i === at) { el.classList.toggle('turned'); wait = 0; FX.bell([784, 988]); return; }
      let d = i - mod(aim); if (n() > 2) d -= Math.round(d / n()) * n(); hold(); to(aim + d);
    });
    stage.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !spin) { e.preventDefault(); hold(); step(d); byId(list[at].id).querySelector('.gc-flip').focus({ preventScroll: true }); } });
    stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; }); stage.addEventListener('pointerleave', () => { hover = false; });
    stage.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) hold(); });
    stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = stage.getBoundingClientRect(); stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
    $('cv-prev').addEventListener('click', () => { if (!spin) { hold(); step(-1); } }); $('cv-next').addEventListener('click', () => { if (!spin) { hold(); step(1); } });
    $('cv-play').addEventListener('click', () => { own = !own; wait = 0; label(); wake(); });
    $('cv-spin').addEventListener('click', spinNow);
    if (FX.still) $('cv-play').hidden = true;

    function show(k) {
      if (spin) return;
      chips.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
      list = all.filter(FILTERS[k][1]); els.forEach((x) => { x.hidden = !list.some((t) => t.id === x.dataset.id); x.classList.remove('turned'); });
      aim = pos = Math.max(0, list.findIndex((t) => t.id === 'hydra-express')); at = aim; shownId = ''; wait = 0;
      const one = n() < 2; $('cv-prev').disabled = $('cv-next').disabled = $('cv-spin').disabled = one;
      place(); arrive(true); $('found').textContent = `${n()} gift card${one ? '' : 's'} shown`; wake();
    }
    const usable = FILTERS.filter((f) => all.some(f[1])); FILTERS.splice(0, FILTERS.length, ...usable); // a group the owner has switched off disappears
    const chips = FILTERS.map(([name], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = name; b.addEventListener('click', () => show(i)); $('filters').appendChild(b); return b; });
    show(0); $('found').textContent = '';
    new ResizeObserver(size).observe(cv); size();
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; wake(); }, { threshold: 0.15 }).observe(stage);
    document.addEventListener('visibilitychange', wake); document.addEventListener('airmotion', () => { label(); wake(); }); label();
  };
  $('any').addEventListener('click', () => $('tab-amount').click());
  document.querySelectorAll('.pull').forEach((p) => p.querySelector('summary').addEventListener('click', () => { if (!p.open) { FX.confetti(p.querySelector('summary'), document.body, 60); FX.bell([1047, 784]); } }));
})();
