require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const brand = require('./config/brand.json');
const store = require('./lib/store');
const { buildVoucherPdf } = require('./lib/pdf');
const mailer = require('./lib/mail');
const seasons = require('./lib/season');
const regions = require('./lib/region');

const PORT = process.env.PORT || 3001;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const OWNER_PIN = String(process.env.OWNER_PIN || '2580');
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const stripe = STRIPE_KEY ? require('stripe')(STRIPE_KEY) : null;
// demo = no Stripe keys (payment is simulated); test = Stripe test keys; live = real money
const MODE = stripe ? (STRIPE_KEY.startsWith('sk_live') ? 'live' : 'test') : 'demo';

store.seed(brand.codePrefix, brand.validityMonths);

const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');

// ---------- helpers ----------
function httpErr(status, message) {
  const e = new Error(message);
  e.status = status;
  e.expose = true;
  return e;
}
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SPEND = brand.spendLine || 'To spend on anything you like';
const { money } = regions;
const fmtDate = (iso, region) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: regions.brandFor(brand, region).timeZone });

function cleanInput(b = {}) {
  const to = clean(b.to, 40);
  const from = clean(b.from, 40);
  const msg = clean(b.msg, 140);
  const email = clean(b.email, 120).toLowerCase();
  const sendTo = b.sendTo === 'them' ? 'them' : 'me';
  const recipientEmail = clean(b.recipientEmail, 120).toLowerCase();
  if (!to) throw httpErr(400, "Add the name of the person you're buying for.");
  if (!EMAIL.test(email)) throw httpErr(400, 'Enter a valid email address for your receipt.');
  if (sendTo === 'them' && !EMAIL.test(recipientEmail)) throw httpErr(400, "Enter the recipient's email, or choose to send it to yourself.");
  return { to, from, msg, email, sendTo, recipientEmail: sendTo === 'them' ? recipientEmail : '' };
}

// Prices always come from brand.json on the server, never from the browser.
function resolveSelection(sel, season, brand) {
  if (!sel || typeof sel !== 'object') throw httpErr(400, 'Choose a voucher first.');
  if (sel.type === 'amount') {
    const v = Number(sel.value);
    if (!Number.isInteger(v) || v < brand.customMin || v > brand.customMax) {
      throw httpErr(400, `Choose an amount between ${money(brand.customMin, brand.region)} and ${money(brand.customMax, brand.region)}.`);
    }
    const offer = seasons.offers(brand, season, MODE === 'live').find((o) => o.value === v);
    return { value: v, price: offer ? offer.price : v, item: `${money(v, brand.region)} voucher`, line: SPEND };
  }
  if (sel.type === 'treatment') {
    const t = (brand.treatments || []).find((x) => x.id === sel.id);
    if (!t) throw httpErr(400, 'That gift is no longer available.');
    return { value: t.price, price: t.price, item: t.name, line: t.name };
  }
  throw httpErr(400, 'Choose a voucher first.');
}

const seasonFor = (b, preview) => seasons.current(b, preview, MODE !== 'live');
const brandOf = (region) => regions.brandFor(brand, regions.pick(brand, region));

function statusOf(o) {
  if (o.redeemedAt) return 'redeemed';
  if (new Date(o.expiresAt) < new Date()) return 'expired';
  return 'active';
}

const publicOrder = (o) => ({
  code: o.code, region: regions.pick(brand, o.region), value: o.value, item: o.item, line: o.line, to: o.to, from: o.from, msg: o.msg,
  issuedAt: o.issuedAt, expiresAt: o.expiresAt, status: statusOf(o), mode: o.mode, season: o.season,
  emailedTo: o.emailedTo, emailStatus: o.emailStatus,
  pdfUrl: `/v/${o.code}/pdf`, voucherUrl: `/v/${o.code}`,
});
const ownerOrder = (o) => ({ ...publicOrder(o), paid: o.paid ?? o.value, buyerEmail: o.buyerEmail, redeemedAt: o.redeemedAt });

