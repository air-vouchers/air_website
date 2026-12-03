# A.I.R Festive Special

An online gift voucher shop for independent businesses:
- **Main site** (`/`): the A.I.R website for UK businesses, with a live demo, prices and a Book a demo form.
- **Bookings** (`/bookings`): demo requests. Set `BOOKINGS_PASSWORD` first. It is separate from the demo dashboard PIN. Each booking emails you (`BOOKINGS_EMAIL`) and sends the guest a calendar invite, once `SMTP_USER` and `SMTP_PASS` are set. Demo times are `SLOTS` in `lib/bookings.js`.
- **Live demo shop** (on the main page): customers choose an amount or a named gift, personalise it and pay with Stripe.
- **Instant voucher**: a unique code plus a branded PDF, emailed within seconds.
- **Owner dashboard** (`/owner`, PIN protected): every sale appears live, with totals and one-click redemption.
- **Voucher page** (`/v/CODE`): opened by scanning the QR code on the voucher. Shows whether it's valid, and staff can redeem it with the PIN.

---

## 1. Run it on your laptop (2 minutes)

You need Node.js 18 or newer (https://nodejs.org).

```bash
npm install
cp .env.example .env      # on Windows: copy .env.example .env
npm start
```

Open http://localhost:3001 for the shop and http://localhost:3001/owner for the dashboard (the `OWNER_PIN` you set in `.env`).

With no Stripe keys it runs in **demo mode**: payment is simulated, and everything else (codes, PDF, dashboard, redemption) is real.

---

## 2. Put it online for the live demo (about 20 minutes, free)

### a) Stripe test keys (free, no business checks needed for test mode)
1. Sign up at https://dashboard.stripe.com/register
2. Make sure **Test mode** is on (toggle at the top).
3. Go to **Developers → API keys** and copy the **Secret key** (`sk_test_...`).

In test mode, pay with card `4242 4242 4242 4242`, any future expiry date and any CVC. Nothing is charged, but it's the real Stripe checkout page, so it looks exactly like the live version.

### b) Gmail for sending vouchers
1. Use a Gmail account (ideally a new one, e.g. `air.vouchers.demo@gmail.com`).
2. Turn on 2-Step Verification: https://myaccount.google.com/security
3. Create an App Password: https://myaccount.google.com/apppasswords. Copy the 16 letters.

### c) Deploy on Render
1. Push this folder to a new GitHub repo. Don't commit your `.env` file; `.gitignore` already excludes it.
2. Go to https://dashboard.render.com, then **New → Web Service**, and pick the repo. Render reads `render.yaml`.
3. Add the environment variables:
   - `BASE_URL`: your Render address, e.g. `https://air-gift-vouchers.onrender.com` (you'll see it after the first deploy; add it, then redeploy)
   - `OWNER_PIN`: a secret of 8 characters or more (letters and numbers). Shorter ones are refused on the internet
   - `STRIPE_SECRET_KEY`: `sk_test_...`
   - `SMTP_USER`: the Gmail address
   - `SMTP_PASS`: the 16-letter app password
   - `MAIL_FROM`: e.g. `A.I.R Development Consultancy <air.vouchers.demo@gmail.com>`
4. Deploy.

### d) Stripe webhook (recommended)
The success page already confirms the payment itself. The webhook is a backup in case a customer closes the tab before getting back to the site.
1. In Stripe, go to **Developers → Webhooks → Add endpoint**.
2. URL: `https://YOUR-APP.onrender.com/webhook`. Event: `checkout.session.completed`.
3. Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` on Render, then redeploy.

---

## 3. Running the demo in front of a business owner

1. **Before you walk in:** open the site on your phone and the laptop. Render's free plan sleeps after 15 minutes without visits, and the first load takes about 50 seconds to wake it up.
2. **On the laptop:** open `/owner` and enter the PIN. Turn the laptop towards the owner.
3. **On your phone (or hand it to the owner):** choose a voucher, type the owner's own name and email, and pay with `4242 4242 4242 4242`.
4. **The owner sees, all at once:**
   - the voucher card flip in on the phone, with the code typing itself out
   - the laptop dashboard pop up "New voucher sold" with the totals counting up
   - the email arrive on their own phone with the PDF attached
5. **Scan the QR code** on the voucher, or type the code into "Redeem at the till". Then try redeeming it a second time and show it gets blocked.

---

## 4. Setting it up for a paying client

1. Edit `config/brand.json`: name, tagline, phone, website, colours, voucher amounts, treatments (named gifts, see below), code prefix (2–3 letters) and terms.
   - `treatments` starts empty and its tab stays hidden. Add items to show it: `{ "id": "afternoon-tea", "name": "Afternoon tea for two", "price": 45 }`. `treatmentsLabel` names the tab.
   - The centrepiece changes by season: tree (`tree3d.js`), shop (`shop3d.js`), clock (`clock3d.js`), snow globe (`globe3d.js`).
   - Leave `phone`, `website` or `email` empty and they are left off the voucher.
2. The client connects **their own** Stripe account (their live secret key), so money goes straight to them. Never take payments into your own account.
3. Set `SEED_SAMPLES=false` so their dashboard starts empty, and give them their own `OWNER_PIN`.
4. Use their email (or a Gmail they own) for SMTP.
5. Deploy a separate Render service per client. Use a paid Render plan (from about $7/month, which you can include in your fee) so it never sleeps, and add a persistent disk. On the free plan, the saved sales list resets when the service restarts.
6. Optional: point a subdomain like `vouchers.theirsite.co.uk` at Render (Render → Settings → Custom Domains).

**Before a real client goes live:** move from the JSON file store (`lib/store.js`) to a database (e.g. Render Postgres), so sales history can never be lost. The JSON store is fine for demos.

---

## Seasons

The shop changes by itself (London time): Christmas from 1 November, end-of-year sale 27 to 30 December, New Year 31 December to 6 January, then winter until 31 October. In `config/brand.json`:
- `season`: `auto`, or fix it with `christmas`, `sale`, `newyear` or `winter`
- `seasonStarts`: the start dates (month-day)
- `seasonText`: headline and intro for each season
- `sale.offers`: what a voucher is worth (`value`) and what the customer pays (`price`)
- `sale.approvedForLivePayments`: offers only apply to real payments when this is `true`

In demo and Stripe test mode, use the Theme menu at the top of the shop (or add `?season=newyear` to the address). Restart the server after editing the file.

---

## Countries

Visitors first choose the UK or Mauritius. The choice lasts until the tab is closed; **Change country** asks again. Links with `?region=uk` or `?region=mu` skip the question.

Only the UK is switched on: `"countries": ["uk"]` in `config/brand.json`. To bring Mauritius back, change it to `["uk", "mu"]` and restart. Prices are in `public/index.html` (plans and tables) and `public/site.js` (presents, package finder). The 3D scenes for those sections are in `public/festive3d.js`. The opening gift popup is off: set `"openingPopup": true` in `config/brand.json` to bring it back.

Mauritius settings are under `regions.mu` in `config/brand.json`: amounts, headlines, sale offers and time zone. They replace the main (UK) settings. The landing page is `public/mauritius.js` and the winter globe is `public/island3d.js`. The opening screen is a notification with a 3D gift (`public/entry3d.js`), over short films of the two 3D scenes in `public/entry/`. The films are recordings, so they do not update when a scene changes. The Mauritius street is Place d'Armes in Port Louis, with the Macondé coast road as a second view. Prices are checked on the server for each country.

The rupee amounts and sale prices are examples. Check them, and check that your Stripe account can charge in MUR, before taking real payments.

---

## Files
| Path | What it does |
|---|---|
| `server.js` | Web server, Stripe checkout and webhook, fulfilment, owner API, live updates |
| `lib/pdf.js` | Builds the A5 PDF voucher |
| `lib/mail.js` | Sends the voucher email with the PDF attached |
| `lib/store.js` | Saves vouchers to `data/orders.json` |
| `lib/season.js` | Picks the season and the sale offers |
| `config/brand.json` | Everything that changes per client |
| `public/` | Shop page, owner dashboard, voucher check page |
