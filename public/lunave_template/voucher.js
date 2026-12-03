(function () {
  'use strict';
  const { esc, money2, fmtDate, applyBrand, cardHTML, api } = window.AIR;
  const $ = (id) => document.getElementById(id);
  const code = decodeURIComponent(location.pathname.split('/')[3] || '');

  function showStatus(o) {
    const text = {
      active: `✓ Valid. ${money2(o.value, o.region)} available until ${fmtDate(o.expiresAt)}.`,
      redeemed: 'This gift card has already been used.',
      expired: `This gift card expired on ${fmtDate(o.expiresAt)}.`,
    }[o.status];
    $('status').innerHTML = `<div class="status-banner ${o.status}">${esc(text)}</div>`;
    $('staff').hidden = o.status !== 'active';
  }

  async function init() {
    let cfg;
    try { window.AIR.setRegion((await api(`/lunave_template/api/voucher/${encodeURIComponent(code)}`)).region); } catch { /* shown below */ }
    try { cfg = await window.AIR.loadConfig(true); } catch { return; }
    const brand = cfg.brand;
    applyBrand(brand);
    document.title = `${brand.name} Gift Card`;
    $('brand-name').textContent = brand.name;
    try {
      const o = await api(`/lunave_template/api/voucher/${encodeURIComponent(code)}`);
      const used = cfg.storage === false && window.AIR.demoSales.all().find((x) => x.code === o.code && x.status === 'redeemed');
      if (used) o.status = 'redeemed';
      $('card').innerHTML = cardHTML(brand, o);
      $('pdf').href = o.pdfUrl;
      $('actions').hidden = false;
      showStatus(o);
      if (o.status === 'active') setTimeout(() => window.FX.confetti($('card'), document.body, 80), 500);
      $('rbtn').addEventListener('click', async () => {
        const m = $('rmsg');
        m.className = 'redeem-msg';
        m.textContent = 'Checking…';
        try {
          const r = await api('/lunave_template/api/owner/redeem', { method: 'POST', headers: { 'x-owner-pin': $('pin').value.trim() }, body: JSON.stringify({ code: o.ref }) });
          if (cfg.storage === false) window.AIR.demoSales.put(r.order);
          m.className = 'redeem-msg ok';
          m.textContent = `Redeemed. ${money2(r.order.value, r.order.region)} (${r.order.item}) for ${r.order.to}.`;
          showStatus(r.order);
          $('staff').hidden = false;
        } catch (e) {
          m.className = 'redeem-msg bad';
          m.textContent = e.status === 401 ? 'Wrong PIN.' : e.message;
        }
      });
    } catch (e) {
      $('status').innerHTML = `<div class="status-banner expired">${esc(e.message)}</div>`;
    }
  }
  init();
})();
