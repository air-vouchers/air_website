// Sends the voucher email with the PDF attached, using any SMTP account (e.g. Gmail with an app password).
const nodemailer = require('nodemailer');

let transport = null;
function getTransport() {
  if (transport !== null) return transport;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    transport = false;
    return transport;
  }
  const port = Number(SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
  return transport;
}

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { money } = require('./region');
const slug = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function isConfigured() {
  return Boolean(getTransport());
}

async function sendVoucher({ order, brand, pdf, to, cc, baseUrl }) {
  const t = getTransport();
  if (!t) return { sent: false };
  const c = brand.colors;
  const gift = order.sendTo === 'them';
  const fromName = order.from || 'Someone';
  const subject = gift
    ? `${fromName} sent you a ${brand.name} gift voucher`
    : `Your ${brand.name} gift voucher for ${order.to}`;
  const greeting = gift ? `Hi ${esc(order.to)},` : 'Hi there,';
  const lead = gift
    ? `You've been sent a <b>${money(order.value, order.region)}</b> gift voucher for ${esc(brand.name)}.`
    : `Thanks for your order. Your <b>${money(order.value, order.region)}</b> voucher for ${esc(order.to)} is attached, ready to print or forward.`;
  const contact = [brand.phone, brand.website].filter(Boolean).join(' or ');
  const useIt = `Quote your code when you order or book, or show the voucher when you visit.${contact ? ` Contact: ${contact}.` : ''}`;
  const link = `${baseUrl}/v/${order.ref || order.code}`;

  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f4f5f1;font-family:Arial,Helvetica,sans-serif;color:#1b2a24">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${c.voucherBg};padding:26px 28px;color:${c.cream}">
<div style="font-family:Georgia,serif;font-size:26px">${esc(brand.name)}</div>
<div style="font-size:11px;letter-spacing:2px;color:${c.gold};margin-top:4px">GIFT VOUCHER</div>
<div style="font-family:Georgia,serif;font-size:52px;color:${c.amount};margin-top:18px">${money(order.value, order.region)}</div>
<div style="font-size:14px;color:${c.soft}">${esc(order.line)}</div>
</td></tr>
<tr><td style="padding:24px 28px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">${greeting}</p>
<p style="margin:0 0 12px">${lead}</p>
${order.msg ? `<p style="margin:0 0 12px;font-style:italic;color:#5d6b64">"${esc(order.msg)}"${order.from ? `<br>${esc(order.from)}` : ''}</p>` : ''}
<div style="background:#f4f5f1;border-radius:10px;padding:14px 16px;margin:16px 0">
<div style="font-size:11px;letter-spacing:1.5px;color:#5d6b64">VOUCHER CODE</div>
<div style="font-family:'Courier New',monospace;font-size:22px;font-weight:bold;letter-spacing:2px">${esc(order.code)}</div>
</div>
<p style="margin:0 0 12px">${esc(useIt)}</p>
<p style="margin:0"><a href="${link}" style="color:${c.accent};font-weight:bold">View your voucher online</a></p>
</td></tr>
<tr><td style="padding:14px 28px 22px;font-size:11px;color:#8a958f">${esc(brand.terms)}</td></tr>
</table></td></tr></table></body></html>`;

  const text = `${gift ? `Hi ${order.to},` : 'Hi there,'}

${gift ? `You've been sent a ${money(order.value, order.region)} gift voucher for ${brand.name}.` : `Your ${money(order.value, order.region)} voucher for ${order.to} is attached.`}
Voucher code: ${order.code}
${useIt}
View online: ${link}`;

  await t.sendMail({
    from: process.env.MAIL_FROM || `${brand.name} <${process.env.SMTP_USER}>`,
    to,
    cc: cc || undefined,
    replyTo: brand.email || undefined,
    subject,
    html,
    text,
    attachments: [{ filename: `${slug(brand.name)}-voucher-${order.code}.pdf`, content: pdf, contentType: 'application/pdf' }],
  });
  return { sent: true };
}

// ---------- demo bookings ----------
const when = (b) => new Date(b.start).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(/ at /, ', ');
const inbox = () => process.env.BOOKINGS_EMAIL || process.env.SMTP_USER;
const sender = () => { const m = /<([^>]+)>/.exec(process.env.MAIL_FROM || ''); return m ? m[1] : process.env.MAIL_FROM || process.env.SMTP_USER; };
const fromLine = () => ({ name: 'A.I.R Development Consultancy', address: sender() });

function ics(b, minutes, method) {
  const t = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, ''), text = (s) => String(s).replace(/[\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n'), param = (s) => String(s).replace(/["\r\n]/g, "'");
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AIR Development Consultancy//Bookings//EN', 'CALSCALE:GREGORIAN', `METHOD:${method}`, 'BEGIN:VEVENT', `UID:${b.id}@air-bookings`, 'SEQUENCE:0', `DTSTAMP:${t(b.at)}`, `DTSTART:${t(b.start)}`, `DTEND:${t(new Date(b.start).getTime() + minutes * 6e4)}`, `SUMMARY:${text(`A.I.R gift voucher demo: ${b.business}`)}`, `DESCRIPTION:${text('Your meeting link will be sent to you within an hour of booking.')}`, 'LOCATION:Online', 'STATUS:CONFIRMED', `ORGANIZER;CN="A.I.R Development Consultancy":mailto:${sender()}`, `ATTENDEE;CN="${param(b.name)}";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${b.email}`, 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:A.I.R demo', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  const fold = (l) => { const out = []; let cur = ''; for (const ch of l) { if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = ' '; } cur += ch; } return [...out, cur].join('\r\n'); };
  return lines.map(fold).join('\r\n') + '\r\n';
}

// To you: who booked, with the event ready to add to your calendar.
async function sendLead(b, minutes) {
  const t = getTransport();
  if (!t) return { sent: false };
  const rows = [['When', `${when(b)} (UK time)`], ['Name', b.name], ['Business', b.business], ['Type', b.type], ['Email', b.email], ['Phone', b.phone], ['Interested in', b.plan], ['Note', b.note]].filter((r) => r[1]);
  await t.sendMail({ from: fromLine(), to: inbox(), replyTo: b.email, subject: `New demo booking: ${b.business}, ${when(b)}`, text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nThey have been told their meeting link will arrive within an hour. Reply to this email to send it.`, attachments: [{ filename: 'demo.ics', content: ics(b, minutes, 'PUBLISH'), contentType: 'text/calendar; method=PUBLISH; charset=utf-8' }] });
  return { sent: true };
}

