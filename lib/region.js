// Country settings. The UK uses the main settings in brand.json; other countries change some of them under "regions".
const UK = { region: 'uk', currency: 'gbp', symbol: '£', timeZone: 'Europe/London' };

function brandFor(brand, region) {
  const extra = (brand.regions || {})[region];
  const b = extra ? { ...UK, ...brand, ...extra, region } : { ...UK, ...brand };
  delete b.regions;
  return b;
}
const known = (brand, region) => region === 'uk' || Object.prototype.hasOwnProperty.call(brand.regions || {}, region);
const pick = (brand, region) => (typeof region === 'string' && known(brand, region) ? region : 'uk');

// "£50", "Rs 1,500"
const SYMBOL = { mu: 'Rs ' };
const money = (v, region) => {
  const n = Number(v);
  if (SYMBOL[region]) return SYMBOL[region] + n.toLocaleString('en-GB', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  return Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`;
};

module.exports = { brandFor, known, pick, money };
