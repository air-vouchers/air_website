// Shared helpers: brand colours, formatting and the voucher card markup.
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ---- which country the visitor chose on the welcome screen (kept until the tab is closed) ----
  const KNOWN = ['uk', 'mu'];
  const query = new URLSearchParams(location.search);
  let region = '';
  try { region = sessionStorage.getItem('airRegion') || ''; } catch { /* ignore */ }
  if (!KNOWN.includes(region)) region = '';
  function setRegion(r) { if (!KNOWN.includes(r)) return; region = r; try { sessionStorage.setItem('airRegion', r); } catch { /* ignore */ } }
  if (query.get('region')) setRegion(query.get('region')); // a link, or coming back from payment

  const rupees = (v, d) => `Rs ${Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: 2 })}`;
  const money = (v, r = region) => (r === 'mu' ? rupees(v, Number.isInteger(v) ? 0 : 2) : Number.isInteger(v) ? `£${v}` : `£${Number(v).toFixed(2)}`);
  const money2 = (v, r = region) => (r === 'mu' ? rupees(v, 2) : `£${Number(v).toFixed(2)}`);
  const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const preview = query.get('season') || '';
  const loadConfig = async (old) => { // old: an existing voucher keeps its own country, even a switched-off one
    const cfg = await api(`/lunave_template/api/config?region=${region || 'uk'}${old ? '&voucher=1' : ''}${preview ? `&season=${encodeURIComponent(preview)}` : ''}`);
    region = cfg.region; // a country that is switched off falls back to the UK
    document.documentElement.dataset.region = cfg.region;
    document.documentElement.dataset.season = cfg.season;
    return cfg;
  };

  function applyBrand(brand) {
    const s = document.documentElement.style;
    const c = brand.colors;
    s.setProperty('--v-bg', c.voucherBg);
    s.setProperty('--v-gold', c.gold);
    s.setProperty('--v-cream', c.cream);
    s.setProperty('--v-amount', c.amount);
    s.setProperty('--v-soft', c.soft);
    s.setProperty('--accent', c.accent);
  }

  function toHTML(o) {
    let h = '';
    if (o.to) h += `For <b>${esc(o.to)}</b><br>`;
    if (o.from) h += esc(o.from);
    if (o.msg) h += `<div class="v-msg">“${esc(o.msg)}”</div>`;
    return h;
  }

  // Card artwork: gold skyline, London Eye, baubles, snowflakes. lib/pdf.js uses the same skyline.
  const SKYLINE = 'M0 402V352H22V336H40V352H58V322H64V296H61V282L68 262L75 282V296H72V352H96V338H120V352H140V330H168V352H176V318Q190 290 204 318V352H214V340H246V352H262V316H258L266 298L274 316H270V326H306V316H302L310 298L318 316H314V352H338V334H356V352H372L386 268L400 352H416V332Q417 300 427 294Q437 300 438 332V352H460V338H478V352H595V402Z';
  function flake(x, y, r) {
    let d = '';
    for (let i = 0; i < 6; i++) d += `<path transform="rotate(${i * 60})" d="M0 0V${-r}M0 ${-r * 0.6}l${r * 0.25} ${-r * 0.22}M0 ${-r * 0.6}l${-r * 0.25} ${-r * 0.22}"/>`;
    return `<g transform="translate(${x} ${y})"><g class="v-flake">${d}</g></g>`;
  }
  const bauble = (x, len, r, color, delay) => `<g class="v-bauble" style="animation-delay:${delay}s;transform-origin:${x}px 0"><path d="M${x} 0V${len}" stroke="var(--v-gold)" stroke-width="1.5"/><rect x="${x - 4}" y="${len - 2}" width="8" height="7" rx="2" fill="var(--v-gold)"/><circle cx="${x}" cy="${len + r + 4}" r="${r}" fill="${color}"/><path d="M${x - r * 0.9} ${len + r + 1}Q${x} ${len + r + 9} ${x + r * 0.9} ${len + r + 1}" fill="none" stroke="#fff8" stroke-width="1.5"/><ellipse cx="${x - r * 0.35}" cy="${len + r * 0.65 + 4}" rx="${r * 0.2}" ry="${r * 0.3}" fill="#fff9"/></g>`;
  let spokes = '';
  for (let i = 0; i < 16; i++) spokes += `M520 322L${(520 + 44 * Math.cos(i * Math.PI / 8)).toFixed(1)} ${(322 + 44 * Math.sin(i * Math.PI / 8)).toFixed(1)}`;
  // Mauritius: Le Morne, the Cap Malheureux church, palms, the lighthouse and Pieter Both
  const SKYLINE_MU = 'M0 402V352H30L58 316L96 296L150 290L186 312L214 350H232V326H244L260 310L276 326H288V296L296 270L304 296V352H330Q338 330 336 306Q322 304 316 314Q320 298 336 300Q330 288 318 288Q334 282 342 298Q352 284 364 292Q352 292 346 302Q360 302 364 316Q354 306 342 308Q344 332 346 352H372L376 288H372V280H376L382 270L388 280H392V288H388L392 352H414L446 322L470 300L484 284Q478 274 488 268Q500 272 494 284L508 304L540 330L566 348H595V402Z';
  const flower = (x, y, r) => `<g transform="translate(${x} ${y})"><g class="v-flake">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0 0Q${-r * 0.55} ${-r * 0.6} 0 ${-r}Q${r * 0.55} ${-r * 0.6} 0 0"/>`).join('')}</g></g>`;
  const ART_MU = () => `<svg class="v-art" viewBox="0 0 595 402" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g class="v-sky"><path d="${SKYLINE_MU}"/></g><g class="v-flakes">${flower(330, 150, 24)}${flower(290, 218, 13)}${flower(388, 168, 12)}${flower(255, 120, 10)}</g>
    ${bauble(336, 44, 15, 'var(--orn1)', 0)}${bauble(374, 74, 11, 'var(--orn2)', -1.1)}${bauble(408, 30, 13, 'var(--orn3)', -2)}</svg>`;
  const ART = `<svg class="v-art" viewBox="0 0 595 402" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g class="v-sky"><path d="${SKYLINE}"/><circle cx="520" cy="322" r="44" fill="none" stroke="var(--v-gold)" stroke-width="3"/><path d="${spokes}M520 322L500 382M520 322L540 382" stroke="var(--v-gold)"/></g>
    <g class="v-flakes">${flake(330, 150, 24)}${flake(290, 218, 12)}${flake(388, 168, 11)}${flake(255, 120, 9)}</g>
    ${bauble(336, 44, 15, 'var(--orn1)', 0)}${bauble(374, 74, 11, 'var(--orn2)', -1.1)}${bauble(408, 30, 13, 'var(--orn3)', -2)}</svg>`;

  // Foil shine and 3D tilt follow the pointer on every card
  if (window.matchMedia('(hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let lit = null;
    document.addEventListener('pointermove', (e) => {
      const v = e.target.closest ? e.target.closest('.voucher') : null;
      if (lit && lit !== v) { lit.classList.remove('lit'); lit.style.setProperty('--rx', '0deg'); lit.style.setProperty('--ry', '0deg'); }
      lit = v;
      if (!v) return;
      const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      v.classList.add('lit');
      v.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`); v.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      v.style.setProperty('--ry', `${((x - 0.5) * 16).toFixed(2)}deg`); v.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(2)}deg`);
    }, { passive: true });
  }

  // o: { value, line, to, from, msg, code, expiresAt }
  const pic = (brand, line) => { const t = (brand.treatments || []).find((x) => x.what === line || x.name === line); return t ? ` style="background-image:url(${esc(t.img)})"` : ''; };
  function cardHTML(brand, o, opts = {}) {
    const toHtml = toHTML(o);
    const qr = o.code && !opts.hideQr
      ? `<img src="/lunave_template/v/${encodeURIComponent(o.ref || o.code)}/qr.png" alt="QR code for voucher ${esc(o.code)}">`
      : '<div class="qr-placeholder">QR CODE<br>AFTER<br>PAYMENT</div>';
    const code = opts.typeCode ? '' : esc(o.code || `${brand.codePrefix}-XXXX-XXXX`);
    return `<div class="voucher" role="group" aria-label="Gift card">
  ${ART}<div class="v-photo"${pic(brand, o.line)}></div>
  <div class="v-ribbon"><span>Gift card</span></div>
  <div class="v-top">
    <img class="v-logo" src="/lunave_template/img/logo-light.png" alt="${esc(brand.name)}">
  </div>
  <div class="v-mid">
    <div><div class="v-amount">${money(o.value, o.region || region || 'uk')}</div><div class="v-item">${esc(o.line)}</div></div>
    <div class="v-to">${toHtml}</div>
  </div>
  <div class="v-bottom">
    <div>
      <div class="v-code">${code}</div>
      <div>Valid until ${fmtDate(o.expiresAt)}</div>
      <div>${esc([brand.phone, brand.website].filter(Boolean).join(' · '))}</div>
    </div>
    <div class="qr">${qr}</div>
  </div>
  <div class="v-glare" aria-hidden="true"></div>
