(function () {
  'use strict';
  const { esc, fmtDate, api } = window.AIR, $ = (id) => document.getElementById(id);
  $('f').addEventListener('submit', async (e) => {
    e.preventDefault(); $('err').textContent = '';
    try {
      const { bookings } = await api('/api/bookings', { headers: { 'x-password': $('pw').value } });
      $('f').hidden = true; $('list').hidden = false;
      $('rows').innerHTML = bookings.map((b) => `<tr><td>${fmtDate(b.at)}</td><td>${fmtDate(b.day)}, ${esc(b.time)}</td><td><b>${esc(b.business)}</b><br>${esc(b.name)}<br>${esc(b.type)}</td><td><a href="mailto:${esc(b.email)}">${esc(b.email)}</a><br>${esc(b.phone)}</td><td>${esc(b.plan || 'Not sure yet')}</td><td>${esc(b.note)}</td><td>You: ${esc(b.emailToYou || 'waiting')}<br>Guest: ${esc(b.inviteToGuest || 'waiting')}</td></tr>`).join('') || '<tr><td colspan="7">No bookings yet.</td></tr>';
    } catch (err) { $('err').textContent = err.message; }
  });
})();
