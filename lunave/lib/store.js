// Simple JSON-file store. Fine for demos and small shops.
// For a paying client with lots of sales, swap this for a real database (e.g. Postgres on Render).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'orders.json');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I so codes are easy to read out

const { STATELESS } = require('./ticket');
let orders = [];

function load() {
  if (STATELESS) return;
  if (!fs.existsSync(FILE)) { orders = []; return; }
  // a damaged file must never be silently replaced: stop here, so the sales can be recovered from it
  orders = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (!Array.isArray(orders)) throw new Error(`${FILE} is damaged. Restore it from a copy before starting.`);
  for (const f of [DIR, FILE]) try { fs.chmodSync(f, f === DIR ? 0o700 : 0o600); } catch { /* some disks don't allow it */ }
}

function save() {
  if (STATELESS) return;
  fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}

function newCode(prefix) {
  let code;
  do {
    let s = '';
    for (let i = 0; i < 8; i++) s += ALPHABET[crypto.randomInt(ALPHABET.length)];
    code = `${prefix}-${s.slice(0, 4)}-${s.slice(4)}`;
  } while (orders.some((o) => o.code === code));
  return code;
}

function add(order) {
  orders.push(order);
  save();
  return order;
}

function update(order) {
  const i = orders.findIndex((o) => o.code === order.code);
  if (i >= 0) orders[i] = order;
  save();
  return order;
}

const findBySession = (id) => orders.find((o) => o.sessionId === id) || null;
const findByCode = (code) => orders.find((o) => o.code === code) || null;
const all = () => orders.slice().sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));

// A few example sales so the owner dashboard doesn't look empty in a demo.
function seed(prefix, validityMonths) {
  const sampleCode = (i) => { const h = crypto.createHash('sha256').update(`sample ${i}`).digest(), s = [...h.subarray(0, 8)].map((x) => ALPHABET[x % ALPHABET.length]).join(''); return `${prefix}-${s.slice(0, 4)}-${s.slice(4)}`; }; // the same every time, for hosts with no storage
  if (orders.length || process.env.SEED_SAMPLES === 'false') return;
  const samples = [
    [9, 178, 'Glow for Two', 'Two Hydrofacial Express treatments', 'Mum', 'Amara', false],
    [7, 89, 'The Hydrofacial', 'Hydrofacial Express', 'Priya', 'Daniel', true],
    [4, 119, 'The Deluxe Glow', 'Hydrofacial Deluxe with LED light', 'Hannah', 'Lucy', false],
    [2, 100, '£100 gift card', 'For facials, laser or permanent make-up', 'Sarah', 'Tom', false],
    [1, 75, 'Glass Skin Express', 'Korean Glass Skin Hydrofacial Express', 'Grace', 'Mei', false],
  ];
  for (const [daysAgo, value, item, line, to, from, used] of samples) {
    const issued = new Date(Date.now() - daysAgo * 864e5);
    const expires = new Date(issued);
    expires.setMonth(expires.getMonth() + validityMonths);
    orders.push({
      code: STATELESS ? sampleCode(daysAgo) : newCode(prefix),
      sessionId: 'sample_' + crypto.randomUUID(),
      mode: 'sample',
      value, item, line, to, from, msg: '',
      buyerEmail: `${from.toLowerCase()}@example.com`,
      sendTo: 'me', recipientEmail: '', emailedTo: `${from.toLowerCase()}@example.com`,
      issuedAt: issued.toISOString(),
      expiresAt: expires.toISOString(),
      redeemedAt: used ? new Date(issued.getTime() + 2 * 864e5).toISOString() : null,
      emailStatus: 'sent',
    });
  }
  save();
}

load();
module.exports = { newCode, add, update, findBySession, findByCode, all, seed, DATA_FILE: FILE };
