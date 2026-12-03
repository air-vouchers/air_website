// Builds the branded A5 gift voucher PDF in memory.
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

// PDF built-in fonts only cover Western European characters; drop anything else (e.g. emoji).
function latin(s) {
  return String(s || '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E -ÿ€]/g, '')
    .trim();
}

const { money } = require('./region');
const fmt = (iso, tz) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz || 'Europe/London' });

// Mauritius: Le Morne, the Cap Malheureux church, palms, the lighthouse and Pieter Both
const SKYLINE_MU = 'M0 402V352H30L58 316L96 296L150 290L186 312L214 350H232V326H244L260 310L276 326H288V296L296 270L304 296V352H330Q338 330 336 306Q322 304 316 314Q320 298 336 300Q330 288 318 288Q334 282 342 298Q352 284 364 292Q352 292 346 302Q360 302 364 316Q354 306 342 308Q344 332 346 352H372L376 288H372V280H376L382 270L388 280H392V288H388L392 352H414L446 322L470 300L484 284Q478 274 488 268Q500 272 494 284L508 304L540 330L566 348H595V402Z';

async function buildVoucherPdf(o, brand, baseUrl) {
  const c = brand.colors, mu = o.region === 'mu';
  const qrPng = await QRCode.toBuffer(`${baseUrl}/v/${o.qrRef || o.code}`, {
    margin: 1, width: 260, color: { dark: c.voucherBg, light: c.cream },
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A5', layout: 'landscape', margin: 0,
      info: { Title: `${latin(brand.name)} gift voucher ${o.code}`, Author: latin(brand.name) },
    });
    const chunks = [];
    doc.on('data', (d) => chunks.push(d));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const L = 42;
    const R = W - 42;

    // Background and double gold frame
    doc.rect(0, 0, W, H).fill(c.voucherBg);
    doc.lineWidth(1.2).roundedRect(14, 14, W - 28, H - 28, 10).stroke(c.gold);
    doc.lineWidth(0.4).roundedRect(19, 19, W - 38, H - 38, 8).stroke(c.gold);

    // Skyline, snowflakes and baubles, like the on-screen card (SKYLINE in public/common.js)
    doc.save().translate(0, 18).fillOpacity(0.1).path(mu ? SKYLINE_MU : 'M0 402V352H22V336H40V352H58V322H64V296H61V282L68 262L75 282V296H72V352H96V338H120V352H140V330H168V352H176V318Q190 290 204 318V352H214V340H246V352H262V316H258L266 298L274 316H270V326H306V316H302L310 298L318 316H314V352H338V334H356V352H372L386 268L400 352H416V332Q417 300 427 294Q437 300 438 332V352H460V338H478V352H595V402Z').fill(c.gold).restore();
    doc.save().lineWidth(1).lineCap('round').strokeColor(c.gold).strokeOpacity(0.3);
    for (const [x, fy, r] of mu ? [] : [[285, 235, 18], [70, 240, 11], [520, 245, 12]]) {
      for (let i = 0; i < 6; i++) {
        doc.save().translate(x, fy).rotate(i * 60)
          .moveTo(0, 0).lineTo(0, -r)
          .moveTo(r * 0.25, -r * 0.82).lineTo(0, -r * 0.6).lineTo(-r * 0.25, -r * 0.82)
          .stroke().restore();
      }
    }
    doc.restore();
    const hang = { newyear: [c.gold, '#f4ead2', '#9fb4e8'], winter: ['#9cc9e8', '#f4fbff', '#6ea6cf'] }[o.season] || ['#a91d2f', c.gold, '#f4ead2'];
    for (const [x, len, r, color] of [[300, 46, 11, hang[0]], [332, 62, 8, hang[1]], [362, 38, 10, hang[2]]]) {
      doc.moveTo(x, 14).lineTo(x, len).lineWidth(0.8).stroke(c.gold);
      doc.rect(x - 3, len - 1, 6, 5).fill(c.gold);
      doc.circle(x, len + r + 3, r).fill(color);
    }
    doc.fillOpacity(1).strokeOpacity(1);

    // Header
    const name = latin(brand.name);
    let ns = 30;
    doc.font('Times-Roman').fontSize(ns);
    while (ns > 12 && doc.widthOfString(name) > 240) doc.fontSize(--ns); // stay clear of the baubles
    doc.fillColor(c.cream).text(name, L, 36 + (30 - ns) * 0.75, { lineBreak: false });
    doc.fillColor(c.gold).font('Helvetica').fontSize(7.5)
      .text(latin(brand.pdfTagline), L, 74, { characterSpacing: 0.8, lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(9)
      .text('GIFT VOUCHER', L, 40, { width: R - L, align: 'right', characterSpacing: 1 });
    doc.fillColor(c.soft).font('Helvetica').fontSize(8)
      .text(`Issued ${fmt(o.issuedAt, brand.timeZone)}`, L, 54, { width: R - L, align: 'right' });
    doc.moveTo(L, 92).lineTo(R, 92).lineWidth(0.5).stroke(c.gold);

    // Amount and what it's for
    const amt = money(o.value, o.region);
    let as = 74;
    doc.fillColor(c.amount).font('Times-Roman').fontSize(as);
    while (as > 30 && doc.widthOfString(amt) > 265) doc.fontSize(--as);
    doc.text(amt, L - 3, 108 + (74 - as) * 0.6, { lineBreak: false });
    doc.fillColor(c.soft).font('Helvetica').fontSize(11)
      .text(latin(o.line), L, 192, { width: W * 0.52 - L, height: 14, ellipsis: true });

    // For / From / message
    const col = W * 0.56;
    const cw = R - col;
    doc.fillColor(c.gold).font('Helvetica-Bold').fontSize(7.5).text('FOR', col, 110, { characterSpacing: 1 });
    doc.fillColor(c.cream).font('Times-Roman').fontSize(20).text(latin(o.to), col, 121, { width: cw, height: 24, ellipsis: true });
    let y = 150;
    if (latin(o.from)) {
      doc.fillColor(c.gold).font('Helvetica-Bold').fontSize(7.5).text('FROM', col, y, { characterSpacing: 1 });
      doc.fillColor(c.cream).font('Helvetica').fontSize(11).text(latin(o.from), col, y + 11, { width: cw, height: 14, ellipsis: true });
      y += 34;
    }
    if (latin(o.msg)) {
      doc.fillColor(c.soft).font('Times-Italic').fontSize(11)
        .text(`"${latin(o.msg)}"`, col, y, { width: cw, height: 46, ellipsis: true, lineGap: 1 });
    }

    // Code panel
    const py = H - 120;
    doc.roundedRect(L, py, 250, 58, 6).fill(c.cream);
    doc.fillColor(c.voucherBg).font('Helvetica-Bold').fontSize(7.5).text('VOUCHER CODE', L + 12, py + 9, { characterSpacing: 1 });
    doc.font('Courier-Bold').fontSize(19).text(o.code, L + 12, py + 21, { lineBreak: false });
    doc.font('Helvetica').fontSize(7.5).text(`Valid until ${fmt(o.expiresAt, brand.timeZone)}`, L + 12, py + 44, { lineBreak: false });

    // How to use it
    const contact = [brand.phone, brand.website].filter(Boolean).map(latin).join(' or ');
    const hx = L + 268;
    doc.fillColor(c.cream).font('Helvetica-Bold').fontSize(8.5).text('HOW TO USE IT', hx, py + 4, { characterSpacing: 0.6 });
    doc.fillColor(c.soft).font('Helvetica').fontSize(8.5).text(
      `${contact ? `Contact: ${contact}. ` : ''}Quote your code when you order or book, or show this voucher when you visit.`,
      hx, py + 18, { width: R - 74 - hx, lineGap: 2 }
    );
    doc.image(qrPng, R - 62, py - 2, { width: 62, height: 62 });

    // Terms
    doc.fillColor(c.soft).font('Helvetica').fontSize(6.3)
      .text(latin(brand.terms), L, H - 40, { width: R - L, height: 9, ellipsis: true });

    doc.end();
  });
}

module.exports = { buildVoucherPdf };
