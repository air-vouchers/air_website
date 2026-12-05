#!/usr/bin/env python3
"""Builds the search pages in public/gift-vouchers, plus sitemap.xml. Run: python3 scripts/seo_pages.py"""
import json, os, html
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
SITE = 'https://www.airdevconsultancy.co.uk'
TODAY = '2026-12-05'
E = html.escape

PACKAGES = {
  'Starter': ('£99', ['Branded voucher page with your logo and colours', 'Any-amount vouchers from £10 to £500', 'PDF voucher with QR code, emailed instantly', 'Staff redeem by scanning with a phone', 'Payments straight to your own Stripe account', 'Live in 48 hours']),
  'Pro': ('£149', ['Everything in Starter', 'Up to 5 fixed-item vouchers', 'Live sales dashboard on your phone', '“Gift vouchers” button added to your website', 'Instagram post and story graphics', 'Live in 48 hours']),
  'Premium': ('£199', ['Everything in Pro', 'Up to 10 fixed-item vouchers', 'Launch email to your customer list, written for you', 'A5 window poster, printed and delivered', '30 days of support', 'Live in 24 hours']),
}

TRADES = [
 dict(slug='restaurants', short='Restaurants', name='restaurants and delis',
  title='Gift Vouchers for Restaurants | Sell Online, No Commission',
  desc='Sell branded restaurant gift vouchers online. Tasting menus, dinner for two or any amount, emailed instantly with a QR code. From £99, no commission.',
  h1='Gift vouchers for restaurants',
  lead='Sell dinner as a gift, all year round. Guests buy a voucher on your own branded page, it lands in their inbox in seconds, and the money goes straight to your bank.',
  why=[('Sell tables before they are booked', 'A gift voucher is paid for today and spent later, which helps cash flow in the quiet weeks after Christmas.'),
       ('New guests, brought by regulars', 'Vouchers are often bought by regulars for friends who have not been yet. Every one is a warm introduction.'),
       ('Bigger bills on the night', 'A voucher covers the meal, and guests often add wine, a dessert or an extra course on top.')],
  ideas=['Dinner for two', 'Tasting menu experience', 'Sunday lunch for the family', 'Bottomless brunch', 'Chef’s table or supper club seat', 'Any amount, from £10 to £500'],
  package='Premium', dates=['Valentine’s Day', 'Mother’s Day', 'Father’s Day', 'Christmas'],
  faq=[('Can a voucher be for a set menu, not just an amount?', 'Yes. Pro includes up to 5 fixed-item vouchers, such as “Tasting menu for two”, and Premium up to 10.'),
       ('Can I run vouchers across more than one site?', 'Premium is built for restaurants and multi-site groups. On the Pro monthly plan, one voucher page can cover multiple locations.')]),
 dict(slug='cafes-and-bakeries', short='Cafés and bakeries', name='cafés, bakeries and afternoon tea',
  title='Gift Vouchers for Cafés & Bakeries | Online, From £99',
  desc='Sell café and bakery gift vouchers online: afternoon tea for two, cake boxes or any amount. Branded, emailed instantly, no commission. From £99.',
  h1='Gift vouchers for cafés and bakeries',
  lead='Turn your regulars into your best sales team. Customers buy afternoon tea, a cake box or any amount as a gift, and the voucher is emailed in seconds.',
  why=[('A small gift people love to give', 'A coffee and cake voucher is easy to buy for a teacher, a neighbour or a colleague, so it sells far beyond Christmas.'),
       ('Money in now, visits later', 'You are paid the day the voucher is bought, and the visit brings a new face through the door.'),
       ('No extra kit at the counter', 'Staff check and redeem vouchers by scanning the QR code with a phone. Nothing to install.')],
  ideas=['Afternoon tea for two', 'Celebration cake order', 'Coffee and cake for two', 'A box of pastries to take home', 'Baking class seat', 'Any amount, from £10 to £500'],
  package='Starter', dates=['Mother’s Day', 'Easter', 'Christmas'],
  faq=[('Is the Starter package enough for a small café?', 'For most cafés, yes. It includes your branded page, any-amount vouchers, the QR code and redemption by phone. Choose Pro if you want fixed items like “Afternoon tea for two”.'),
       ('Can customers spend a voucher over several visits?', 'Yes, on any monthly plan. A £30 voucher can be spent as £20 now and £10 later.')]),
 dict(slug='beauty-salons-and-spas', short='Salons and spas', name='beauty salons, clinics and spas',
  title='Gift Vouchers for Salons, Clinics & Spas | From £99',
  desc='Sell treatment gift vouchers for your salon, beauty clinic or spa. Facials, massages or any amount, branded and emailed instantly. No commission.',
  h1='Gift vouchers for salons, clinics and spas',
  lead='Treatments make some of the most loved gifts there are. Let clients buy a facial, a massage or any amount on your own branded page, any time of day.',
  why=[('Sold while you are with a client', 'Your voucher page takes orders at midnight and on your busiest Saturday, without anyone picking up the phone.'),
       ('First visits from new clients', 'Someone who receives a treatment voucher is a new client who already trusts you, because a friend chose you for them.'),
       ('Prices you set, always', 'Voucher prices come from your own list, so a gift card is always worth exactly the treatment you sell.')],
  ideas=['Signature facial', 'Massage for two', 'Course of laser or skin treatments', 'Brows and lashes', 'Spa day', 'Any amount, from £10 to £500'],
  package='Pro', dates=['Valentine’s Day', 'Mother’s Day', 'Christmas'],
  faq=[('Can each treatment be its own voucher?', 'Yes. Pro includes up to 5 treatment vouchers and Premium up to 10, each with its own price and picture. Any-amount vouchers are included too.'),
       ('How does a client book with their voucher?', 'They book with you as normal and quote the code, or show the voucher on the day. Your team scans the QR code to mark it as used.')]),
 dict(slug='fitness-studios', short='Fitness studios', name='pilates, yoga and fitness studios',
  title='Gift Vouchers for Pilates, Yoga & Fitness Studios',
  desc='Sell class packs and studio gift vouchers online. Branded page, emailed instantly with a QR code, money straight to your bank. From £99, no commission.',
  h1='Gift vouchers for pilates, yoga and fitness studios',
  lead='Sell class packs, intro offers and private sessions as gifts. A voucher is a friendly first step for someone who has been meaning to try your studio.',
  why=[('An easy yes for beginners', 'A gifted class removes the hardest part, booking the first one. Some voucher holders stay on as regulars.'),
       ('Fits the January rush', 'Vouchers bought at Christmas are often spent in January, when people are ready to start something new.'),
       ('Memberships later, if you want them', 'The Pro monthly plan adds memberships, subscriptions and a digital loyalty card.')],
  ideas=['Five-class pack', 'Intro month', 'Private session', 'Reformer pilates for two', 'Workshop or retreat place', 'Any amount, from £10 to £500'],
  package='Pro', dates=['Mother’s Day', 'Christmas'],
  faq=[('Can I sell a class pack as one voucher?', 'Yes. A class pack can be one of your fixed-item vouchers on Pro or Premium, with its own price and description.'),
       ('Can I sell memberships too?', 'Yes, on the Pro monthly plan (£79 a month), which adds memberships, subscriptions and event tickets.')]),
 dict(slug='florists', short='Florists', name='florists',
  title='Gift Vouchers for Florists | Sell Flower Gift Cards Online',
  desc='Sell flower gift vouchers online for your florist. Bouquets, subscriptions or workshops, branded and emailed instantly. From £99, no commission.',
  h1='Gift vouchers for florists',
  lead='Flowers are already a gift. A voucher lets people send one when they cannot choose the stems, or when the date is weeks away.',
  why=[('Sell beyond the delivery area', 'Anyone can buy a voucher for someone near your shop, wherever the buyer lives.'),
       ('Even out the big days', 'Vouchers bought before Valentine’s Day and Mother’s Day can be spent in the quieter weeks after.'),
       ('Scheduled delivery', 'On Grow and Pro monthly plans, a voucher can arrive on the birthday itself.')],
  ideas=['Seasonal bouquet', 'Three-month flower subscription', 'Wreath or floristry workshop', 'Wedding consultation', 'Any amount, from £10 to £500'],
  package='Pro', dates=['Valentine’s Day', 'Mother’s Day', 'Weddings', 'Christmas'],
  faq=[('Can a voucher be for a workshop?', 'Yes. A workshop place can be a fixed-item voucher, and the Pro monthly plan adds tickets for events.'),
       ('Can someone buy a voucher today for a birthday next month?', 'Yes. On Grow and Pro monthly plans, the voucher can be emailed on the date they choose.')]),
 dict(slug='independent-shops', short='Independent shops', name='independent shops, bookshops and wine shops',
  title='Gift Vouchers for Independent Shops | Bookshops, Wine & More',
  desc='Online gift vouchers for independent shops, bookshops, wine shops and delis. Branded, emailed instantly, spent in store. From £99, no commission.',
  h1='Gift vouchers for independent shops',
  lead='When someone cannot choose the book, the wine or the cheese, a voucher for your shop is the perfect answer. Sell them online, all year round.',
  why=[('Win the “I don’t know what to get them” sale', 'A voucher keeps that money in your shop instead of going to a big online store.'),
       ('Customers who love you, selling for you', 'Every voucher sent brings someone into your shop, and some will spend more than the voucher is worth.'),
       ('Simple at the till', 'Scan the QR code with any phone. The system stops a voucher being used twice.')],
  ideas=['Any amount, from £10 to £500', 'Wine tasting for two', 'Book of the month', 'Cheese and wine hamper', 'Author event ticket'],
  package='Starter', dates=['Father’s Day', 'Graduations', 'Christmas'],
  faq=[('Do I need a website?', 'No. You get your own voucher page link. On Pro and Premium we also add a “Gift vouchers” button to your website if you have one.'),
       ('Can businesses buy vouchers in bulk?', 'Yes, on Grow and Pro monthly plans, with an invoice for corporate and bulk orders.')]),
]