function normCode(c) {
  const p = brand.codePrefix.toUpperCase();
  const strip = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const raw = strip(c);
  // vouchers sold under an earlier code prefix still work
  const known = raw && store.all().find((o) => strip(o.code) === raw || (raw.length === 8 && strip(o.code).endsWith(raw)));
  if (known) return known.code;
  if (raw.startsWith(p) && raw.length === p.length + 8) return `${p}-${raw.slice(p.length, p.length + 4)}-${raw.slice(p.length + 4)}`;
  if (raw.length === 8) return `${p}-${raw.slice(0, 4)}-${raw.slice(4)}`;
  return raw;
}

function sessionToOrderInput(s) {
  const m = s.metadata || {};
  return {
    sessionId: s.id,
    mode: s.livemode ? 'live' : 'test',
    // a sale voucher is worth more than was paid for it, so its value travels in the metadata
    value: Number(m.value) > 0 ? Number(m.value) : Math.round(s.amount_total) / 100,
    paid: Math.round(s.amount_total) / 100,
    season: m.season || '',
    region: regions.pick(brand, m.region),
    item: m.item || 'Gift voucher',
    line: m.line || SPEND,
    to: m.to || '', from: m.from || '', msg: m.msg || '',
    email: (s.customer_details && s.customer_details.email) || s.customer_email || '',
    sendTo: m.sendTo === 'them' ? 'them' : 'me',
    recipientEmail: m.recipientEmail || '',
  };
}

// ---------- live updates for the owner dashboard (Server-Sent Events) ----------
const streams = new Set();
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of streams) res.write(msg);
}
setInterval(() => { for (const res of streams) res.write(': ping\n\n'); }, 25000).unref();

// ---------- fulfilment: create code, PDF, email. Runs once per payment. ----------
const inflight = new Map();
function fulfil(input) {
  const existing = store.findBySession(input.sessionId);
  if (existing) return Promise.resolve(existing);
  if (inflight.has(input.sessionId)) return inflight.get(input.sessionId);

  const job = (async () => {
    const issued = new Date();
    const expires = new Date(issued);
    expires.setMonth(expires.getMonth() + (brand.validityMonths || 12));
    const deliverTo = input.sendTo === 'them' && input.recipientEmail ? input.recipientEmail : input.email;
    const order = {
      code: store.newCode(brand.codePrefix),
      sessionId: input.sessionId,
      mode: input.mode,
      value: input.value, paid: input.paid ?? input.value, region: regions.pick(brand, input.region), season: input.season || '', item: input.item, line: input.line,
      to: input.to, from: input.from, msg: input.msg,
      buyerEmail: input.email, sendTo: input.sendTo, recipientEmail: input.recipientEmail,
      emailedTo: deliverTo,
      issuedAt: issued.toISOString(), expiresAt: expires.toISOString(),
      redeemedAt: null, emailStatus: 'pending',
    };
    store.add(order);
    try {
      const pdf = await buildVoucherPdf(order, brandOf(order.region), BASE_URL);
      const cc = input.sendTo === 'them' && input.email && input.email !== deliverTo ? input.email : undefined;
      const r = await mailer.sendVoucher({ order, brand: brandOf(order.region), pdf, to: deliverTo, cc, baseUrl: BASE_URL });
      order.emailStatus = r.sent ? 'sent' : 'not_configured';
    } catch (e) {
      console.error('Voucher email failed:', e.message);
      order.emailStatus = 'failed';
    }
    store.update(order);
    broadcast('sale', ownerOrder(order));
    console.log(`Voucher ${order.code} issued: ${money(order.value, order.region)} for ${order.to} (${order.mode}, email ${order.emailStatus})`);
    return order;
  })().finally(() => inflight.delete(input.sessionId));

  inflight.set(input.sessionId, job);
  return job;
}

