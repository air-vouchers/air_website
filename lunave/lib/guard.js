// Security helpers: request limits, safe headers and secret checks.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// ---- counters: key -> how many, until when. Capped, so nobody can fill the memory with made-up keys. ----
const counts = new Map(), MAX_KEYS = 20000;
function sweep() { const now = Date.now(); for (const [k, c] of counts) if (c.until <= now) counts.delete(k); }
setInterval(sweep, 6e4).unref();
function get(key) { const c = counts.get(key); return c && c.until > Date.now() ? c : null; }
const used = (key) => get(key)?.n || 0;
function count(key, ms) {
  const c = get(key);
  if (c) return ++c.n;
  if (counts.size >= MAX_KEYS) { sweep(); if (counts.size >= MAX_KEYS) counts.delete(counts.keys().next().value); }
  counts.delete(key); counts.set(key, { n: 1, until: Date.now() + ms });
  return 1;
}
const HOUR = 36e5, QUARTER = 9e5;
const allow = (key, max, ms = HOUR) => used(key) < max && Boolean(count(key, ms));

// ---- secrets ----
const sha = (x) => crypto.createHash('sha256').update(String(x)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
// 10 wrong tries from one address, or 300 from everywhere, blocks more guessing for 15 minutes. Correct sign-ins are never counted.
function tryLogin(kind, ip, given, secret) {
  if (used(`bad:${kind}:${ip}`) >= 10 || used(`bad:${kind}`) >= 300) return 'locked';
  if (same(given, secret)) return 'ok';
  count(`bad:${kind}:${ip}`, QUARTER); count(`bad:${kind}`, QUARTER);
  return 'wrong';
}

// ---- headers ----
// The only inline script allowed is the import map in index.html, recognised by its exact fingerprint.
let home = '';
try { home = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'lunave_template', 'index.html'), 'utf8'); } catch { /* on Vercel the pages, and their headers, come from vercel.json */ }
const maps = [...home.matchAll(/<script type="importmap">([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
const policy = (https) => [
  "default-src 'self'", `script-src 'self' ${maps.join(' ')}`.trim(), "script-src-attr 'none'", "style-src 'self'", "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "media-src 'self'", "worker-src 'none'", "object-src 'none'",
  "base-uri 'none'", "form-action 'self'", "frame-src 'none'", "frame-ancestors 'none'", ...(https ? ['upgrade-insecure-requests'] : []),
].join('; ');
function headers(https) {
  const csp = policy(https);
  return (req, res, next) => {
    res.set({
      'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin',
    });
    if (https) res.set('Strict-Transport-Security', 'max-age=31536000');
    if (/^\/(api|v|owner|bookings|voucher|webhook)(\/|\.html|$)/i.test(req.path)) res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    next();
  };
}

module.exports = { policy, allow, used, count, tryLogin, headers, HOUR, QUARTER };