COMMON_FAQ = [('Do you take commission?', 'No. You pay Stripe’s standard card fee on each sale (about 1.5% + 20p for UK cards) and keep the rest.'),
              ('Where does the money go?', 'Straight into your own Stripe account, then to your bank. A.I.R never holds your money.'),
              ('Can a voucher be used twice?', 'No. Once staff scan it as redeemed, the system blocks it from being used again.')]

STEPS = [('Choose and personalise', 'Your customer picks an amount or a gift and adds a message.'),
         ('Pay securely', 'Card, Apple Pay or Google Pay through Stripe.'),
         ('It arrives straight away', 'A PDF voucher with a unique code and QR code is emailed within seconds.'),
         ('Redeem at your till', 'Your team scans the QR code with a phone. It can never be used twice.')]

ORG = {'@type': 'Organization', '@id': SITE + '/#org', 'name': 'A.I.R Development Consultancy', 'alternateName': 'A.I.R', 'url': SITE + '/', 'logo': SITE + '/icons/icon-512.png'}

def head(title, desc, path, ld):
    url = SITE + path
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="A.I.R Development Consultancy"><meta property="og:locale" content="en_GB">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A.I.R gift voucher page shown on a festive London street">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f201b">
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/icons/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/gloock-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link href="/fonts/fonts.css" rel="stylesheet">
<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/pages.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body class="page">
<header class="pg-top"><div class="wrap"><a class="pg-brand" href="/">A.I.R <span>Development Consultancy</span></a><nav aria-label="Main"><a href="/gift-vouchers">Who it’s for</a><a href="/#pricing">Prices</a><a href="/#faq">Questions</a><a class="pay-btn" href="/#book">Book a demo</a></nav></div></header>
'''

def foot():
    links = ''.join(f'<li><a href="/gift-vouchers/{t["slug"]}">{E(t["short"])}</a></li>' for t in TRADES)
    return f'''<footer class="pg-foot"><div class="wrap">
