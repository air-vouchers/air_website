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
      return { selection: { type: 'treatment', id: state.treatment.id }, value: state.treatment.price, line: state.treatment.what };
    }
    return { selection: { type: 'amount', value: state.amount }, value: state.amount, line: brand.spendLine };
  }
  const validAmount = (v) => Number.isInteger(v) && v >= brand.customMin && v <= brand.customMax;

  // ---- step 1: presents on the shelf ----
  const WRAPS = [
    ['#f1e8dc', '#8a6a55', 'none'],
    ['#8a6a55', '#f3e3c6', 'repeating-linear-gradient(45deg,#ffffff1f 0 5px,transparent 5px 16px)'],
    ['#d9b3a2', '#fff6ea', 'radial-gradient(circle,#fff7 2px,transparent 2.6px) 0 0/17px 17px'],
    ['#d6c9b7', '#6e5647', 'repeating-linear-gradient(0deg,#ffffff55 0 3px,transparent 3px 15px)'],
    ['#c8a675', '#4a3429', 'none'],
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
    b.setAttribute('aria-label', name ? `${name}, ${price}` : `${price} gift card${offer ? `, sale price ${money(offer.price)}` : ''}`);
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
    christmas: { sample: 'Merry Christmas! You deserve this.', slide: 'Or slide to any amount', cracker: 'Pull for a message', messages: ['Merry Christmas! Time to glow.', "You've earned an hour to yourself.", 'For the person who never stops. Lie down!', 'Happy New Year! Start it glowing.', 'Thank you for everything this year.', 'Close your eyes. Breathe. Enjoy.'] },
    winter: { sample: 'An hour, just for you', slide: 'Or slide to any amount', cracker: 'Suggest a message', messages: ["You've earned an hour to yourself.", 'A little glow, just because.', 'Happy birthday! Time to shine.', 'Thank you for being you.', 'Close your eyes. Breathe. Enjoy.'] },
  };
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
    p.querySelector('.v-item').textContent = c.line; p.querySelector('.v-photo').style.backgroundImage = state.mode === 'treatment' ? `url(${state.treatment.img})` : '';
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
    if (cfg.season === 'winter') return 'For birthdays, thank yous and just because';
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
  function setupSeason() {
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
      s.innerHTML = `Theme <select>${[['', 'By date'], ['christmas', 'Christmas'], ['winter', 'Winter']].map(([v, n]) => `<option value="${v}"${v === window.AIR.preview ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
      s.querySelector('select').addEventListener('change', (e) => { location.href = e.target.value ? `/lunave_template?season=${e.target.value}#buy` : '/#buy'; });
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
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${cfg.mode === 'demo' ? 'Wrapping your gift card…' : 'Opening secure checkout…'}`;
    try {
      const r = await api('/lunave_template/api/checkout', {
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
      try { order = await api(`/lunave_template/api/order?session_id=${encodeURIComponent(sessionId)}`); }
      catch (e) {
        if (e.status !== 402) failure = e.message;
        else await new Promise((r) => setTimeout(r, 1500));
      }
    }
    $('confirm').close();
    if (!order) { showError(failure || 'Your payment is still being confirmed. Your gift card will arrive by email shortly.'); return; }

    $('ok-text').innerHTML = `Your ${esc(money(order.value))} gift card for <b>${esc(order.to)}</b> is ready.`;
    $('ok-gift').classList.remove('open');
    $('ok-gift').innerHTML = window.FX.giftHTML(cardHTML(brand, order, { typeCode: true }));
    $('ok-pdf').href = order.pdfUrl;
    if (order.emailStatus === 'sent') $('ok-sent-text').innerHTML = `Emailed to <b>${esc(order.emailedTo)}</b> with the PDF attached.`;
    else if (order.emailStatus === 'failed') $('ok-sent-text').textContent = "We couldn't send the email just now. Open the PDF below to save your gift card.";
    else $('ok-sent-text').textContent = "Email isn't switched on in this demo, so open the PDF below.";
    $('ok').showModal();
    window.FX.bell([523, 659, 784, 1047, 1319]);
    $('ok-h').focus();
    await window.FX.unwrap($('ok-gift'), $('ok'));
    typeInto($('ok-gift').querySelector('.v-code'), order.code);
  }

  async function init() {
    try {
      cfg = await window.AIR.loadConfig();
    } catch {
      $('buy').hidden = true; // prices and booking still show
      return;
    }
    brand = cfg.brand;
    applyBrand(brand);
    const copy = brand.seasonText[cfg.season];
    if (copy) { brand.headline = copy.headline; brand.intro = copy.intro; }
    $('headline').innerHTML = brand.headline.split(' ').map((w, i) => `<span class="word" style="--i:${i}">${esc(w)}</span>`).join(' ');
    $('how-sub').textContent = `It takes about a minute. It arrives by email straight away and lasts ${brand.validityMonths} months.`;
    $('intro').textContent = brand.intro;
    for (const id of ['custom', 'range']) { $(id).min = brand.customMin; $(id).max = brand.customMax; }
    $('custom-label').textContent = `${SEASON[cfg.season].slide}: ${money(brand.customMin)} to ${money(brand.customMax)}`;
    state.treatment = brand.treatments.find((t) => t.id === 'hydra-express') || brand.treatments[0];
    $('tab-treatment').textContent = brand.treatmentsLabel;
    document.querySelector('.switch').hidden = !brand.treatments.length; // appears once brand.json lists some
    state.amount = brand.amounts[Math.min(1, brand.amounts.length - 1)];

    const bar = $('mode-bar');
    if (cfg.mode === 'demo') {
      bar.innerHTML = '<b>Preview.</b> Nothing is charged.';
      bar.hidden = false;
      $('secure').textContent = 'Demo mode: no card needed. In the live version payment is taken securely by Stripe.';
    } else if (cfg.mode === 'test') {
      bar.innerHTML = '<b>Preview, Stripe test mode.</b> Pay with card <code>4242 4242 4242 4242</code>, any future date, any CVC. Nothing is charged.';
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

    const flatTree = () => { $('tree3d').remove(); tree = window.FX.tree($('tree')); render(); };
    $('tree3d').hidden = false;
    import('/lunave_template/tree3d.js')
      .then((m) => { tree = m.start({ canvas: $('tree3d'), box: $('tree-box'), room: $('buy'), season: cfg.season, region: cfg.region, fx: window.FX, brand, offers: cfg.offers, onLost: flatTree }); render(); })
      .catch((e) => { console.warn('3D scene unavailable:', e.message); flatTree(); });
    buildOptions(); setAmount(state.amount); setTab('treatment'); showStep(1, false); window.AIR.ready(brand, (id) => { state.treatment = brand.treatments.find((t) => t.id === id); setTab('treatment'); showStep(1, false); $('buy').scrollIntoView({ behavior: window.FX.still ? 'auto' : 'smooth' }); });
    import('/lunave_template/london.js')
      .then((m) => m.start({ canvas: $('london'), hero: document.querySelector('.hero'), nav: $('places'), brand, season: cfg.season, saleOn: cfg.offers.length > 0, still: window.FX.still, isPaused: window.FX.isPaused }))
      .catch((e) => { console.warn('3D scene unavailable:', e.message); $('places').hidden = true; }); // the night sky and shop still work
    const gift = $('hero-gift');
    gift.innerHTML = window.FX.giftHTML(cardHTML(brand, { value: state.treatment.price, line: state.treatment.what, to: 'someone special', msg: SEASON[cfg.season].sample, expiresAt: oneYear() }), 'Unwrap the gift again');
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