</div>`;
  }

  function typeInto(el, text, speed = 55) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = text; return; }
    let i = 0;
    el.innerHTML = '<span class="caret">&nbsp;</span>';
    const t = setInterval(() => {
      i++;
      el.innerHTML = esc(text.slice(0, i)) + '<span class="caret">&nbsp;</span>';
      if (i >= text.length) { clearInterval(t); setTimeout(() => { el.textContent = text; }, 600); }
    }, speed);
  }

  function countTo(el, to, fmt, ms = 700) {
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    const start = performance.now();
    const run = (el._run = (el._run || 0) + 1);
    const step = (now) => {
      if (el._run !== run) return; // a newer count has started
      const p = Math.max(0, Math.min(1, (now - start) / ms));
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    let data = {};
    try { data = await res.json(); } catch { /* no body */ }
    if (!res.ok) { const e = new Error(data.error || 'Something went wrong. Please try again.'); e.status = res.status; e.data = data; throw e; }
    return data;
  }

  // Demo sales kept in this browser, for hosts with no storage. The dashboard in another tab sees them straight away.
  const demoSales = {
    KEY: 'lunaveDemoSales',
    all() { try { const l = JSON.parse(localStorage.getItem(this.KEY)); return Array.isArray(l) ? l : []; } catch { return []; } },
    put(o) { try { localStorage.setItem(this.KEY, JSON.stringify([o, ...this.all().filter((x) => x.code !== o.code)].slice(0, 50))); } catch { /* private window */ } },
    merge(list) { const mine = this.all(), codes = mine.map((x) => x.code); return [...mine, ...list.filter((x) => !codes.includes(x.code))].sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt)); },
  };

  window.AIR = { get region() { return region; }, setRegion, esc, money, money2, fmtDate, preview, loadConfig, applyBrand, toHTML, cardHTML, pic, typeInto, countTo, api, demoSales };
})();