<div><p class="pg-brand">A.I.R <span>Development Consultancy</span></p><p>Branded online gift vouchers for UK businesses. From £99, no commission.</p></div>
<nav aria-label="Gift vouchers by business"><h2>Gift vouchers for</h2><ul>{links}</ul></nav>
<nav aria-label="More"><h2>See it</h2><ul><li><a href="/#buy">Try the live demo</a></li><li><a href="/#pricing">Prices</a></li><li><a href="/#faq">Questions</a></li><li><a href="/#book">Book a demo</a></li></ul></nav>
</div><p class="wrap pg-legal">© 2026 A.I.R Development Consultancy Ltd</p></footer>
</body>
</html>
'''

def crumbs(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + p} for i, (n, p) in enumerate(items)]}

def trade_page(t):
    path = f'/gift-vouchers/{t["slug"]}'
    price, feats = PACKAGES[t['package']]
    faq = t['faq'] + COMMON_FAQ
    ld = {'@context': 'https://schema.org', '@graph': [ORG,
        {'@type': 'WebPage', '@id': SITE + path, 'url': SITE + path, 'name': t['title'], 'description': t['desc'], 'inLanguage': 'en-GB', 'isPartOf': {'@id': SITE + '/#site'}, 'dateModified': TODAY},
        {'@type': 'Service', 'name': f'Online gift vouchers for {t["name"]}', 'serviceType': 'Online gift voucher system', 'provider': {'@id': SITE + '/#org'}, 'areaServed': {'@type': 'Country', 'name': 'United Kingdom'},
         'audience': {'@type': 'BusinessAudience', 'name': t['name'].capitalize()},
         'offers': [{'@type': 'Offer', 'name': f'{k} package', 'price': v[0][1:], 'priceCurrency': 'GBP', 'url': SITE + '/#pricing'} for k, v in PACKAGES.items()]},
        crumbs([('Home', '/'), ('Gift vouchers', '/gift-vouchers'), (t['short'], path)]),
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    others = [o for o in TRADES if o is not t]
    return head(t['title'], t['desc'], path, ld) + f'''<main>
