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
    host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS },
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
  const link = `${baseUrl}/v/${order.code}`;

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

module.exports = { sendVoucher, isConfigured };
