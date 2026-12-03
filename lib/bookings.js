// Demo requests, kept in data/bookings.json.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { STATELESS } = require('./ticket');
const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'bookings.json');

// a damaged file must never be silently replaced, so only a missing one starts a new list
function read() {
  if (STATELESS) return [];
  if (!fs.existsSync(FILE)) return [];
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}
function write(list) {
  if (STATELESS) return; // no storage: the email is the record
  fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(list, null, 2), { mode: 0o600 });
  fs.renameSync(`${FILE}.tmp`, FILE);
}
function add(lead) {
  const list = read(), b = { id: crypto.randomUUID(), at: new Date().toISOString(), ...lead };
  list.unshift(b); write(list);
  return b;
}
function update(id, extra) { const list = read(), b = list.find((x) => x.id === id); if (b) { Object.assign(b, extra); write(list); } }

// Demo times: UK time, every 30 minutes from 8am to 8pm, half an hour each.
const SLOTS = Array.from({ length: 25 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`), MINUTES = 30, DAYS_AHEAD = 45;
const CLOSED = ['12-25', '12-26', '01-01'];
function startOf(day, time) { // UK clock time to a real moment, in summer or winter time
  const guess = new Date(`${day}T${time}:00Z`);
  const uk = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/London', dateStyle: 'short', timeStyle: 'short' }).format(guess).replace(' ', 'T');
  return new Date(guess.getTime() - (new Date(`${uk}:00Z`) - guess));
}
const realDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
function dayOpen(day) {
  if (!realDay(day) || new Date(day).getUTCDay() === 0 || CLOSED.includes(day.slice(5))) return false;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/London' }).format(new Date()), ahead = (Date.parse(day) - Date.parse(today)) / 864e5;
  return ahead >= 1 && ahead <= DAYS_AHEAD;
}
const taken = () => read().filter((b) => b.start && new Date(b.start) > new Date()).map((b) => `${b.day} ${b.time}`);
function free(days = 12) { // the next open days and the times still free
  const t = taken(), out = [], d = new Date();
  for (let i = 0; i < DAYS_AHEAD && out.length < days; i++) { d.setUTCDate(d.getUTCDate() + 1); const day = d.toISOString().slice(0, 10); if (!dayOpen(day)) continue; out.push({ day, times: SLOTS.map((time) => ({ time, free: !t.includes(`${day} ${time}`) })) }); }
  return out;
}

module.exports = { add, update, all: read, SLOTS, MINUTES, startOf, dayOpen, taken, free };