<section class="pg-hero"><div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/gift-vouchers">Gift vouchers</a></li><li aria-current="page">{E(t["short"])}</li></ol></nav>
<h1>{E(t["h1"])}</h1>
<p class="lead">{E(t["lead"])}</p>
<div class="pg-cta"><a class="pay-btn" href="/#book">Book a free demo</a><a class="plain" href="/#buy">Try the live demo</a></div>
<p class="pg-price">From <b>£99</b>, paid once. Live within 48 hours. No commission.</p>
</div></section>
<section class="pg-sec"><div class="wrap">
<h2>Why {E(t["name"])} sell gift vouchers</h2>
<div class="pg-why">{''.join(f'<div><h3>{E(a)}</h3><p>{E(b)}</p></div>' for a, b in t['why'])}</div>
</div></section>
<section class="pg-sec alt"><div class="wrap pg-two">
<div><h2>Gift vouchers you could sell</h2><p>Any-amount vouchers come with every package. Fixed items like these, each with its own price and description, come with Pro (up to 5) and Premium (up to 10).</p></div>
<ul class="pg-ideas">{''.join(f'<li>{E(i)}</li>' for i in t['ideas'])}</ul>
</div></section>
<section class="pg-sec"><div class="wrap">
<h2>How it works</h2>
<ol class="pg-steps">{''.join(f'<li><h3>{E(a)}</h3><p>{E(b)}</p></li>' for a, b in STEPS)}</ol>
</div></section>
<section class="pg-sec alt"><div class="wrap pg-two">
<div><h2>The package most {E(t["name"])} choose</h2><p>One payment covers your voucher page and 12 months of hosting. Optional monthly plans start in February 2027, from £19 a month, and you can cancel any time with 30 days’ notice.</p>
<p>The biggest gift seasons for you: {E(", ".join(t["dates"]))}. On Grow and Pro monthly plans, we launch a campaign for you before each one.</p>
<p><a href="/#pricing">Compare all packages and plans</a></p></div>
<div class="pg-pack"><p class="pk-name">{E(t["package"])}</p><p class="pk-price">{price}<small> paid once</small></p><ul>{''.join(f'<li>{E(f)}</li>' for f in feats)}</ul><a class="pay-btn" href="/#book">Book a demo</a></div>
</div></section>
<section class="pg-sec"><div class="wrap pg-faq">
<h2>Questions from {E(t["name"])}</h2>
{''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in faq)}
</div></section>
<section class="pg-sec alt"><div class="wrap">
<h2>Gift vouchers for other businesses</h2>
<ul class="pg-links">{''.join(f'<li><a href="/gift-vouchers/{o["slug"]}">{E(o["short"])}</a></li>' for o in others)}</ul>
</div></section>
<section class="pg-end"><div class="wrap"><h2>See your own voucher page in action</h2><p>A free 30 minute demo, from the first sale to the scan at your till.</p><a class="pay-btn" href="/#book">Book a free demo</a></div></section>
</main>
''' + foot()

def hub():
    path = '/gift-vouchers'
    title = 'Gift Vouchers by Business Type | Restaurants, Salons & More'
    desc = 'Branded online gift vouchers for UK restaurants, cafés, salons, studios, florists and independent shops. From £99, live in 48 hours, no commission.'
    ld = {'@context': 'https://schema.org', '@graph': [ORG,
        {'@type': 'CollectionPage', '@id': SITE + path, 'url': SITE + path, 'name': title, 'description': desc, 'inLanguage': 'en-GB', 'dateModified': TODAY},
        crumbs([('Home', '/'), ('Gift vouchers', path)])]}
    cards = ''.join(f'<li><a href="/gift-vouchers/{t["slug"]}"><h2>{E(t["short"])}</h2><p>{E(t["lead"])}</p><span>Read more</span></a></li>' for t in TRADES)
    return head(title, desc, path, ld) + f'''<main>
