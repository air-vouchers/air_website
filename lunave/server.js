// Lunavé Clinic preview, shown at /lunave_template. No payments, no emails, nothing saved.
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const brand = require('./config/brand.json');
const allBrand = brand;
const store = require('./lib/store');
const { buildVoucherPdf } = require('./lib/pdf');
const mailer = require('./lib/mail');
const seasons = require('./lib/season');
const regions = require('./lib/region');
const guard = require('./lib/guard');
const owner = require('./lib/owner');
const ticket = require('./lib/ticket');
const { STATELESS } = ticket; // Vercel: nothing can be saved

const PORT = process.env.PORT || 3001;
const BASE_URL = ((STATELESS && /localhost/.test(process.env.BASE_URL || '') ? '' : process.env.BASE_URL) || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : `http://localhost:${PORT}`)).replace(/\/$/, '') + '/lunave_template';
const OWNER_PIN = crypto.randomBytes(16).toString('hex');
// real payments need storage, so without it the site always stays a demo
const STRIPE_KEY = STATELESS ? '' : process.env.STRIPE_SECRET_KEY || '';
const stripe = STRIPE_KEY ? require('stripe')(STRIPE_KEY) : null;
// demo = no Stripe keys (payment is simulated); test = Stripe test keys; live = real money
const MODE = stripe ? (STRIPE_KEY.startsWith('sk_live') ? 'live' : 'test') : 'demo';

const HTTPS = BASE_URL.startsWith('https://');
// on the internet (Render, live payments or a https address): weak PINs are refused
const PUBLIC = Boolean(process.env.RENDER || process.env.VERCEL) || process.env.NODE_ENV === 'production' || MODE === 'live' || HTTPS;
const PIN_OK = !PUBLIC || (OWNER_PIN.length >= 8 && new Set(OWNER_PIN).size >= 4);

store.seed(brand.codePrefix, brand.validityMonths);

const app = express();
// how many proxies sit in front (Render: 1). Zero on your own computer, so visitors cannot fake their address.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? (PUBLIC ? 1 : 0)));
app.set('query parser', 'simple');
app.disable('x-powered-by');
app.use(guard.headers(HTTPS));
app.use((req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); }); // a private preview: remove this line when the clinic goes live

// ---------- helpers ----------
function httpErr(status, message) {
  const e = new Error(message);
  e.status = status;
  e.expose = true;
  return e;
}
const text = (s) => (typeof s === 'string' ? s : typeof s === 'number' ? String(s) : '');
const clean = (s, max) => text(s).slice(0, 5000).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i; // one plain address, so nobody can slip in extra recipients
const LINK = /https?:|www\.|:\/\//i;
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
  if (!sel || typeof sel !== 'object') throw httpErr(400, 'Choose a gift card first.');
  if (sel.type === 'amount') {
    const v = typeof sel.value === 'number' ? sel.value : NaN;
    if (!Number.isInteger(v) || v < brand.customMin || v > brand.customMax) {
      throw httpErr(400, `Choose an amount between ${money(brand.customMin, brand.region)} and ${money(brand.customMax, brand.region)}.`);
    }
    const offer = seasons.offers(brand, season, MODE === 'live').find((o) => o.value === v);
    return { value: v, price: offer ? offer.price : v, item: `${money(v, brand.region)} gift card`, line: SPEND };
  }
  if (sel.type === 'treatment') {
    const t = (brand.treatments || []).find((x) => x.id === sel.id);
    if (!t) throw httpErr(400, 'That gift is no longer available.');
    return { value: t.price, price: t.price, item: t.name, line: t.what || t.name };
  }
  throw httpErr(400, 'Choose a gift card first.');
}

const seasonFor = (b, preview) => seasons.current(b, preview, MODE !== 'live');
const brandOf = (region) => mine(regions.brandFor(brand, regions.pick(brand, region)));
// the owner's own contact details replace the ones in brand.json; hidden gift cards can't be bought
function mine(b, all) {
  const { profile: p, hidden } = owner.shown();
  return { ...b, phone: p.phone || b.phone, email: p.email || b.email, address: p.address || b.address, booking: p.booking || b.booking, treatments: all ? b.treatments : b.treatments.filter((t) => !hidden.includes(t.id)) };
}

function statusOf(o) {
  if (o.redeemedAt) return 'redeemed';
  if (new Date(o.expiresAt) < new Date()) return 'expired';
  return 'active';
}

