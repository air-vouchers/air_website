// The business side of the page: menu, presents, plans, shopfront, calendar doors, crackers and booking.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)], { esc, api, countTo } = window.AIR, FX = window.FX;
  const press = (list, on) => list.forEach((b, i) => b.setAttribute('aria-pressed', String(i === on)));
  const cheer = (el, n) => FX.confetti(el, document.body, n);

  const bar = $('topbar');
  new IntersectionObserver((e) => { const on = !e[0].isIntersecting; bar.classList.toggle('on', on); bar.inert = !on; }).observe($('top'));
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-plan]'); if (a) $('b-plan').value = a.dataset.plan; });

  // a 3D scene loads when its section is close, and the page works without it
  const later = (id, start) => { const c = $(id); const io = new IntersectionObserver((e) => { if (!e[0].isIntersecting) return; io.disconnect(); Promise.all([import('/festive3d.js'), document.fonts.load('40px Gloock').catch(() => {})]).then(([m]) => start(m, { canvas: c, still: FX.still, isPaused: FX.isPaused })).catch((err) => { console.warn('3D scene unavailable:', err.message); c.hidden = true; }); }, { rootMargin: '700px' }); io.observe(c); };

  // ---- presents ----
  const PACKS = [
    { name: 'Starter', price: '£99', plan: 'Starter £99', fit: 'Bakeries, cafés and bookshops', hours: 48, paper: '#1f5a44', items: ['Your own branded voucher page', 'Any amount, £10 to £500', 'PDF voucher with QR code, emailed instantly', 'Staff redeem by scanning with a phone', 'Payments straight to your own Stripe account', 'QR poster for your window or counter', '7 days of support'] },
    { name: 'Pro', price: '£149', plan: 'Pro £149', fit: 'Studios, wine shops, florists and pâtisseries', hours: 48, paper: '#7a0f22', items: ['Everything in Starter', 'Up to 5 fixed-item vouchers, like “Afternoon tea for 2”', 'Live sales dashboard on your phone', '“Gift vouchers” button on your website', 'Instagram post and story graphics', '14 days of support'] },
    { name: 'Premium', price: '£199', plan: 'Premium £199', fit: 'Restaurants, delis and multi-site', hours: 24, paper: '#1b2f66', items: ['Everything in Pro', 'Up to 10 fixed-item vouchers', 'Launch email to your customers, written by us', 'A5 window poster, printed and delivered', '30 days of support'] },
  ];
  const picks = all('#picks button'); let pack = 1, boxes = null;
  function open(i, tell = true) {
    pack = i; press(picks, i); if (boxes) boxes.select(i);
    const p = PACKS[i];
    $('unwrapped').innerHTML = `<div class="u-main"><p class="fit">${esc(p.fit)}</p><h3>${p.name}</h3><p class="price">${p.price}<small>paid once</small></p><p>Live in <b>${p.hours} hours</b>, or your money back.</p><a class="pay-btn" href="#book" data-plan="${p.plan}">Book a demo</a></div><ul>${p.items.map((x, n) => `<li style="--i:${n}">${esc(x)}</li>`).join('')}</ul>`;
    if (tell) FX.bell([523 + i * 90, 784 + i * 90]);
    sums();
  }
  picks.forEach((b, i) => b.addEventListener('click', () => open(i)));
  later('gifts3d', (m, o) => { boxes = m.gifts({ ...o, items: PACKS.map((p) => ({ paper: p.paper, card: p })), onPick: open }); boxes.select(pack); });

  // ---- sums ----
  const gbp = (v) => `£${Math.round(v).toLocaleString('en-GB')}`;
  function sums() {
    const n = +$('c-n').value, v = +$('c-v').value, sold = n * 4, fee = sold * (v * 0.015 + 0.2);
    for (const id of ['c-n', 'c-v']) { const r = $(id); r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`); }
    $('c-n-o').textContent = n; $('c-v-o').textContent = gbp(v);
    $('r-in').textContent = gbp(sold * v); $('r-fee').textContent = `−${gbp(fee)}`; $('r-out').textContent = gbp(sold * v - Math.round(fee));
    const p = PACKS[pack], k = Math.ceil(+p.price.slice(1) / (v * 0.985 - 0.2));
    $('r-back').innerHTML = `${p.name} is ${p.price}: the takings from <b>${k} voucher${k > 1 ? 's' : ''}</b>.`;
  }
  $('c-n').addEventListener('input', sums); $('c-v').addEventListener('input', sums);
  open(1, false);

  // ---- monthly plans ----
  const pays = all('[data-pay]'), plans = all('.plan'); let trees = null, grown = 1;
  pays.forEach((b, i) => b.addEventListener('click', () => {
    press(pays, i);
    all('.plans span[data-m]').forEach((el) => { const to = +el.dataset[b.dataset.pay].slice(1); if (FX.still) el.textContent = `£${to}`; else countTo(el, to, (v) => `£${Math.round(v)}`, 600); });
    all('.plans small[data-m]').forEach((el) => { el.textContent = el.dataset[b.dataset.pay]; });
  }));
  function grow(i) { grown = i; plans.forEach((p, k) => p.classList.toggle('lit', k === i)); if (trees) trees.select(i); }
  plans.forEach((p, i) => { p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') grow(i); }); p.addEventListener('click', () => grow(i)); p.addEventListener('focusin', () => grow(i)); });
  later('trees3d', (m, o) => { trees = m.trees({ ...o, onPick: grow }); grow(grown); }); grow(1);

  // ---- shopfront: [business, Christmas package, monthly plan, what earns the most] ----
  const FITS = [["Bakery or café", "Starter £99", "Keep £19", "Celebration-cake vouchers, loyalty card, Easter"],
    ["Pâtisserie or afternoon tea", "Pro £149", "Grow £39", "Afternoon tea for 2, Mother’s Day"],
    ["Florist", "Pro £149", "Grow £39 or Pro £79", "Valentine’s and Mother’s Day, flower subscriptions"],
    ["Pilates, yoga or fitness studio", "Pro £149", "Pro £79", "Class packs, memberships, scheduled delivery"],
    ["Pottery or workshop studio", "Pro £149", "Pro £79", "Class vouchers, event tickets"],
    ["Wine shop or wine bar", "Pro £149", "Pro £79", "Tastings and courses, bottle of the month, corporate orders"],
    ["Bookshop", "Starter £99", "Keep £19 or Grow £39", "Own-brand book vouchers, author-night tickets"],
    ["Restaurant or deli", "Premium £199", "Grow £39", "Dinner for 2, corporate orders, review requests"]];
  let kind = 0, front = null;
  const chips = FITS.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = f[0]; b.addEventListener('click', () => dress(i)); $('fit-chips').appendChild(b); return b; });
  const shopName = () => $('fit-name').value.trim();
  const paint = () => { if (front) front.show(kind, shopName() || 'Your shop here'); };
  function dress(i) {
    kind = i; press(chips, i); const f = FITS[i], at = f[1].lastIndexOf(' ');
    $('fit-card').innerHTML = `<p class="fit-for">We’d suggest</p><p class="fit-pack">${esc(f[1].slice(0, at))} <b>${esc(f[1].slice(at + 1))}</b></p><dl><dt>Then, from February</dt><dd>${esc(f[2])} a month</dd><dt>What earns the most</dt><dd>${esc(f[3])}</dd></dl><a class="pay-btn gold" href="#book" data-plan="${esc(f[1])}">Book a demo</a>`;
    $('b-type').value = f[0]; paint();
  }
  $('fit-name').addEventListener('input', () => { paint(); if (!$('b-biz').dataset.own) { $('b-biz').value = shopName(); invite(); } });
  later('shop3d', (m, o) => { front = m.shop(o); paint(); });

  // ---- calendar doors ----
  const doors = all('.door');
  const next = doors.find((d) => new Date(d.dataset.at) > new Date()); if (next) next.parentElement.classList.add('next');
  function swing(d, on) { d.setAttribute('aria-expanded', String(on)); d.parentElement.classList.toggle('open', on); $(d.getAttribute('aria-controls')).inert = !on; $('all-doors').textContent = doors.every((x) => x.getAttribute('aria-expanded') === 'true') ? 'Close every door' : 'Open every door'; }
  doors.forEach((d, i) => d.addEventListener('click', () => { const on = d.getAttribute('aria-expanded') !== 'true'; swing(d, on); if (on) { FX.bell([587 + i * 60, 880 + i * 60]); cheer(d, 30); } }));
  $('all-doors').addEventListener('click', () => { const on = !doors.every((x) => x.getAttribute('aria-expanded') === 'true'); doors.forEach((d, i) => setTimeout(() => swing(d, on), FX.still ? 0 : i * 140)); });

  // ---- crackers and the list ----
  all('.pull').forEach((p) => p.querySelector('summary').addEventListener('click', () => { if (!p.open) { cheer(p.querySelector('summary'), 60); FX.bell([1047, 784]); } }));
  const ticks = all('#list input');
  $('list').addEventListener('change', () => { const n = ticks.filter((x) => x.checked).length; $('list-say').innerHTML = n === 5 ? 'All five. You’re ready to go live. <a href="#book">Book a demo</a>' : n ? `${n} of 5 ready. ${n > 2 ? 'Nearly there.' : 'Good start.'}` : 'Nothing ticked yet. We can help with all five.'; if (n === 5) cheer($('list'), 140); });
  $('list').addEventListener('submit', (e) => e.preventDefault());

  // ---- booking ----
  const form = $('book-form'); let wrap = null;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, long = (v) => new Date(`${v}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  let diary = [];
  const none = (t) => { $('days').innerHTML = `<p>${t}</p>`; };
  async function loadDiary() {
    const keep = val('day');
    try { diary = (await api('/api/slots')).days; } catch { none('We couldn’t load the diary. Please refresh the page.'); return; }
    if (!diary.length) { none('The diary is full. Please check back soon.'); return; }
    $('days').innerHTML = diary.map(({ day, times }) => { const d = new Date(`${day}T12:00`), full = times.every((t) => !t.free); return `<label><input type="radio" name="day" value="${day}"${day === keep ? ' checked' : ''}${full ? ' disabled' : ''} aria-label="${long(day)}${full ? ', fully booked' : ''}"><span><small>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-GB', { month: 'short' })}</small></span></label>`; }).join('');
    loadTimes();
  }
  const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`; };
  function loadTimes() { const d = diary.find((x) => x.day === val('day')) || diary[0], keep = val('time'); $('times').innerHTML = d.times.map(({ time, free }) => `<label><input type="radio" name="time" value="${time}"${time === keep && free ? ' checked' : ''}${free ? '' : ' disabled'} aria-label="${clock(time)}${free ? '' : ', taken'}"><span>${clock(time)}</span></label>`).join(''); }
  const val = (n) => (form.elements[n]?.value || '').trim();
  function invite() {
    $('i-biz').textContent = val('business') || 'Your business';
    $('i-when').textContent = val('day') ? `${long(val('day'))}${val('time') ? `, ${clock(val('time'))}` : ''}` : 'Pick a day and time';
    const done = [val('day') && val('time'), val('name'), val('business'), $('b-email').checkValidity() && val('email')].filter(Boolean).length;
    if (wrap && done !== invite.was) wrap.progress(done / 4); invite.was = done;
  }
  later('book3d', (m, o) => { wrap = m.bookingGift(o); invite.was = -1; invite(); });
  $('b-biz').addEventListener('input', (e) => { e.target.dataset.own = '1'; });
  form.addEventListener('input', (e) => { if (e.target.name === 'day') loadTimes(); invite(); if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); e.target.removeAttribute('aria-describedby'); } $('book-err').textContent = ''; });
  const FIX = { 'b-name': 'Add your name.', 'b-biz': 'Add your business name.', 'b-email': 'Enter a valid email address.' };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!val('day')) { $('book-err').textContent = 'Pick a day for your demo.'; $('days').querySelector('input:not(:disabled)')?.focus(); return; }
    if (!val('time')) { $('book-err').textContent = 'Pick a time for your demo.'; $('times').querySelector('input:not(:disabled)')?.focus(); return; }
    const bad = Object.keys(FIX).find((id) => !$(id).value.trim() || !$(id).checkValidity());
    if (bad) { $('book-err').textContent = FIX[bad]; $(bad).setAttribute('aria-invalid', 'true'); $(bad).setAttribute('aria-describedby', 'book-err'); $(bad).focus(); return; }
    const btn = $('book-btn'), data = Object.fromEntries(new FormData(form));
    btn.disabled = true; btn.textContent = 'Sending…'; $('book-err').textContent = '';
    try {
      const r = await api('/api/book', { method: 'POST', body: JSON.stringify(data) });
      $('booked-text').textContent = `Thank you, ${data.name}. Your demo is on ${long(data.day)} at ${clock(data.time)}, UK time. ${r.invited ? `We’ve sent an invite to ${data.email}. ` : ''}Your meeting link will be sent to ${data.email} within an hour.`;
      form.hidden = true; $('booked').hidden = false; $('booked').querySelector('h3').focus({ preventScroll: true }); $('book').scrollIntoView({ behavior: FX.still ? 'auto' : 'smooth' });
      $('invite').classList.add('sent'); if (wrap) wrap.open(); FX.bell([523, 659, 784, 1047]); cheer($('booked'), 160);
    } catch (err) { $('book-err').textContent = err.message; if (err.status === 409) { await loadDiary(); invite(); } }
    btn.disabled = false; btn.textContent = 'Book my demo';
  });
  dress(0); invite(); loadDiary();
})();
