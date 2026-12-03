(function () {
  'use strict';
  const { esc, money, money2, fmtDate, applyBrand, countTo, api } = window.AIR;
  const $ = (id) => document.getElementById(id);
  let pin = '';
  let sales = [];
  let es = null;
  let brand = null, storage = true;

  function savePin(p) { try { sessionStorage.setItem('airOwnerPin', p); } catch { /* ignore */ } }
  function loadPin() { try { return sessionStorage.getItem('airOwnerPin') || ''; } catch { return ''; } }

  const authed = (url, opts = {}) => api(url, { ...opts, headers: { 'x-owner-pin': pin, ...(opts.headers || {}) } });

  function row(s, isNew) {
    const sample = s.mode === 'sample' ? '<span class="tag">sample</span>' : s.mode === 'test' ? '<span class="tag">test</span>' : s.mode === 'demo' ? '<span class="tag">demo</span>' : '';
    const action = s.status === 'active' ? `<button class="btn small" data-redeem="${esc(s.code)}">Redeem</button>` : '';
    const label = { active: 'Active', redeemed: 'Redeemed', expired: 'Expired' }[s.status];
    return `<tr class="${isNew ? 'new' : ''}" data-code="${esc(s.code)}">
<td class="code"><a href="/v/${encodeURIComponent(s.ref || s.code)}" target="_blank" rel="noopener">${esc(s.code)}</a>${sample}</td>
<td>${fmtDate(s.issuedAt)}</td><td>${esc(s.item)}</td><td class="num">${money2(s.value, s.region)}${s.paid < s.value ? `<span class="tag">paid ${money2(s.paid, s.region)}</span>` : ''}</td>
<td>${esc(s.to)}</td><td>${esc(s.from || '')}</td><td>${esc(s.emailedTo || '')}</td>
<td><span class="pill ${s.status}">${label}</span></td><td>${action}</td></tr>`;
  }

  let filter = 'all';
  function renderTable(newCode) {
    const q = $('search').value.trim().toLowerCase();
    const hit = (s) => [s.code, s.to, s.from, s.item, s.emailedTo].join(' ').toLowerCase().includes(q);
    const shown = sales.filter((s) => (filter === 'all' || s.status === filter) && hit(s));
    $('tbody').innerHTML = shown.map((s) => row(s, s.code === newCode)).join('') ||
      `<tr><td colspan="9" class="empty">${sales.length ? 'No vouchers match. Try another search or filter.' : 'No sales yet. The first one will appear here.'}</td></tr>`;
    $('filters').innerHTML = [['all', 'All'], ['active', 'Active'], ['redeemed', 'Redeemed'], ['expired', 'Expired']].map(([k, l]) =>
      `<button type="button" class="chip" data-f="${k}" aria-pressed="${filter === k}">${l} ${k === 'all' ? sales.length : sales.filter((s) => s.status === k).length}</button>`).join('');
  }

  function renderStats(flash) {
    // pounds and rupees are never added together
    const total = { uk: 0, mu: 0 }, out = { uk: 0, mu: 0 };
    sales.forEach((s) => { const r = s.region === 'mu' ? 'mu' : 'uk'; total[r] += s.paid; if (s.status === 'active') out[r] += s.value; });
    const both = (t) => (v) => money2(v, 'uk') + (t.mu ? ` + ${money2(t.mu, 'mu')}` : '');
    countTo($('st-count'), sales.length, (v) => String(Math.round(v)));
    countTo($('st-total'), total.uk, both(total));
    countTo($('st-out'), out.uk, both(out));
    if (flash) ['stat-count', 'stat-total', 'stat-out'].forEach((id) => { const el = $(id); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); });
  }

  function toast(s) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<div class="amt">${esc(money(s.value, s.region))}</div><div><b>New voucher sold</b><small>${esc(s.item)} for ${esc(s.to)}</small></div>`;
    $('toasts').appendChild(t);
    window.FX.confetti(t, document.body, 90);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, 5000);
  }

  function upsert(s) {
    const i = sales.findIndex((x) => x.code === s.code);
    if (i >= 0) sales[i] = s; else sales.unshift(s);
  }

  // live updates. The PIN goes in a header, never in the web address (addresses end up in logs).
  async function connect() {
    if (!storage) { // demo without storage: sales made in this browser arrive from its other tabs
      window.addEventListener('storage', (e) => {
        if (e.key !== window.AIR.demoSales.KEY) return;
        const before = sales, had = before.map((x) => x.code);
        sales = window.AIR.demoSales.merge(before);
        const fresh = sales.find((x) => !had.includes(x.code));
        renderTable(fresh && fresh.code); renderStats(Boolean(fresh)); if (fresh) toast(fresh);
      });
      return;
    }
    if (es) es.abort();
    const mine = es = new AbortController();
    const on = {
      sale: (s) => { upsert(s); renderTable(s.code); renderStats(true); toast(s); },
      redeemed: (s) => { upsert(s); renderTable(); renderStats(false); },
    };
    for (let first = true; !mine.signal.aborted; first = false) {
      try {
        const res = await fetch('/api/owner/stream', { headers: { 'x-owner-pin': pin }, signal: mine.signal });
        if (res.status === 401 || res.status === 503) break;
        if (!res.ok) throw new Error();
        $('live').classList.remove('off'); $('live-text').textContent = 'Live';
        if (!first) { sales = (await authed('/api/owner/sales')).sales; renderTable(); renderStats(false); } // anything missed
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        for (let buf = ''; ;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          const parts = buf.split('\n\n'); buf = parts.pop();
          for (const p of parts) {
            const ev = /^event: (.+)$/m.exec(p), data = /^data: (.+)$/m.exec(p);
            if (ev && data && on[ev[1]]) on[ev[1]](JSON.parse(data[1]));
          }
        }
      } catch { /* try again below */ }
      if (mine.signal.aborted) return;
      $('live').classList.add('off'); $('live-text').textContent = 'Reconnecting…';
      await new Promise((r) => setTimeout(r, 3000));
    }
    $('live').classList.add('off'); $('live-text').textContent = 'Sign in again';
  }

  async function redeem(code) {
    const m = $('rmsg');
    m.className = 'redeem-msg';
    m.textContent = 'Checking…';
    try {
      const plain = (x) => x.toUpperCase().replace(/[^A-Z0-9]/g, ''), mine = !storage && sales.find((x) => x.code === code || plain(x.code) === plain(code) || plain(x.code).slice(-8) === plain(code));
      if (mine && mine.status === 'redeemed') throw new Error(`${mine.code} was already redeemed. Don't accept it again.`);
      const r = await authed('/api/owner/redeem', { method: 'POST', body: JSON.stringify({ code: mine ? mine.ref : code }) });
      if (!storage) window.AIR.demoSales.put(r.order);
      upsert(r.order); renderTable(); renderStats(false);
      m.className = 'redeem-msg ok';
      m.textContent = `✓ Valid. ${money2(r.order.value, r.order.region)} (${r.order.item}) for ${r.order.to}. Now marked as redeemed.`;
      $('rcode').value = '';
    } catch (e) {
      m.className = 'redeem-msg bad';
      m.textContent = e.message;
    }
  }

  async function openDash() {
    const data = await authed('/api/owner/sales');
    sales = storage ? data.sales : window.AIR.demoSales.merge(data.sales);
    $('gate').hidden = true;
    $('dash').hidden = false;
    renderTable(); renderStats(false); connect();
  }

  async function init() {
    try {
      const cfg = await window.AIR.loadConfig();
      brand = cfg.brand; storage = cfg.storage !== false;
      applyBrand(brand);
      document.title = `${brand.name} Voucher Dashboard`;
      $('brand-name').textContent = brand.name;
      $('gate-logo').textContent = brand.initial || brand.name.charAt(0);
      $('gate-title').textContent = `${brand.name} dashboard`;
      $('rcode').placeholder = `${brand.codePrefix}-XXXX-XXXX`;
    } catch { /* still usable */ }

    $('gate-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      pin = $('pin').value.trim();
      try { await openDash(); savePin(pin); }
      catch (err) { $('gate-err').textContent = err.status === 401 ? 'Wrong PIN. Try again.' : err.message; }
    });
    $('rbtn').addEventListener('click', () => redeem($('rcode').value));
    $('rcode').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); redeem($('rcode').value); } });
    $('tbody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-redeem]');
      if (!b) return;
      if (b.classList.contains('armed')) { redeem(b.dataset.redeem); return; }
      b.classList.add('armed'); b.textContent = 'Confirm?'; // redeeming can't be undone, so ask for a second click
      setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Redeem'; }, 4000);
    });

    $('search').addEventListener('input', () => renderTable());
    $('filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      filter = b.dataset.f; renderTable();
      $('filters').querySelector(`[data-f="${filter}"]`).focus();
    });

    const saved = loadPin();
    if (saved) { pin = saved; try { await openDash(); } catch { pin = ''; } }
    if (!pin) $('pin').focus();
  }

  init();
})();