const publicOrder = (o) => ({
  code: o.code, region: regions.pick(brand, o.region), value: o.value, item: o.item, line: o.line, to: o.to, from: o.from, msg: o.msg,
  issuedAt: o.issuedAt, expiresAt: o.expiresAt, status: statusOf(o), mode: o.mode, season: o.season,
  ref: o.ref || o.code, pdfUrl: `/lunave_template/v/${o.ref || o.code}/pdf`, voucherUrl: `/lunave_template/v/${o.ref || o.code}`,
});
const buyerOrder = (o) => ({ ...publicOrder(o), emailedTo: o.emailedTo, emailStatus: o.emailStatus }); // only for the person who paid
const ownerOrder = (o) => ({ ...buyerOrder(o), paid: o.paid ?? o.value, buyerEmail: o.buyerEmail, redeemedAt: o.redeemedAt });

function normCode(c) {
  const p = brand.codePrefix.toUpperCase();
  const strip = (x) => text(x).slice(0, 40).toUpperCase().replace(/[^A-Z0-9]/g, '');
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
    if (STATELESS) { order.ref = ticket.make(order); order.qrRef = ticket.make(order, { msg: '' }); } else store.add(order); // a shorter link keeps the QR code easy to scan
    try {
      const pdf = await buildVoucherPdf(order, brandOf(order.region), BASE_URL);
      const cc = input.sendTo === 'them' && input.email && input.email !== deliverTo ? input.email : undefined;
      const r = await mailer.sendVoucher({ order, brand: brandOf(order.region), pdf, to: deliverTo, cc, baseUrl: BASE_URL });
      order.emailStatus = r.sent ? 'sent' : 'not_configured';
    } catch (e) {
      console.error('Voucher email failed:', e.message);
      order.emailStatus = 'failed';
    }
    if (!STATELESS) store.update(order);
    broadcast('sale', ownerOrder(order));
    console.log(`Voucher ending ${order.code.slice(-4)} issued: ${money(order.value, order.region)} (${order.mode}, email ${order.emailStatus})`);
    return order;
  })().finally(() => inflight.delete(input.sessionId));

  inflight.set(input.sessionId, job);
  return job;
}

app.use('/api', (req, res, next) => (guard.allow(`api:${req.ip}`, 240, 6e4) ? next() : res.status(429).json({ error: 'Too many requests. Please wait a minute.' })));
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => { if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) req.body = {}; next(); });

// ---------- public API ----------
app.get('/healthz', (req, res) => res.json({ ok: true }));

app.get('/api/config', (req, res) => {
  const brand = mine(regions.brandFor(allBrand, regions.open(allBrand, req.query.region)), Boolean(req.query.voucher)); // an old gift card keeps its picture
  res.json({
    region: brand.region,
    countries: allBrand.countries || ['uk'],
    popup: Boolean(allBrand.openingPopup),
    mode: MODE, storage: !STATELESS,
    ...seasons.info(brand, seasonFor(brand, req.query.season), MODE === 'live'),
    emailConfigured: mailer.isConfigured(),
    brand: {
      name: brand.name, initial: brand.initial, tagline: brand.tagline, pdfTagline: brand.pdfTagline,
      headline: brand.headline, intro: brand.intro, seasonText: brand.seasonText || {}, phone: brand.phone, email: brand.email, website: brand.website, address: brand.address, booking: brand.booking,
      colors: brand.colors, amounts: brand.amounts, customMin: brand.customMin, customMax: brand.customMax,
      treatments: brand.treatments || [], treatmentsLabel: brand.treatmentsLabel || 'Something special', spendLine: SPEND, validityMonths: brand.validityMonths, codePrefix: brand.codePrefix,
    },
  });
});

