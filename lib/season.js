// Works out which season the shop is in (in the country's own time) and which sale offers apply.
const SEASONS = ['christmas', 'sale', 'newyear', 'winter'];
const DEFAULT_STARTS = { christmas: '11-01', sale: '12-27', newyear: '12-31', winter: '01-07' };

const localDate = (d, tz = 'Europe/London') => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { year: Number(p.year), md: `${p.month}-${p.day}` };
};

function startsOf(brand) {
  const s = { ...DEFAULT_STARTS, ...(brand.seasonStarts || {}) };
  return SEASONS.map((name) => ({ name, md: s[name] })).sort((a, b) => a.md.localeCompare(b.md));
}

function byDate(brand, now = new Date()) {
  const list = startsOf(brand), { md } = localDate(now, brand.timeZone);
  const started = list.filter((s) => s.md <= md);
  return (started.length ? started[started.length - 1] : list[list.length - 1]).name; // before the first start, last year's season still runs
}

// canPreview: demo and Stripe test mode only, so a web address can never change real prices
function current(brand, preview, canPreview, now = new Date()) {
  if (canPreview && SEASONS.includes(preview)) return preview;
  return SEASONS.includes(brand.season) ? brand.season : byDate(brand, now);
}

// The next time the local calendar reaches month-day, as an ISO time
function nextMidnight(md, now = new Date(), tz = 'Europe/London') {
  const { year } = localDate(now, tz);
  for (const y of [year, year + 1]) {
    for (const shift of [0, 1, 4]) { // GMT, British Summer Time, Mauritius
      const t = new Date(Date.parse(`${y}-${md}T00:00:00Z`) - shift * 36e5);
      if (t > now && localDate(t, tz).md === md && localDate(new Date(t - 1000), tz).md !== md) return t.toISOString();
    }
  }
  return null;
}

function offers(brand, season, live) {
  const sale = brand.sale || {};
  if (season !== 'sale' || (live && sale.approvedForLivePayments !== true)) return [];
  return (sale.offers || []).filter((o) => Number.isInteger(o.value) && Number.isInteger(o.price) && o.price > 0 && o.price < o.value);
}

function info(brand, season, live, now = new Date()) {
  const starts = Object.fromEntries(startsOf(brand).map((s) => [s.name, s.md]));
  return { season, offers: offers(brand, season, live), saleEnds: nextMidnight(starts.newyear, now, brand.timeZone), midnight: nextMidnight('01-01', now, brand.timeZone) };
}

module.exports = { SEASONS, byDate, current, offers, info, nextMidnight };
