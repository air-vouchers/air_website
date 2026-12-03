// Simple JSON-file store. Fine for demos and small shops.
// For a paying client with lots of sales, swap this for a real database (e.g. Postgres on Render).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'orders.json');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I so codes are easy to read out

let orders = [];

function load() {
  try {
    orders = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (!Array.isArray(orders)) orders = [];
  } catch {
    orders = [];
  }
}

function save() {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 2));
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
  if (orders.length || process.env.SEED_SAMPLES === 'false') return;
  const samples = [
    [9, 50, '£50 voucher', 'To spend on anything you like', 'Mum', 'Amara', false],
    [7, 55, '£55 voucher', 'To spend on anything you like', 'Priya', 'Daniel', true],
    [4, 150, '£150 voucher', 'To spend on anything you like', 'Hannah', 'Lucy', false],
    [2, 100, '£100 voucher', 'To spend on anything you like', 'Sarah', 'Tom', false],
    [1, 40, '£40 voucher', 'To spend on anything you like', 'Grace', 'Mei', false],
  ];
  for (const [daysAgo, value, item, line, to, from, used] of samples) {
    const issued = new Date(Date.now() - daysAgo * 864e5);
    const expires = new Date(issued);
    expires.setMonth(expires.getMonth() + validityMonths);
    orders.push({
      code: newCode(prefix),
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
