(function () {
  'use strict';
  const { esc, money, money2, applyBrand, toHTML, cardHTML, typeInto, countTo, api } = window.AIR;
  const $ = (id) => document.getElementById(id);
  let cfg = null;
  let brand = null;
  const state = { mode: 'amount', amount: null, custom: null, treatment: null };

  function oneYear() { const d = new Date(); d.setMonth(d.getMonth() + (brand.validityMonths || 12)); return d; }

  const offerFor = (v) => cfg.offers.find((o) => o.value === v);
  const priceOf = (c) => { const o = c.selection.type === 'amount' && offerFor(c.value); return o ? o.price : c.value; };

  function current() {
    if (state.mode === 'treatment') {
      return { selection: { type: 'treatment', id: state.treatment.id }, value: state.treatment.price, line: state.treatment.name };
    }
    return { selection: { type: 'amount', value: state.amount }, value: state.amount, line: brand.spendLine };
  }
  const validAmount = (v) => Number.isInteger(v) && v >= brand.customMin && v <= brand.customMax;

  // ---- step 1: presents on the shelf ----
  const WRAPS = [
    ['#2f7a5a', '#f6e2b8', 'none'],
    ['#f1e3c4', '#b3243a', 'repeating-linear-gradient(45deg,#b3243a30 0 7px,transparent 7px 18px)'],
    ['#d9495c', '#fff1d0', 'radial-gradient(circle,#fff6 2.5px,transparent 3px) 0 0/17px 17px'],
    ['#31588a', '#e9d29a', 'repeating-linear-gradient(0deg,#ffffff2b 0 4px,transparent 4px 15px)'],
    ['#c99c4f', '#7d1020', 'radial-gradient(circle,#7d102059 3px,transparent 3.5px) 0 0/22px 22px'],
  ];
  const BOW = '<svg viewBox="0 0 100 50" fill="none" stroke-width="10" stroke-linejoin="round" aria-hidden="true"><path d="M50 46C20 50 2 34 8 16S44 8 50 46C56 8 86-2 92 16S80 50 50 46Z"/></svg>';
  let tree = { light() {}, step() {}, shimmy() {} }; // until the 3D scene has loaded

  function buildOptions() {
    const n = brand.amounts.length;
    brand.amounts.forEach((v, i) => addPresent('opts-amount', i, 82 + 66 * (n > 1 ? i / (n - 1) : 1), money(v), '', () => setAmount(v), { amount: v }, offerFor(v)));
    brand.treatments.forEach((t, i) => addPresent('opts-treatment', i, [104, 126, 94, 134][i % 4], money(t.price), t.name, () => { state.treatment = t; render(); }, { treatment: t.id }));
  }
  function addPresent(host, i, h, price, name, pick, data, offer) {
    const b = document.createElement('button');
    const [p, r, pat] = WRAPS[i % WRAPS.length];
    b.type = 'button'; b.className = 'present';
    b.setAttribute('aria-label', name ? `${name}, ${price}` : `${price} voucher${offer ? `, sale price ${money(offer.price)}` : ''}`);
    Object.entries({ '--i': i, '--h': `${h}px`, '--p': p, '--r': r, '--pat': pat }).forEach(([k, v]) => b.style.setProperty(k, v));
    Object.assign(b.dataset, data);
    b.innerHTML = `<span class="pbox"><span class="plid">${BOW}</span><span class="ptag">${esc(price)}</span>${offer ? `<span class="offer"><small>pay</small>${money(offer.price)}</span>` : ''}</span>${name ? `<span class="pname">${esc(name)}</span>` : ''}`;
    b.addEventListener('click', async () => {
      window.FX.bell([523 + i * 80, 659 + i * 80]);
      pick();
      await window.FX.fly(b.querySelector('.pbox'), $('preview'));
      pop(50);
    });
    $(host).appendChild(b);
  }
  function pop(bits) {
    const p = $('preview');
    p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
    tree.shimmy();
    if (bits) window.FX.confetti(p, document.body, bits);
  }
  function setAmount(v, from) {
    state.amount = v;
    if (from !== 'custom') { $('custom').value = v; clearError($('custom')); }
    if (from !== 'range') $('range').value = v;
    render();
  }

  function setTab(mode) {
    state.mode = mode;
    clearError($('custom'));
    const amt = mode === 'amount';
    $('tab-amount').setAttribute('aria-pressed', String(amt));
    $('tab-treatment').setAttribute('aria-pressed', String(!amt));
    $('pane-amount').hidden = !amt; $('opts-treatment').hidden = amt;
    render();
  }

  // ---- steps ----
  let step = 1, reached = 1;
  function problem(n) {
    const bad = (id) => !$(id).value.trim() || !$(id).checkValidity();
    if (n === 1 && state.mode === 'amount' && !validAmount(state.amount)) return [`Choose a whole amount from ${money(brand.customMin)} to ${money(brand.customMax)}.`, 'custom'];
    if (n === 2 && !$('to').value.trim()) return ["Add the name of the person you're buying for.", 'to'];
    if (n === 3) {
      if (bad('email')) return ['Enter your email so we can send your receipt.', 'email'];
      if (!$('remail-field').hidden && bad('remail')) return ['Enter their email, or choose to send it to yourself.', 'remail'];
    }
    return null;
  }
  function showStep(n, focus = true) {
    const dir = n >= step ? 'fwd' : 'rev';
    step = n; reached = Math.max(reached, n);
    document.querySelectorAll('.step-panel').forEach((el) => {
      const on = Number(el.dataset.step) === n;
      el.hidden = !on;
      el.classList.remove('fwd', 'rev');
      if (on && focus) el.classList.add(dir);
    });
    $('back').hidden = n === 1; $('next').hidden = n === 3; $('pay').hidden = n !== 3; $('secure').hidden = n !== 3;
    $('next').textContent = n === 1 ? 'Wrap this one' : 'Seal the tag';
    render();
    if (focus) {
      const h = document.querySelector(`.step-panel[data-step="${n}"] h3`);
      h.focus({ preventScroll: true });
      const top = $('form').getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.6) $('form').scrollIntoView({ block: 'start', behavior: window.FX.still ? 'auto' : 'smooth' });
    }
  }
  function go(n) {
    for (let k = 1; k < n; k++) { const p = problem(k); if (p) return showError(...p); }
    $('err').textContent = '';
    if (n > step) { window.FX.bell([659, 784, 1047]); pop(0); }
    showStep(n);
  }

  const SEASON = {
    christmas: { sample: 'Merry Christmas!', slide: 'Or slide the sleigh', cracker: 'Pull for a message', messages: ['Merry Christmas! Enjoy every bit.', 'Happy New Year! Start it with a treat.', "You've earned a proper treat.", 'Thank you for everything this year.', "'Tis the season to be spoiled.", 'All I want for Christmas is for you to treat yourself.', 'Sparkle all the way into the New Year!', 'Less wrapping paper, more treats.'] },
    sale: { sample: 'You deserve this', slide: 'Or drive the van', cracker: 'Pull for a message', messages: ['Thank you for everything this year.', 'What a year! You deserve a treat.', 'One last present, just for you.', 'For the quiet days between. Enjoy!', 'End the year on a high.', 'A little something to look forward to.'] },
    newyear: { sample: 'Happy New Year!', slide: 'Or slide the champagne', cracker: 'Pop for a message', messages: ['Happy New Year! Start it with a treat.', 'New year, same wonderful you.', 'Here is to a year of treating yourself.', 'First resolution: more treats.', 'May your year sparkle from day one.', 'Cheers to you and a brilliant year ahead!'] },
    winter: { sample: 'A little treat for you', slide: 'Or slide the sled', cracker: 'Suggest a message', messages: ['A little treat, just because.', 'Something warm for a cold day.', "You've earned a proper treat.", 'Pick something just for you.', 'Thinking of you. Go and enjoy yourself.', 'Brighter days start here.'] },
  };
  // Mauritius: December is summer, so no snow, sleighs or cold days
  function islandWords() {
    SEASON.christmas.slide = 'Or sail the pirogue';
    SEASON.winter = { sample: 'A little sunshine for you', slide: 'Or sail the pirogue', cracker: 'Suggest a message', messages: ['A little treat, just because.', 'Something sweet for a sunny day.', "You've earned a proper treat.", 'Pick something just for you.', 'Thinking of you. Go and enjoy yourself.', 'Sending you some island sunshine.'] };
    SEASON.christmas.messages.push('Sunshine, sea and a very merry Christmas!');
  }
  let MESSAGES = [];
  let nextMsg = Math.floor(Math.random() * 60);
  function pullCracker() {
    const c = $('cracker');
    c.classList.remove('snap'); void c.offsetWidth; c.classList.add('snap');
    window.FX.confetti(c, document.body, 80); window.FX.bell([1047, 784, 1319]);
    $('msg').value = MESSAGES[nextMsg++ % MESSAGES.length];
    render();
  }

  function render() {
    const c = current();
    const ok = !problem(1);
    const p = $('preview');
    if (!p.firstChild) p.innerHTML = cardHTML(brand, { value: c.value, line: c.line, expiresAt: oneYear() });
    const amountEl = p.querySelector('.v-amount');
    if (ok) {
      countTo(amountEl, c.value, (v) => money(c.value % 1 && v === c.value ? v : Math.round(v)), 450);
      // square root so small amounts still light a good part of the tree
      tree.light(0.45 + 0.55 * Math.sqrt(Math.min(1, Math.max(0, (c.value - brand.customMin) / (brand.customMax - brand.customMin)))));
    }
    p.querySelector('.v-item').textContent = c.line;
    p.querySelector('.v-to').innerHTML = toHTML({ to: $('to').value.trim() || 'their name', from: $('from').value.trim(), msg: $('msg').value.trim() });
    document.querySelectorAll('.present').forEach((b) => b.setAttribute('aria-pressed', String(
      b.dataset.treatment ? !!state.treatment && b.dataset.treatment === state.treatment.id : Number(b.dataset.amount) === state.amount)));
    const r = $('range');
    r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`);
    $('count').textContent = `${$('msg').value.length}/140`;
    document.querySelectorAll('.trail li').forEach((li, i) => {
      const n = i + 1, done = !problem(n) && (reached > n || n === 3);
      li.classList.toggle('done', done && n !== step); li.classList.toggle('now', n === step);
      li.querySelector('.dot').textContent = done && n !== step ? '✓' : n;
      const b = li.firstElementChild;
      b.disabled = n > reached;
      if (n === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    tree.step(2, !problem(2)); tree.step(3, !problem(3));
    if (!$('pay').disabled) $('pay').textContent = ok ? `Continue to payment · ${money2(priceOf(c))}` : 'Continue to payment';
  }

  // "2 days 04:10:09" until an ISO time, or '' once it has passed
  function left(iso) {
    const t = Date.parse(iso) - Date.now();
    if (!(t > 0)) return '';
    const two = (n) => String(Math.floor(n)).padStart(2, '0');
    const d = Math.floor(t / 864e5);
    return `${d ? `${d} day${d > 1 ? 's' : ''} ` : ''}${two(t / 36e5 % 24)}:${two(t / 6e4 % 60)}:${two(t / 1000 % 60)}`;
  }
  function countdown() {
    const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    const xmas = Math.round((Date.UTC(n.getFullYear(), 11, 25) - today) / 864e5);
    if (cfg.season === 'newyear') {
      const january = n.getMonth() === 0 && n.getDate() < 7;
      const l = january ? '' : left(cfg.midnight);
      return l ? `Midnight in ${l}` : 'Happy New Year!';
    }
    if (cfg.season === 'sale') return cfg.offers.length ? 'The end-of-year sale is on' : 'Last gifts of the year';
    if (cfg.season === 'winter') return cfg.region === 'mu' ? 'A little summer sunshine' : 'A little winter warmth';
    if (xmas === 0) return 'Merry Christmas!';
    if (xmas === 1) return 'Christmas is tomorrow!';
    return xmas > 0 && xmas <= 60 ? `${xmas} sleeps until Christmas` : 'Wishing you a lovely Christmas';
  }
  function tickSeason() {
    const text = countdown();
    if ($('countdown').textContent !== text) {
      // the moment midnight passes on New Year's Eve
      if (text === 'Happy New Year!' && $('countdown').textContent.startsWith('Midnight')) { window.FX.confetti($('countdown'), document.body, 260); window.FX.bell([523, 659, 784, 1047]); if (tree.midnight) tree.midnight(); }
      $('countdown').textContent = text;
    }
    if (cfg.season === 'sale' && cfg.offers.length) {
      const l = left(cfg.saleEnds);
      $('sale-left').textContent = l ? `Ends in ${l}` : 'Sale ended';
    }
  }
  // drawn in a 100 x 60 box: [slider handle, floor vehicle, 'Straight to them' picture]
  const wheel = (x, r = 9) => `<g class="wheel"><circle cx="${x}" cy="${57 - r}" r="${r}" fill="#20262c"/><circle cx="${x}" cy="${57 - r}" r="${r * 0.5}" fill="#e6c277"/><path d="M${x} ${57 - r * 1.8}v${r * 1.6}" stroke="#20262c" stroke-width="2"/></g>`;
  const VAN = `<path d="M4 8h56v40H4Z" fill="#c81f38"/><path d="M60 18h20l14 16v14H60Z" fill="#e8475c"/><path d="M66 23h12l9 11H66Z" fill="#fff1cf"/><path d="M4 38h90" stroke="#fff1cf" stroke-width="3"/><rect x="20" y="15" width="22" height="18" fill="#f6e2b8"/><path d="M31 15v18M20 24h22" stroke="#c81f38" stroke-width="3"/>${wheel(24)}${wheel(76)}`;
  const FIZZ = '<g transform="rotate(8 50 30)"><path d="M2 20h46q10 0 18 6h22v8H66q-8 6-18 6H2Z" fill="#14603c"/><path d="M14 20h22v20H14Z" fill="#f0c24b"/><path d="M72 26h16v8H72Z" fill="#f0c24b"/><path d="M89 25h7q4 5 0 10h-7Z" fill="#c99a5e"/></g>';
  const BUS = `<path d="M4 2h84q8 0 8 8v38H4Z" fill="#c81f38"/><path d="M10 8h10v10H10zM24 8h14v10H24zM42 8h14v10H42zM60 8h14v10H60zM78 8h13v10H78zM10 28h10v10H10zM24 28h14v10H24zM42 28h14v10H42zM60 28h14v10H60z" fill="#ffe7af"/><path d="M78 27h14v21H78z" fill="#26343a"/><path d="M4 20h92v5H4z" fill="#f0c24b"/>${wheel(24)}${wheel(68)}`;
  const ROCKET = '<g transform="rotate(-24 50 30)"><path d="M0 30L22 22V38Z" fill="#ffd76a"/><path d="M8 30L22 26V34Z" fill="#fff6d0"/><path d="M22 18h46q16 4 24 12-8 8-24 12H22Z" fill="#3d52c4"/><path d="M34 18h8v24h-8zM54 18h8v24h-8z" fill="#f0c24b"/><path d="M22 18L12 8h18l8 10zM22 42L12 52h18l8-10z" fill="#f0c24b"/></g>';
  const SLED = '<path d="M14 24h62M20 30h56" stroke="#c08a52" stroke-width="6" stroke-linecap="round"/><path d="M26 30v18M66 30v18" stroke="#7a5236" stroke-width="4"/><path d="M6 50h70q18 0 18-16 0-8-8-8" fill="none" stroke="#2f7fb3" stroke-width="5" stroke-linecap="round"/><path d="M32 4h28v17H32z" fill="#eaf7ff"/><path d="M46 4v17M32 12h28" stroke="#2f7fb3" stroke-width="4"/>';
  const PLOUGH = `<path d="M6 22h44v26H6Z" fill="#2f7fb3"/><path d="M6 22q10-14 22-10t22 10Z" fill="#fff"/><path d="M50 8h22l8 22v18H50Z" fill="#1c628f"/><path d="M55 13h14l6 16H55Z" fill="#fff3d6"/><path d="M50 4h22v5H50Z" fill="#fff"/><path d="M84 24q-6 16 12 30H80V40Z" fill="#f0b23c"/><circle cx="61" cy="2" r="3" fill="#ffb52e"/>${wheel(22)}${wheel(66)}`;
  const PIROGUE = '<path d="M46 4v36" stroke="#8a6a4a" stroke-width="3"/><path d="M44 4v32L14 36Z" fill="#fff4e0"/><path d="M49 8v28h26Z" fill="#1f9fa8"/><path d="M4 40h92q-8 16-26 16H30Q12 56 4 40Z" fill="#e0502a"/><path d="M6 43h87" stroke="#ffd76a" stroke-width="3"/>';
  const ISLANDBUS = `<path d="M4 8h84q8 0 8 8v32H4Z" fill="#f4f6f8"/><path d="M4 32h92v8H4z" fill="#1f7fb8"/><path d="M4 40h92v4H4z" fill="#ffd500"/><path d="M10 14h12v13H10zM26 14h14v13H26zM44 14h14v13H44zM62 14h14v13H62zM80 14h13v18H80z" fill="#5f8fa8"/>${wheel(24)}${wheel(72)}`;
  const PROPS = { sale: [VAN, VAN, VAN], newyear: [FIZZ, BUS, ROCKET], winter: [SLED, PLOUGH, SLED] };
  function swapProps() {
    const art = (cfg.region === 'mu' && { christmas: [PIROGUE, null, PIROGUE], newyear: [FIZZ, ISLANDBUS, ROCKET], winter: [PIROGUE, ISLANDBUS, PIROGUE] }[cfg.season]) || PROPS[cfg.season];
    if (!art) return;
    const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60">${inner}</svg>`;
    $('buy').style.setProperty('--sled', `url("data:image/svg+xml,${encodeURIComponent(svg(art[0]))}")`);
    const train = document.querySelector('.train');
    if (art[1]) { train.classList.add('one'); train.innerHTML = svg(art[1]); }
    document.querySelector('.route .fly').innerHTML = `<g transform="translate(34 28) scale(.86)">${art[2]}</g>`;
  }
  function setupSeason() {
    swapProps();
    const t = SEASON[cfg.season];
    MESSAGES = t.messages;
    $('cracker').querySelector('.mid').textContent = t.cracker;
    if (cfg.season === 'sale' && cfg.offers.length) {
      $('sale-bar').innerHTML = `<b>End-of-year sale</b> <span>${cfg.offers.map((o) => `${money(o.value)} voucher for ${money(o.price)}`).join(' · ')}</span> <span id="sale-left" class="sale-left"></span>`;
      $('sale-bar').hidden = false;
    }
    if (cfg.mode !== 'live') { // theme picker for demos
      const s = document.createElement('label');
      s.className = 'theme-pick';
      s.innerHTML = `Theme <select>${[['', 'By date'], ['christmas', 'Christmas'], ['sale', 'End-of-year sale'], ['newyear', 'New Year'], ['winter', cfg.region === 'mu' ? 'Summer' : 'Winter']].map(([v, n]) => `<option value="${v}"${v === window.AIR.preview ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
      s.querySelector('select').addEventListener('change', (e) => { location.href = e.target.value ? `/?season=${e.target.value}#buy` : '/#buy'; });
      $('mode-bar').appendChild(s);
    }
    tickSeason(); setInterval(tickSeason, 1000);
  }

  function clearError(el) {
    el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby');
    const host = el.closest('.sleigh') || el.parentElement;
    const n = host.querySelector('.field-err');
    if (n) { n.remove(); $('err').textContent = ''; }
  }
  function showError(msg, id) {
    $('err').textContent = msg;
    const el = id ? $(id) : $('err');
    if (id) {
      const panel = Number(el.closest('.step-panel').dataset.step);
      if (panel !== step) showStep(panel, false);
      if (id === 'custom' && state.mode !== 'amount') setTab('amount');
      el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'err');
      el.focus({ preventScroll: true });
    }
    el.scrollIntoView({ block: 'center', behavior: window.FX.still ? 'auto' : 'smooth' });
    const s = id ? el.closest('.sleigh') || el.parentElement : $('err');
    // the summary sits by the pay button, so repeat the message next to the field
    document.querySelectorAll('.field-err').forEach((x) => x.remove());
    if (id) { const n = document.createElement('span'); n.className = 'field-err err'; n.textContent = msg; s.appendChild(n); }
    s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake');
  }

  async function submit(ev) {
    ev.preventDefault();
    $('err').textContent = '';
    document.querySelectorAll('.field-err').forEach((x) => x.remove());
    document.querySelectorAll('[aria-invalid]').forEach(clearError);
    if ($('pay').disabled) return;
    if (step < 3) return go(step + 1);
    for (let k = 1; k <= 3; k++) { const p = problem(k); if (p) return showError(...p); }
    const c = current();
    const sendTo = document.querySelector('input[name="sendTo"]:checked').value;

    const btn = $('pay');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${cfg.mode === 'demo' ? 'Wrapping your voucher…' : 'Opening secure checkout…'}`;
    try {
      const r = await api('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          selection: c.selection, price: priceOf(c), season: window.AIR.preview, region: window.AIR.region, to: $('to').value, from: $('from').value, msg: $('msg').value,
          email: $('email').value, sendTo, recipientEmail: $('remail').value,
        }),
      });
      if (r.url) { window.location.href = r.url; return; }
      if (r.demo) await showSuccess(r.sessionId, r.order);
    } catch (e) {
      showError(e.message);
    }
    btn.disabled = false;
    render();
  }

  async function showSuccess(sessionId, ready) {
    if (ready) window.AIR.demoSales.put(ready); // no storage on the server: this browser keeps the demo sale
    $('confirm').showModal();
    let order = ready || null, failure = '';
    for (let i = 0; i < 8 && !order && !failure; i++) {
      try { order = await api(`/api/order?session_id=${encodeURIComponent(sessionId)}`); }
      catch (e) {
        if (e.status !== 402) failure = e.message;
        else await new Promise((r) => setTimeout(r, 1500));
      }
    }
    $('confirm').close();
    if (!order) { showError(failure || 'Your payment is still being confirmed. Your voucher will arrive by email shortly.'); return; }

    $('ok-text').innerHTML = `Your ${esc(money(order.value))} voucher for <b>${esc(order.to)}</b> is ready.`;
    $('ok-gift').classList.remove('open');
    $('ok-gift').innerHTML = window.FX.giftHTML(cardHTML(brand, order, { typeCode: true }));
    $('ok-pdf').href = order.pdfUrl;
    if (order.emailStatus === 'sent') $('ok-sent-text').innerHTML = `Emailed to <b>${esc(order.emailedTo)}</b> with the PDF attached.`;
    else if (order.emailStatus === 'failed') $('ok-sent-text').textContent = "We couldn't send the email just now. Open the PDF below to save your voucher.";
    else $('ok-sent-text').textContent = "Email isn't switched on in this demo, so open the PDF below.";
    $('ok').showModal();
    window.FX.bell([523, 659, 784, 1047, 1319]);
    $('ok-h').focus();
    await window.FX.unwrap($('ok-gift'), $('ok'));
    typeInto($('ok-gift').querySelector('.v-code'), order.code);
  }

  // ---- welcome screen: UK or Mauritius ----
  const entry = $('entry');
  let box = null; // the 3D gift
  function welcome() {
    const solo = cfg.countries.length < 2;
    entry.classList.toggle('solo', solo);
    if (!solo) { // several countries open: the notification asks where the visitor is from
      $('entry-hook').textContent = 'One gift. Two very different worlds inside. Yours depends on one answer.'; $('entry-p').textContent = 'Are you from the UK or Mauritius?';
      const [u, m] = entry.querySelectorAll('[data-region]'); u.querySelector('b').textContent = 'United Kingdom'; u.querySelector('small').textContent = 'Open it in pounds'; m.hidden = false; m.querySelector('.shot').innerHTML = '<img src="/entry/mu.jpg" alt="">';
      const v = entry.querySelector('.mu video'); v.poster = '/entry/mu.jpg'; v.src = v.dataset.src;
    }
    const first = entry.querySelector('.uk video'); first.poster = '/entry/uk.jpg'; first.src = first.dataset.src;
    const still = window.FX.still, sides = entry.querySelectorAll('[data-region]'), timers = [];
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && entry.open) e.preventDefault(); }, true);
    entry.addEventListener('cancel', (e) => e.preventDefault());
    entry.addEventListener('close', () => { if (!entry.classList.contains('chosen')) entry.showModal(); }); // some browsers force-close on a second Escape or Back
    entry.showModal();
    const days = Math.ceil((new Date(new Date().getFullYear(), 11, 25) - new Date()) / 864e5);
    $('entry-count').textContent = days > 0 && days <= 60 ? `${days} ${days === 1 ? 'sleep' : 'sleeps'} to go` : 'now';
    const films = entry.querySelectorAll(solo ? '.uk video' : 'video'); if (!still) films.forEach((v) => v.play().catch(() => {})); // otherwise the still frame stays
    // the story: a whisper, the gift drops, the notification lands, then it opens up with the question
    const beats = [[0, () => entry.classList.add('tease')], [1100, () => { entry.classList.add('tease2'); box?.drop(); }], [3000, () => { entry.classList.add('ping'); box?.drop(); box?.buzz(); if (!still && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([60, 50, 60]); }], [4100, () => entry.classList.add('ask')]];
    const skip = () => { timers.forEach(clearTimeout); beats.forEach(([, f]) => f()); entry.removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); };
    import('/entry3d.js').then((m) => { if (!entry.open || entry.classList.contains('chosen')) return; box = m.start($('entry-gift'), still); $('entry-gift').classList.add('on'); if (entry.classList.contains('tease2')) box.drop(); if (entry.classList.contains('ping')) box.buzz(); }).catch((e) => console.warn('3D scene unavailable:', e.message)); // the notification still works
    if (still) skip(); else { beats.forEach(([ms, f]) => timers.push(setTimeout(f, ms))); entry.addEventListener('pointerdown', skip); addEventListener('keydown', skip); }
    const lean = (r) => { if (!entry.classList.contains('chosen')) entry.dataset.lean = r || ''; };
    sides.forEach((b) => { b.addEventListener('pointerenter', () => { lean(b.dataset.region); box?.buzz(); }); b.addEventListener('pointerleave', () => lean('')); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) lean(b.dataset.region); }); });
    return new Promise((done) => sides.forEach((b) => b.addEventListener('click', () => {
      window.AIR.setRegion(b.dataset.region); try { sessionStorage.setItem('airSeen', '1'); } catch { /* ignore */ } skip();
      sides.forEach((x) => { x.disabled = true; });
      entry.classList.add('chosen', b.dataset.region); box?.open();
      setTimeout(done, still ? 0 : 1500); // let the gift burst before the shop starts loading
    })));
  }
  function enter() { // the gift's light clears to the chosen country, then fades into the shop
    if (!entry.open) return;
    let gone = false;
    const leave = () => { if (gone) return; gone = true; entry.classList.add('leaving'); setTimeout(() => { entry.close(); box?.stop(); entry.querySelectorAll('video').forEach((v) => v.pause()); }, window.FX.still ? 0 : 950); };
    if (window.FX.still) return leave();
    $('london').addEventListener('sceneready', () => setTimeout(leave, 500)); setTimeout(leave, 4500); // the film covers the wait until the street is drawn
  }

  async function init() {
    try {
      const q = new URLSearchParams(location.search), chosen = window.AIR.region;
      let seen = ''; try { seen = sessionStorage.getItem('airSeen') || ''; } catch { /* ignore */ }
      cfg = await window.AIR.loadConfig();
      const several = cfg.countries.length > 1;
      // a link straight to a section, or the way back from payment, goes straight in
      if (several ? !chosen : cfg.popup && !seen && !location.hash && !q.get('session_id') && !q.get('cancelled') && cfg.season !== 'winter') { await welcome(); if (several) cfg = await window.AIR.loadConfig(); }
    } catch {
      if (entry.open) entry.close();
      $('buy').hidden = true; // prices and booking still show
      return;
    }
    brand = cfg.brand;
    applyBrand(brand);
    if (cfg.region === 'mu') islandWords();
    $('from-line').hidden = cfg.countries.length < 2;
    $('from-where').textContent = `Visiting from ${cfg.region === 'mu' ? 'Mauritius' : 'the UK'}.`;
    $('money-sign').textContent = cfg.region === 'mu' ? 'Rs' : '£';
    $('change-region').addEventListener('click', () => { try { sessionStorage.removeItem('airRegion'); sessionStorage.removeItem('airSeen'); } catch { /* ignore */ } location.href = '/'; });
    $('badge').textContent = cfg.season === 'winter' ? 'A.I.R Gift Vouchers' : 'A.I.R’s Festive Special';
    const copy = brand.seasonText[cfg.season];
    if (copy) { brand.headline = copy.headline; brand.intro = copy.intro; }
    $('logo').textContent = brand.initial || brand.name.charAt(0);
    $('shop-name').textContent = brand.name;
    $('shop-meta').textContent = brand.tagline;
    $('headline').innerHTML = brand.headline.split(' ').map((w, i) => `<span class="word" style="--i:${i}">${esc(w)}</span>`).join(' ');
    $('how-sub').textContent = `Buying takes under a minute. The voucher arrives by email straight away and lasts ${brand.validityMonths} months.`;
    $('intro').textContent = brand.intro;
    $('foot').textContent = [`${brand.name} Ltd`, brand.phone, brand.email, brand.website].filter(Boolean).join(' · ');
    $('book-contact').innerHTML = [brand.phone && `<a href="tel:${esc(brand.phone.replace(/\s/g, ''))}">${esc(brand.phone)}</a>`, brand.email && `<a href="mailto:${esc(brand.email)}">${esc(brand.email)}</a>`].filter(Boolean).join('<br>');
    for (const id of ['custom', 'range']) { $(id).min = brand.customMin; $(id).max = brand.customMax; }
    $('custom-label').textContent = `${SEASON[cfg.season].slide}: ${money(brand.customMin)} to ${money(brand.customMax)}`;
    state.treatment = brand.treatments[0] || null;
    $('tab-treatment').textContent = brand.treatmentsLabel;
    document.querySelector('.switch').hidden = !brand.treatments.length; // appears once brand.json lists some
    state.amount = brand.amounts[Math.min(1, brand.amounts.length - 1)];

    const bar = $('mode-bar');
    if (cfg.mode === 'demo') {
      bar.innerHTML = '<b>Nothing is charged.</b> Payment is simulated.';
      bar.hidden = false;
      $('secure').textContent = 'Demo mode: no card needed. In the live version payment is taken securely by Stripe.';
    } else if (cfg.mode === 'test') {
      bar.innerHTML = '<b>Live demo, Stripe test mode.</b> Pay with card <code>4242 4242 4242 4242</code>, any future date, any CVC. Nothing is charged.';
      bar.hidden = false;
    }

    setupSeason();

    $('tab-amount').addEventListener('click', () => setTab('amount'));
    $('tab-treatment').addEventListener('click', () => setTab('treatment'));
    $('custom').addEventListener('input', (e) => { setAmount(Number(e.target.value), 'custom'); });
    $('range').addEventListener('input', (e) => setAmount(Number(e.target.value), 'range'));
    $('cracker').addEventListener('click', pullCracker);
    $('next').addEventListener('click', () => go(step + 1));
    $('back').addEventListener('click', () => showStep(step - 1));
    document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.go))));
    window.FX.soundButton($('sound'));
    window.FX.globes();
    document.querySelectorAll('input[name="sendTo"]').forEach((r) => r.addEventListener('change', () => {
      $('remail-field').hidden = document.querySelector('input[name="sendTo"]:checked').value !== 'them';
      render();
    }));
    ['to', 'from', 'msg', 'email', 'remail', 'custom'].forEach((id) => $(id).addEventListener('input', () => {
      clearError($(id));
      render();
    }));
    $('form').addEventListener('submit', submit);
    $('ok-close').addEventListener('click', () => $('ok').close());
    $('confirm').addEventListener('cancel', (e) => e.preventDefault());

    const flatTree = () => { $('tree3d').remove(); tree = cfg.season === 'christmas' ? window.FX.tree($('tree')) : window.FX.flatScene($('tree'), cfg.season); render(); };
    $('tree3d').hidden = false;
    import({ sale: '/shop3d.js', newyear: '/clock3d.js', winter: cfg.region === 'mu' ? '/island3d.js' : '/globe3d.js' }[cfg.season] || '/tree3d.js')
      .then((m) => { tree = m.start({ canvas: $('tree3d'), box: $('tree-box'), room: $('buy'), season: cfg.season, region: cfg.region, fx: window.FX, brand, offers: cfg.offers, onLost: flatTree }); render(); })
      .catch((e) => { console.warn('3D scene unavailable:', e.message); flatTree(); });
    buildOptions(); setAmount(state.amount); setTab('amount'); showStep(1, false);
    import(cfg.region === 'mu' ? '/mauritius.js' : '/london.js')
      .then((m) => m.start({ canvas: $('london'), hero: document.querySelector('.hero'), nav: $('places'), brand, season: cfg.season, saleOn: cfg.offers.length > 0, still: window.FX.still, isPaused: window.FX.isPaused }))
      .catch((e) => { console.warn('3D scene unavailable:', e.message); $('places').hidden = true; $('badge').classList.remove('sr'); }); // the night sky and shop still work
    enter();
    const gift = $('hero-gift');
    gift.innerHTML = window.FX.giftHTML(cardHTML(brand, { value: state.amount, line: brand.spendLine, to: 'someone special', msg: SEASON[cfg.season].sample, expiresAt: oneYear() }), 'Unwrap the gift again');
    let busy = false;
    const openGift = async () => { if (busy) return; busy = true; await window.FX.unwrap(gift); busy = false; };
    gift.querySelector('.box').addEventListener('click', openGift);

    const params = new URLSearchParams(location.search);
    if (params.get('session_id')) {
      const id = params.get('session_id');
      history.replaceState(null, '', location.pathname + (window.AIR.preview ? `?season=${encodeURIComponent(window.AIR.preview)}` : ''));
      gift.classList.add('open');
      showSuccess(id);
    } else if (params.get('cancelled')) {
      history.replaceState(null, '', location.pathname + (window.AIR.preview ? `?season=${encodeURIComponent(window.AIR.preview)}` : ''));
      gift.classList.add('open');
      showError('Payment cancelled. Nothing was charged. You can try again whenever you like.');
    } else {
      setTimeout(openGift, window.FX.still ? 0 : 900);
    }
  }

  init();
})();