// ---------- Stripe webhook (needs the raw body, so it goes before express.json) ----------
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(400).send('Webhook not configured');
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return res.status(400).send(`Webhook signature check failed: ${e.message}`);
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object;
    if (s.payment_status === 'paid') {
      try {
        await fulfil(sessionToOrderInput(s));
      } catch (e) {
        console.error('Webhook fulfilment failed:', e);
        return res.status(500).end();
      }
    }
  }
  res.json({ received: true });
});

app.use(express.json({ limit: '20kb' }));

// ---------- public API ----------
app.get('/healthz', (req, res) => res.json({ ok: true }));

app.get('/api/config', (req, res) => {
  const brand = brandOf(req.query.region);
  res.json({
    region: brand.region,
    mode: MODE,
    ...seasons.info(brand, seasonFor(brand, req.query.season), MODE === 'live'),
    emailConfigured: mailer.isConfigured(),
    brand: {
      name: brand.name, initial: brand.initial, tagline: brand.tagline, pdfTagline: brand.pdfTagline,
      headline: brand.headline, intro: brand.intro, seasonText: brand.seasonText || {}, phone: brand.phone, website: brand.website,
      colors: brand.colors, amounts: brand.amounts, customMin: brand.customMin, customMax: brand.customMax,
      treatments: brand.treatments || [], treatmentsLabel: brand.treatmentsLabel || 'Something special', spendLine: SPEND, validityMonths: brand.validityMonths, codePrefix: brand.codePrefix,
    },
  });
});

app.post('/api/checkout', async (req, res, next) => {
  try {
    const input = cleanInput(req.body);
    const region = regions.pick(brand, req.body.region), local = brandOf(region);
    const season = seasonFor(local, req.body.season);
    const sel = resolveSelection(req.body.selection, season, local);
    // the sale may have started or ended while the page was open: never charge a price the customer didn't see
    if (req.body.price !== undefined && Number(req.body.price) !== sel.price) throw httpErr(409, 'The price has changed since you opened this page. Refresh to see the new price.');
    if (MODE === 'demo') {
      const order = await fulfil({ ...input, ...sel, paid: sel.price, season, region, sessionId: 'demo_' + crypto.randomUUID(), mode: 'demo' });
      return res.json({ demo: true, sessionId: order.sessionId });
    }
    const back = MODE !== 'live' && seasons.SEASONS.includes(req.body.season) ? `&season=${req.body.season}&region=${region}` : `&region=${region}`; // keep a theme preview
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: local.currency,
          unit_amount: Math.round(sel.price * 100),
          product_data: { name: `${brand.name} gift voucher: ${sel.item}`, description: `For ${input.to}. Emailed instantly as a PDF.` },
        },
      }],
      customer_email: input.email,
      metadata: {
        to: input.to, from: input.from, msg: input.msg, sendTo: input.sendTo,
        recipientEmail: input.recipientEmail, item: sel.item, line: sel.line,
        value: String(sel.value), season, region,
      },
      success_url: `${BASE_URL}/?session_id={CHECKOUT_SESSION_ID}${back}`,
      cancel_url: `${BASE_URL}/?cancelled=1${back}`,
    });
    res.json({ url: session.url });
  } catch (e) {
    next(e);
  }
});

// Called by the success page. Confirms payment with Stripe and fulfils if the webhook hasn't already.
app.get('/api/order', async (req, res, next) => {
  try {
    const id = String(req.query.session_id || '').slice(0, 200);
    let order = store.findBySession(id);
    if (!order && stripe && id.startsWith('cs_')) {
      const s = await stripe.checkout.sessions.retrieve(id);
      if (s.payment_status !== 'paid') return res.status(402).json({ error: 'Payment has not completed yet.' });
      order = await fulfil(sessionToOrderInput(s));
    } else if (order && inflight.has(id)) {
      order = await inflight.get(id);
    }
    if (!order) return res.status(404).json({ error: 'We could not find that order.' });
    res.json(publicOrder(order));
  } catch (e) {
    next(e);
  }
});