app.post('/api/checkout', async (req, res, next) => {
  try {
    const input = cleanInput(req.body);
    const region = regions.open(brand, req.body.region), local = brandOf(region); // prices and hidden cards are decided here, not in the browser
    const season = seasonFor(local, req.body.season);
    const sel = resolveSelection(req.body.selection, season, local);
    // the sale may have started or ended while the page was open: never charge a price the customer didn't see
    if (req.body.price !== undefined && Number(req.body.price) !== sel.price) throw httpErr(409, 'The price has changed since you opened this page. Refresh to see the new price.');
    if (MODE === 'demo') {
      if (LINK.test(`${input.to} ${input.from} ${input.msg}`)) throw httpErr(400, 'Leave web links out of the names and message.');
      // nothing is charged here, so stop anyone using the demo to send lots of email
      if (!guard.allow(`buy:${req.ip}`, 20) || !guard.allow(`buy:${input.recipientEmail || input.email}`, 10) || !guard.allow('buy:all', 150)) throw httpErr(429, 'The demo has had a lot of orders. Please try again in an hour.');
      const order = await fulfil({ ...input, ...sel, paid: sel.price, season, region, sessionId: 'demo_' + crypto.randomUUID(), mode: 'demo' });
      return res.json({ demo: true, sessionId: order.sessionId, ...(STATELESS ? { order: ownerOrder(order) } : {}) });
    }
    const back = MODE !== 'live' && seasons.SEASONS.includes(req.body.season) ? `&season=${req.body.season}&region=${region}` : `&region=${region}`; // keep a theme preview
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: local.currency,
          unit_amount: Math.round(sel.price * 100),
          product_data: { name: `${brand.name} gift card: ${sel.item}`, description: `For ${input.to}. Emailed instantly as a PDF.` },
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
    const id = text(req.query.session_id).slice(0, 200);
    let order = store.findBySession(id);
    if (!order && stripe && /^cs_[A-Za-z0-9_]+$/.test(id)) {
      if (!guard.allow(`order:${req.ip}`, 60)) throw httpErr(429, 'Too many requests. Please try again later.');
      const s = await stripe.checkout.sessions.retrieve(id);
      if (s.payment_status !== 'paid') return res.status(402).json({ error: 'Payment has not completed yet.' });
      order = await fulfil(sessionToOrderInput(s));
    } else if (order && inflight.has(id)) {
      order = await inflight.get(id);
    }
    if (!order) return res.status(404).json({ error: 'We could not find that order.' });
    res.json(buyerOrder(order));
  } catch (e) {
    next(e);
  }
});

// Voucher codes work like cash, so wrong codes are counted: 40 wrong in an hour and that address is blocked.
function findVoucher(req) {
  const o = (STATELESS && ticket.read(req.params.code)) || store.findByCode(normCode(req.params.code)), key = `code:${req.ip}`;
  if (guard.used(key) >= 40) throw httpErr(429, 'Too many wrong codes. Try again in an hour.');
  if (!o) guard.count(key, guard.HOUR);
  return o;
}

app.get('/api/voucher/:code', (req, res) => {
  const o = findVoucher(req);
  if (!o) return res.status(404).json({ error: 'No voucher found with that code.' });
  res.json(publicOrder(o));
});

app.get('/v/:code/pdf', async (req, res, next) => {
  try {
    const o = findVoucher(req);
    if (!o) return res.status(404).type('text').send('Voucher not found');
    if (!guard.allow(`pdf:${req.ip}`, 120)) throw httpErr(429, 'Too many requests. Please try again later.');
    const pdf = await buildVoucherPdf(STATELESS && o.ref ? { ...o, qrRef: ticket.make(o, { msg: '' }) } : o, brandOf(o.region), BASE_URL);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="voucher-${o.code}.pdf"` });
    res.send(pdf);
  } catch (e) {
    next(e);
  }
});

app.get('/v/:code/qr.png', async (req, res, next) => {
  try {
    const o = findVoucher(req);
    if (!o) return res.status(404).end();
    if (!guard.allow(`qr:${req.ip}`, 300)) throw httpErr(429, 'Too many requests. Please try again later.');
    const png = await QRCode.toBuffer(`${BASE_URL}/v/${STATELESS && o.ref ? ticket.make(o, { msg: '' }) : o.code}`, {
      margin: 1, width: 240, color: { dark: brand.colors.voucherBg, light: brand.colors.cream },
    });
    res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' });
    res.send(png);
  } catch (e) {
    next(e);
  }
});

app.get('/v/:code', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'lunave_template', 'voucher.html')));

// ---------- pages ----------
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'lunave_template', 'index.html')));
app.use(express.static(path.join(__dirname, '..', 'public', 'lunave_template'), { extensions: ['html'], dotfiles: 'ignore', redirect: false }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((req, res) => res.status(404).type('text').send('Page not found'));

app.use((err, req, res, next) => {
  const badBody = { 'entity.parse.failed': 'That request could not be read.', 'entity.too.large': 'That is too much text.' }[err.type];
  if (badBody) return res.status(err.status).json({ error: badBody });
  if (!err.expose && !(err.status < 500)) console.error(err);
  if (res.headersSent) return res.end();
  const status = err.status || (err.type === 'StripeInvalidRequestError' ? 400 : 500);
  res.status(status).json({ error: err.expose ? err.message : 'Something went wrong on our side. Please try again.' });
});

module.exports = app;
