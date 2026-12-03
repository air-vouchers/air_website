// On hosts with no storage (Vercel), a voucher's details travel inside its own link, signed so nobody can change them.
const crypto = require('crypto');

const STATELESS = Boolean(process.env.VERCEL || process.env.NO_STORAGE);
const SECRET = process.env.SIGNING_SECRET || process.env.SMTP_PASS || crypto.randomBytes(32).toString('hex');
const key = crypto.createHash('sha256').update(`air-voucher-links:${SECRET}`).digest();
const mark = (body) => crypto.createHmac('sha256', key).update(body).digest().subarray(0, 18).toString('base64url');
const FIELDS = ['code', 'value', 'paid', 'region', 'season', 'item', 'line', 'to', 'from', 'msg', 'issuedAt', 'expiresAt', 'mode'];

// never holds an email address: whoever has the link can read what is inside
function make(order, extra = {}) {
  const body = Buffer.from(JSON.stringify(FIELDS.map((f) => ({ ...order, ...extra })[f]))).toString('base64url');
  return `${body}.${mark(body)}`;
}
function read(ref) {
  const m = /^([\w-]{20,1600})\.([\w-]{24})$/.exec(typeof ref === 'string' ? ref : '');
  if (!m || !crypto.timingSafeEqual(Buffer.from(mark(m[1])), Buffer.from(m[2]))) return null;
  const list = JSON.parse(Buffer.from(m[1], 'base64url').toString());
  const o = Object.fromEntries(FIELDS.map((f, i) => [f, list[i]]));
  return { ...o, ref, redeemedAt: null };
}
module.exports = { STATELESS, make, read };