app.get('/api/voucher/:code', (req, res) => {
  const o = store.findByCode(normCode(req.params.code));
  if (!o) return res.status(404).json({ error: 'No voucher found with that code.' });
  res.json(publicOrder(o));
});

app.get('/v/:code/pdf', async (req, res, next) => {
  try {
    const o = store.findByCode(normCode(req.params.code));
    if (!o) return res.status(404).send('Voucher not found');
    const pdf = await buildVoucherPdf(o, brandOf(o.region), BASE_URL);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="voucher-${o.code}.pdf"` });
    res.send(pdf);
  } catch (e) {
    next(e);
  }
});

app.get('/v/:code/qr.png', async (req, res, next) => {
  try {
    const code = normCode(req.params.code);
    if (!store.findByCode(code)) return res.status(404).end();
    const png = await QRCode.toBuffer(`${BASE_URL}/v/${code}`, {
      margin: 1, width: 240, color: { dark: brand.colors.voucherBg, light: brand.colors.cream },
    });
    res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    res.send(png);
  } catch (e) {
    next(e);
  }
});

app.get('/v/:code', (req, res) => res.sendFile(path.join(__dirname, 'public', 'voucher.html')));

// ---------- owner API (PIN protected) ----------
function ownerAuth(req, res, next) {
  const pin = String(req.get('x-owner-pin') || req.query.pin || '');
  const a = crypto.createHash('sha256').update(pin).digest();
  const b = crypto.createHash('sha256').update(OWNER_PIN).digest();
  if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'Wrong PIN.' });
  next();
}

app.get('/api/owner/sales', ownerAuth, (req, res) => res.json({ sales: store.all().map(ownerOrder) }));

app.post('/api/owner/redeem', ownerAuth, (req, res) => {
  const code = normCode(req.body && req.body.code);
  if (!code) return res.status(400).json({ ok: false, error: 'Type a voucher code first.' });
  const o = store.findByCode(code);
  if (!o) return res.status(404).json({ ok: false, error: `No voucher found with code ${code}. Check it's typed correctly.` });
  if (o.redeemedAt) {
    return res.status(409).json({ ok: false, error: `${code} was already redeemed on ${fmtDate(o.redeemedAt, o.region)}. Don't accept it again.`, order: ownerOrder(o) });
  }
  if (new Date(o.expiresAt) < new Date()) {
    return res.status(410).json({ ok: false, error: `${code} expired on ${fmtDate(o.expiresAt, o.region)}.`, order: ownerOrder(o) });
  }
  o.redeemedAt = new Date().toISOString();
  store.update(o);
  broadcast('redeemed', ownerOrder(o));
  res.json({ ok: true, order: ownerOrder(o) });
});

app.get('/api/owner/stream', ownerAuth, (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  streams.add(res);
  req.on('close', () => streams.delete(res));
});

// ---------- pages ----------
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

app.use((err, req, res, next) => {
  if (!err.expose) console.error(err);
  const status = err.status || (err.type === 'StripeInvalidRequestError' ? 400 : 500);
  res.status(status).json({ error: err.expose ? err.message : 'Something went wrong on our side. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`Gift vouchers for ${brand.name} running at ${BASE_URL}`);
  console.log(`Payments: ${MODE === 'demo' ? 'DEMO (simulated, add Stripe keys for real checkout)' : `Stripe ${MODE} mode`}`);
  console.log(`Email: ${mailer.isConfigured() ? 'SMTP configured' : 'not configured (vouchers still created, add SMTP settings to send emails)'}`);
  console.log(`Owner dashboard: ${BASE_URL}/owner  (PIN ${OWNER_PIN === '2580' ? '2580, change OWNER_PIN before going live' : 'set'})`);
});