// To the guest: a calendar invite, and what happens next.
async function sendInvite(b, minutes) {
  const t = getTransport();
  if (!t) return { sent: false };
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f4f1e8;font-family:Arial,Helvetica,sans-serif;color:#1b2a24"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:26px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fffaf0;border-radius:16px;overflow:hidden">
<tr><td style="background:#1f3d33;padding:34px 32px;color:#f3efe6;text-align:center"><div style="font-size:15px;color:#e6c98c">A.I.R's Festive Special</div><div style="font-family:Georgia,serif;font-size:34px;line-height:1.15;margin-top:10px;color:#f6e2b8">You're invited</div><div style="font-size:16px;margin-top:10px">A demo for ${esc(b.business)}</div></td></tr>
<tr><td style="padding:30px 32px;font-size:16px;line-height:1.6"><p style="margin:0 0 14px">Hi ${esc(b.name)},</p><p style="margin:0 0 18px">Thank you for booking. Your demo is set for:</p>
<div style="background:#f1e7d2;border-radius:12px;padding:18px 20px;margin:0 0 18px"><div style="font-family:Georgia,serif;font-size:22px;line-height:1.3;color:#8a1a2d">${esc(when(b))}</div><div style="margin-top:4px">UK time, online, ${minutes} minutes</div></div>
<p style="margin:0 0 14px"><b>Your meeting link will be sent to you within an hour.</b></p><p style="margin:0 0 14px">Open the attached invite to add the demo to your calendar. If you need a different time, just reply to this email.</p><p style="margin:0">See you soon,<br>A.I.R Development Consultancy</p></td></tr></table></td></tr></table></body></html>`;
  const text = `Hi ${b.name},\n\nThank you for booking. Your demo for ${b.business} is set for:\n\n${when(b)} (UK time), online, ${minutes} minutes.\n\nYour meeting link will be sent to you within an hour.\n\nOpen the attached invite to add it to your calendar. If you need a different time, just reply to this email.\n\nSee you soon,\nA.I.R Development Consultancy`;
  await t.sendMail({ from: fromLine(), to: b.email, replyTo: inbox(), subject: `Your A.I.R demo: ${when(b)}`, html, text, icalEvent: { method: 'REQUEST', filename: 'invite.ics', content: ics(b, minutes, 'REQUEST') } });
  return { sent: true };
}

module.exports = { sendLead, sendInvite, sendVoucher, isConfigured };