<section class="pg-hero"><div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Gift vouchers</li></ol></nav>
<h1>Online gift vouchers for UK small businesses</h1>
<p class="lead">Your own branded voucher page. Customers pay online, the voucher arrives by email in seconds, and the money goes straight to your bank. No commission, ever.</p>
<div class="pg-cta"><a class="pay-btn" href="/#book">Book a free demo</a><a class="plain" href="/#buy">Try the live demo</a></div>
<p class="pg-price">From <b>£99</b>, paid once. Live within 48 hours.</p>
</div></section>
<section class="pg-sec"><div class="wrap"><ul class="pg-cards">{cards}</ul></div></section>
<section class="pg-sec alt"><div class="wrap"><h2>How it works</h2><ol class="pg-steps">{''.join(f'<li><h3>{E(a)}</h3><p>{E(b)}</p></li>' for a, b in STEPS)}</ol></div></section>
<section class="pg-end"><div class="wrap"><h2>See your own voucher page in action</h2><p>A free 30 minute demo, from the first sale to the scan at your till.</p><a class="pay-btn" href="/#book">Book a free demo</a></div></section>
</main>
''' + foot()

os.makedirs(os.path.join(ROOT, 'gift-vouchers'), exist_ok=True)
open(os.path.join(ROOT, 'gift-vouchers', 'index.html'), 'w').write(hub())
for t in TRADES:
    assert len(t['title']) <= 62 and len(t['desc']) <= 160, (t['slug'], len(t['title']), len(t['desc']))
    open(os.path.join(ROOT, 'gift-vouchers', t['slug'] + '.html'), 'w').write(trade_page(t))
urls = ['/', '/gift-vouchers'] + [f'/gift-vouchers/{t["slug"]}' for t in TRADES]
open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls) + '</urlset>\n')
print('built', len(urls), 'pages')
