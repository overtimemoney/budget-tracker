/* Parser + totals engine. Pure functions, no network, no storage.
   Works in browser (window.PBT) and Node (module.exports) for tests. */
(function (root) {
'use strict';

var CATEGORIES = ['Dining','Groceries','Transport','Shopping','Bills & Utilities', 'Housing','Entertainment','Health','Travel','Income','Transfer','Other'];

/* Auto-categorize by merchant name: a built-in dictionary of chains plus
   generic words ("roadhouse", "hot pot", "bakery"), checked in order —
   Dining first so "Uber Eats" never reads as a ride, Travel before
   Transport so flights/hotels land in Travel, Bills before Shopping so
   "Amazon Prime" is a subscription, not a purchase. Anything unknown
   stays Other; the app additionally learns from the user's own category
   corrections (catMemory in app.js), so one fix teaches it that merchant
   forever. No AI, no network: merchant names never leave the phone. */
var RULES = [
  [/tst\*|toast\*|chipotle|mcdonald|starbucks|dunkin|tim hortons|peet|blue bottle|philz|dutch bros|caribou coffee|wendy|burger|pizza|pizzeria|taco|taqueria|burrito|sushi|kura|ramen|kyuramen|ippudo|mexican|thai|pho|bagel|bakery|paris baguette|bbq|barbecue|kbbq|hot pot|shabu|dim sum|izakaya|teriyaki|hibachi|benihana|eatery|diner|bistro|noodle|dumpling|tavern|brewery|brewpub|\bpub\b|roadhouse|steakhouse|steak|grill|kitchen|restaurant|cafe|coffee|espresso|panera|chick|chicken|wings|seafood|oyster|lobster|clam|poke|acai|smoothie|juice|deli|sandwich|soup|salad|sweetgreen|chopt|cava|subway|kfc|popeyes|wingstop|raising cane|five guys|shake shack|smashburger|whataburger|culver|in-n-out|qdoba|jersey mike|jimmy john|firehouse|potbelly|arby|sonic|dairy queen|baskin|cold stone|pinkberry|yogurtland|menchie|froyo|frozen yogurt|berryline|crumbl|insomnia|levain|krispy kreme|donut|doughnut|creamery|ice cream|gelato|gong cha|kung fu tea|sharetea|tiger sugar|chatime|molly tea|boba|bubble tea|\btea\b|pret|au bon pain|le pain|olive garden|applebee|chili's|red lobster|outback|longhorn|cheesecake factory|p\.?f\.? chang|ihop|denny|waffle house|cracker barrel|buffalo wild|hooters|first watch|duckfat|doordash|uber ?eats|grubhub|seamless|postmates|goldbelly|hello ?fresh|blue apron|dinner|lunch|brunch|breakfast|shawarma|shwarma/i,'Dining'],
  [/market basket|trader joe|whole foods|stop ?& ?shop|shaw'?s\b|hannaford|aldi|kroger|star market|h mart|99 ranch|wegmans|publix|safeway|albertsons|ralphs|vons|food lion|giant eagle|giant food|shoprite|key food|gristedes|morton williams|fairway|zabar|citarella|sprouts|fresh market|grocery outlet|bj'?s wholesale|sam'?s club|amazon fresh|foodtown|walmart grocery|instacart|grocery|supermarket|costco|meijer|hy-vee|winco|piggly/i,'Groceries'],
  [/delta|united air|american air|jetblue|southwest|alaska air|frontier air|spirit air|hawaiian air|british air|air france|lufthansa|virgin atlantic|aer lingus|icelandair|emirates|qatar air|cathay|airlines|flight|airbnb|vrbo|hotel|motel|hostel|resort|marriott|hilton|hyatt|sheraton|westin|doubletree|holiday inn|hampton inn|comfort inn|best western|la quinta|radisson|wyndham|expedia|booking\.com|hotels\.com|priceline|hotwire|kayak|orbitz|travelocity|cruise|royal caribbean/i,'Travel'],
  [/shell|exxon|mobil|bp |chevron|texaco|sunoco|citgo|speedway|sheetz|wawa|arco|valero|gas station|uber(?! ?eats)|lyft|mbta|charliecard|commuter rail|amtrak|greyhound|flixbus|megabus|peter pan bus|cj bus|bus lines|ferry|steamship|zipcar|turo|hertz|avis|budget rent|enterprise rent|alamo|sixt|parking|spothero|parkwhiz|toll|ezpass|e-zpass|ipass|fastrak|sunpass|chargepoint|evgo|supercharger|jiffy lube|valvoline|firestone|midas|pep boys|discount tire|city of .*\bpa(?:r|rk|rking)?\b/i,'Transport'],
  [/^rent$|rent payment|landlord|property management|mortgage|hoa\b|condo fee/i,'Housing'],
  [/electric|national grid|eversource|con ?ed|pseg|duke energy|pg&e|water bill|sewer|trash|waste management|comcast|xfinity|spectrum|optimum|verizon|at&t|t-mobile|mint mobile|cricket|boost mobile|frontier|centurylink|google fiber|starlink|internet|utility|insurance|geico|progressive|state farm|allstate|liberty mutual|usaa|amazon prime|prime video|apple\.com\/bill|icloud|google one|google storage|microsoft 365|adobe|notion|chatgpt|openai|anthropic|claude|github|cloudflare|godaddy|namecheap|vercel|netlify|supabase|digitalocean|heroku|amazon web|dropbox|1password|nordvpn|expressvpn|nytimes|new york times|washington post|wall street journal|boston globe|substack|patreon|audible|kindle unlimited|youtube premium/i,'Bills & Utilities'],
  [/amazon|target|walmart(?! grocery)|best buy|nike|apple store|etsy|ebay|home depot|lowe'?s\b|tj ?maxx|marshalls|wayfair|ikea|bed bath|crate & barrel|pottery barn|west elm|anthropologie|urban outfitters|zara|h&m|uniqlo|\bgap\b|old navy|banana republic|j\.crew|madewell|nordstrom|macy|bloomingdale|saks|neiman|sephora|ulta|lululemon|athleta|\brei\b|dick'?s sporting|foot locker|stockx|mercari|poshmark|depop|shein|temu|aliexpress|newegg|micro center|lego|barnes & noble|chewy|petco|petsmart|autozone|advance auto|harbor freight|ace hardware|true value|michaels|hobby lobby|dollar tree|dollar general|family dollar|five below|miniso|daiso|muji|tesolife|blue nile|jared|kay jewelers|zales|tiffany|cartier/i,'Shopping'],
  [/netflix|spotify|hulu|hbo|disney|paramount|peacock|apple tv|apple music|tidal|crunchyroll|movie|cinema|amc|regal|cinemark|imax|theater|theatre|broadway|concert|festival|comedy|improv|bowling|topgolf|mini golf|arcade|escape room|museum|aquarium|zoo\b|botanical|strawbery banke|steam|epic games|playstation|xbox|nintendo|roblox|twitch|ticketmaster|stubhub|seatgeek|vivid seats|eventbrite/i,'Entertainment'],
  [/cvs|walgreens|rite aid|duane reade|pharmacy|doctor|dental|dentist|orthodont|hospital|clinic|urgent care|minuteclinic|one medical|quest diagnostics|labcorp|therapy|therapist|counseling|optometrist|lenscrafters|chiropract|physical therapy|massage|\bspa\b|nail salon|barber|hair salon|great clips|supercuts|vitamin shoppe|gnc|iherb|gym|planet fitness|equinox|la fitness|ymca|crunch fitness|anytime fitness|orangetheory|soulcycle|peloton/i,'Health']
];
function categorize(merchant, source, direction) {
  if (direction === 'in') return 'Income';
  var m = String(merchant || '');
  for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(m)) return RULES[i][1];
  return 'Other';
}

function moneyToCents(s) {
  if (s == null) return null;
  var neg = /\(|^-|^-\$/.test(String(s).trim());
  var n = parseFloat(String(s).replace(/[^0-9.]/g, ''));
  if (isNaN(n)) return null;
  var c = Math.round(n * 100);
  return neg ? -c : c;
}
function todayISO(d) {
  d = d || new Date();
  var p = function (x) { return String(x).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
var MONTHS = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function extractDate(text, fallback) {
  var m = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + String(m[2]).padStart(2,'0') + '-' + String(m[3]).padStart(2,'0');
  m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) { var y = +m[3]; if (y < 100) y += 2000; return y + '-' + String(m[1]).padStart(2,'0') + '-' + String(m[2]).padStart(2,'0'); }
  m = text.match(/(\d{1,2})\/(\d{1,2})\b/);
  if (m) { var yr = new Date().getFullYear(); return yr + '-' + String(m[1]).padStart(2,'0') + '-' + String(m[2]).padStart(2,'0'); }
  m = text.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})(?:,\s*(\d{4}))?/i);
  if (m) return (m[3] ? +m[3] : new Date().getFullYear()) + '-' + String(MONTHS[m[1].slice(0,3).toLowerCase()] + 1).padStart(2,'0') + '-' + String(m[2]).padStart(2,'0');
  return fallback || todayISO();
}
function cleanMerchant(s) {
  var out = String(s || '').replace(/\s+/g, ' ')
    .replace(/\s+(was posted|was charged|has posted|posted to your account|on your card.*|ending in \d+.*)$/i, '')
    .replace(/\s+\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*$/, '')
    .replace(/[.·]+$/, '').trim();
  return out.slice(0, 60) || 'Unknown';
}
function detectSource(text) {
  if (/venmo/i.test(text)) return 'Venmo';
  if (/capital one/i.test(text)) return 'Capital One';
  if (/bank of america|bofa|bk of america/i.test(text)) return 'BofA';
  if (/gusto/i.test(text)) return 'Gusto';
  return 'Other';
}

/* The Venmo payment note (what the payment was for) sits in the email body on
   its own line, right before the "See transaction" link and after the amount
   (which may be split across lines: "$" / "28" / ". 00"). Walk up from that
   link, skipping amount debris; reaching the "You paid / paid you" header
   line means there is no note. */
function venmoNote(text) {
  var idx = text.search(/see transaction/i);
  if (idx < 0) return '';
  var before = text.slice(0, idx);
  // Fused rendering first: the app strips Venmo's HTML-only emails into
  // spaced-out runs ("$ 50 . 50 Sushi See transaction …") with no reliable
  // line breaks, so the note is whatever sits between the LAST amount
  // before the link and the link itself. Strict guards keep boilerplate
  // ("to your Venmo account", "Money credited…") from posing as a note.
  var amts = before.match(/\$\s*[\d,]+(?:\s*\.\s*|\.)\d{2}\s+([^\n$]+)/g);
  if (amts) {
    var last = amts[amts.length - 1].replace(/^\$\s*[\d,]+(?:\s*\.\s*|\.)\d{2}\s+/, '').trim();
    if (last && last.length <= 60 && !/paid|venmo account|transfer|money|transaction id|http/i.test(last)) return cleanMerchant(last);
  }
  var lines = before.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  for (var i = lines.length - 1; i >= 0; i--) {
    var L = lines[i];
    if (/^\$$/.test(L) || /^[\d,]+$/.test(L) || /^\.\s?\d{2}$/.test(L) || /^\$[\d,]+\.\d{2}$/.test(L) || /^\$\s?[\d,]+$/.test(L)) continue;
    if (/you paid|paid you|sent you|charged you/i.test(L)) return '';
    // Some renderings leave the "[" of the [See transaction] link behind as
    // its own line — bracket-only debris must be SKIPPED, not returned as
    // the note (that's how "One Ramen and Sushi" got lost). Test the raw
    // remainder, not cleanMerchant's output: it turns "" into "Unknown".
    var raw = L.replace(/\[|\]/g, '').trim();
    if (!raw) continue;
    if (/^venmo$/i.test(raw)) continue;
    return cleanMerchant(raw);
  }
  return '';
}

/* Parse ONE notification / text line into a txn draft, or null. */
function parseNotification(line, fallbackDate) {
  var text = String(line || '').trim();
  if (!text) return null;
  // Gusto payday email: the amount that matters is the "Check amount" (the
  // net deposit). Anchor on it so promo amounts elsewhere in the email (a
  // $800 referral gift card) are never picked up. The pay date is in the
  // subject; do NOT run extractDate over the whole body — it would grab the
  // pay-period start date instead.
  if (/gusto/i.test(text) && /getting paid today|check amount|paycheck amount|happy payday/i.test(text)) {
    // Gusto's layout varies by rendering: in the plain-text part the labels
    // come in a block first and the values after ("Check amount ## ... ##
    // Pay period ## ... $1,977.47 ... 2026-11-09 – 2026-11-22"), so the
    // amount can sit ~110 chars past its label. Take the FIRST $ amount in
    // a wide window after the label — in both layouts that's the check
    // amount (the $800 referral promo sits far below it). Dec 2026 format:
    // subject "Happy payday, Justin!", label renamed "Paycheck amount",
    // pay period as "Dec 7–20", no date in the subject (the email's own
    // date, passed as fallbackDate, is the pay date).
    var gm = text.match(/(?:check amount|paycheck amount)[\s\S]{0,400}?\$([\d,]+\.\d{2})/i);
    if (!gm) return null;
    var gd = text.match(/getting paid today\s*\((\d{1,2})\/(\d{1,2})\/(\d{4})\)/i);
    var gdate = gd ? gd[3] + '-' + String(gd[1]).padStart(2, '0') + '-' + String(gd[2]).padStart(2, '0') : (fallbackDate || todayISO());
    var per = text.match(/pay period[\s\S]{0,200}?(\d{4}-\d{2}-\d{2}\s*[–—-]\s*\d{4}-\d{2}-\d{2})/i) ||
              text.match(/pay period[\s\S]{0,60}?([A-Z][a-z]{2} \d{1,2}\s*[–—-]\s*(?:[A-Z][a-z]{2} )?\d{1,2})/i);
    return mk(gdate, Math.round(parseFloat(gm[1].replace(/,/g, '')) * 100), 'in', 'Paycheck', 'Gusto', per ? 'Pay period ' + per[1].replace(/\s+/g, ' ') : '');
  }
  var amtM = text.match(/\$\s?([\d,]+\.\d{2}|[\d,]+)/);
  if (!amtM) return null;
  var cents = Math.abs(moneyToCents(amtM[1]));
  if (!cents) return null;
  var source = detectSource(text);
  var date = extractDate(text, fallbackDate);
  var merchant = '', direction = 'out', m;

  // Paying your own Capital One / BofA card bill is moving money between your
  // own accounts — never new spending; the individual charges count instead.
  // Decisive signals only: "payment" in the subject (the first line of the
  // combined text) or an explicit payment-posted phrase in the body. A bare
  // /refund|deposit/ guard is NOT used — full email bodies carry boilerplate
  // ("manage your direct deposit…") that used to defeat this rule.
  var firstLine = text.split('\n')[0];
  if ((source === 'Capital One' || source === 'BofA') && /payment/i.test(text) &&
      (/payment/i.test(firstLine) || /payment (?:has |was )?(?:posted|received|made|scheduled)|thank you for your payment|card payment|autopay payment/i.test(text))) {
    return mk(date, cents, 'out', source + ' payment', source, '');
  }

  // Capital One per-transaction alert: "…on Nov. 20, 2026, at SQ *BERRYLINE,
  // a pending authorization or purchase in the amount of $4.95 was placed or
  // charged on your Savor Credit Card." Merchant and amount live only in
  // that sentence — without this branch the row used to fall back to the
  // artifact merchant "Capital One purchase". (Square names arrive as
  // "SQ *NAME", usually all caps, so they're title-cased for display.)
  if (source === 'Capital One' && (m = text.match(/\bat\s+(.+?),\s*a (?:pending authorization or )?purchase in the amount of \$([\d,]+\.\d{2})/i))) {
    var cm = cleanMerchant(m[1].replace(/^SQ\s*\*\s*/i, ''));
    if (/^[A-Z0-9 &.'-]+$/.test(cm)) cm = cm.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    return mk(date, Math.round(parseFloat(m[2].replace(/,/g, '')) * 100), 'out', cm, 'Capital One', '');
  }

  // Bank of America threshold alert: subject "Credit card transaction
  // exceeds alert limit you set" carries NO merchant or amount — both live
  // in the body's table ("Amount: $19.00 Date: December 23, 2026 Where:
  // AMTRAK .COM"). Without this branch the generic parser below grabbed
  // the whole subject+snippet run as the "merchant" (the colon branch's
  // capture spans lines), producing rows named after the alert itself.
  if (source === 'BofA' && /exceeds .*limit/i.test(text) && (m = text.match(/where:\s*(.+?)(?=\s+(?:view details|this may have occurred|if you made)\b|\n|$)/i))) {
    var bAmt = text.match(/amount:\s*\$\s*([\d,]+)\s*\.\s*(\d{2})/i);
    if (bAmt) {
      var bm = cleanMerchant(m[1].replace(/\s+\.(com|net|org)\b/i, '.$1')
        .replace(/\bMKTPLACE\b/i, 'Marketplace').replace(/\bPMTS\b/i, 'Payments'));
      if (/^[A-Z0-9 &.'-]+$/.test(bm)) bm = bm.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); })
        .replace(/\.(Com|Net|Org)\b/g, function (s) { return s.toLowerCase(); }).replace(/\bCj\b/g, 'CJ');
      var bDate = text.match(/date:\s*([A-Z][a-z]+ \d{1,2}, \d{4})/i);
      return mk(bDate ? extractDate(bDate[1], date) : date,
        parseInt(bAmt[1].replace(/,/g, ''), 10) * 100 + parseInt(bAmt[2], 10), 'out', bm, 'BofA', '');
    }
  }

  // Venmo: "X paid you $25.00 for ..." / "X paid your $25.00 request"
  if (/paid you/i.test(text) || /paid your \$[\d,.]+ request/i.test(text)) {
    // The payer's name precedes "paid you" — but Gmail's snippet can lead
    // with a fused "You paid X $Y X paid you …" run, whose capture is a
    // whole sentence, not a name (Christopher Sbalbi / Amy Xu, 2026-12-06).
    // Worse, when someone pays a REQUEST the snippet leads with the
    // account holder's own name ("Justin Suarez paid you $24.72 Tyler
    // Donnell paid you $ 24 . 72 …") while the subject names the real
    // payer ("Tyler Donnell paid your $24.72 request"). So the SUBJECT
    // (first line) is checked first and wins; only if it names nobody
    // does the search widen to the snippet/body. Pass 2: line-anchored
    // captures, validated.
    merchant = 'Venmo';
    var reqM = firstLine.match(/^(.+?) paid your \$[\d,.]+ request/i);
    if (reqM && reqM[1].length <= 40 && !/\$/.test(reqM[1])) merchant = cleanMerchant(reqM[1]);
    if (merchant === 'Venmo') {
      var nameM = firstLine.match(/([A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){0,2}) paid (?:you|your)\s*\$/)
               || text.match(/([A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){0,2}) paid you\s*\$/);
      if (nameM) merchant = cleanMerchant(nameM[1]);
    }
    if (merchant === 'Venmo') {
      var caps = text.match(/^(.+?)\s+paid you\b/gim) || [];
      for (var ci = 0; ci < caps.length; ci++) {
        var cand = cleanMerchant(caps[ci].replace(/\s+paid you\s*$/i, ''));
        if (cand && cand.length <= 40 && !/\$/.test(cand) && !/you paid/i.test(cand)) { merchant = cand; break; }
      }
    }
    direction = 'in'; source = 'Venmo';
    var noteM = text.match(/paid you[^$]*\$[\d,.]+\s*(?:for\s+)?(.+)$/i);
    var note = venmoNote(text);
    if (!note && noteM) {
      // One-liner subjects ("X paid you $25.00 for Pizza") only — a long
      // capture is email-body debris, not a note (the Kenny Ngo case:
      // "Sushi See transaction Money cre…" got stored as the note).
      var cand = cleanMerchant(noteM[1].replace(/\s+on venmo$/i, ''));
      if (cand.length <= 60 && !/see transaction|venmo account|http/i.test(cand)) note = cand;
    }
    if (/^(on|via) venmo$/i.test(note)) note = '';
    return mk(date, cents, direction, merchant, source, note);
  }
  if ((m = text.match(/you (?:paid|sent|charged)\s+(.*?)\s+\$/i))) {
    merchant = cleanMerchant(m[1]); direction = 'out'; if (/venmo/i.test(text)) source = 'Venmo';
    return mk(date, cents, direction, merchant, source, source === 'Venmo' ? venmoNote(text) : '');
  }
  // "Sebastien Torres paid $13.00 to your Venmo account." — money in from a
  // person (NOT a bank transfer, despite the follow-on sentence mentioning
  // transferring it to a bank).
  if (source === 'Venmo' && (m = text.match(/^(.+?) paid \$[\d,.]+ to your Venmo account/im))) {
    return mk(date, cents, 'in', cleanMerchant(m[1]), 'Venmo', venmoNote(text));
  }
  // Venmo cash-out to his own bank account: moving his own money, not a
  // payment to a person. Runs AFTER the person-payment branches above (so an
  // incoming "X paid $… to your Venmo account" email, which also mentions
  // transferring to a bank, is never mistaken for a cash-out) but BEFORE the
  // generic "$… to …" branch below, which would grab "your bank account" as
  // the merchant.
  if (source === 'Venmo' && /bank/i.test(text) && /(you (?:transferred|initiated)|your transfer|money is on its way|transfer is on its way)/i.test(text)) {
    return mk(date, cents, 'out', 'Bank transfer', 'Venmo', '');
  }
  if (/venmo/i.test(text) && (m = text.match(/\$[\d,.]+\s*(?:to|from)\s+(.+?)(?:\s+for\b|[.·]|$)/i))) {
    merchant = cleanMerchant(m[1]); direction = /from/i.test(text) ? 'in' : 'out'; source = 'Venmo';
    return mk(date, cents, direction, merchant, source, '');
  }
  // Refund / deposit / payment received
  if (/(refund|deposit|credited|payment received|direct dep|payroll|salary)/i.test(text)) direction = 'in';
  // Merchant after at/for
  if ((m = text.match(/\$[\d,.]+\s+(?:at|for|to)\s+([^.·\n]+?)(?:\s+on\s+|\s+ending|\.|$)/i))) merchant = cleanMerchant(m[1]);
  else if ((m = text.match(/(?:charge of|purchase of|spent|charged)\s+\$[\d,.]+\s+(?:at\s+)?([^.·\n]+?)(?:\.|$)/i))) merchant = cleanMerchant(m[1]);
  else if ((m = text.match(/^([^:$\n]+?)\s*[:\-]\s*\$/m))) merchant = cleanMerchant(m[1].replace(/alert|notification|bank of america|capital one/gi, ''));
  // A merchant capture that's a whole sentence (or the alert's own subject
  // text) is parser debris, not a name — fall back to an honest placeholder
  // rather than filing a row named after the email (the BofA threshold
  // alerts did exactly this before their dedicated branch above).
  if (!merchant || merchant.length > 45 || /exceeds .*limit|alert limit you set/i.test(merchant) ||
      /^(bank of america|capital one|bofa|alert)$/i.test(merchant)) merchant = source !== 'Other' ? source + ' purchase' : 'Purchase';
  return mk(date, cents, direction, merchant, source, '');
}
function mk(date, cents, direction, merchant, source, note) {
  var cat = categorize(source === 'Venmo' ? merchant + ' ' + (note || '') : merchant, source, direction);
  if ((source === 'Capital One' || source === 'BofA') && /payment/i.test(merchant)) cat = 'Transfer'; // paying your own card is not spending or income
  else if (source === 'Venmo' && /bank transfer/i.test(merchant)) cat = 'Transfer'; // Venmo cash-out to his own bank is not spending or income
  else if (direction === 'in') cat = 'Income';
  if ((merchant === 'Purchase' || merchant === 'Unknown') && direction === 'in') merchant = 'Deposit';
  return { date: date, cents: cents, direction: direction, merchant: merchant, source: source, category: cat, note: note || '' };
}

/* Bulk paste: one notification per line. Reports parsed AND skipped — never silent. */
function parseBulk(text, fallbackDate) {
  var whole = String(text || '').trim();
  // A pasted FULL email (a Venmo receipt with its "See transaction" link, or a
  // Gusto payday email with its "Check amount") is ONE transaction spread over
  // many lines — line-by-line parsing would shred it and lose the note, the
  // date, and the source, which all live on their own lines. Parse it whole.
  if (whole.indexOf('\n') >= 0 && (/see transaction/i.test(whole) || /check amount/i.test(whole))) {
    var one = parseNotification(whole, fallbackDate);
    if (one) return { txns: [one], skipped: [], totalLines: 1 };
  }
  var lines = whole.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
  var out = [], skipped = [];
  lines.forEach(function (l) { var t = parseNotification(l, fallbackDate); if (t) out.push(t); else skipped.push(l); });
  return { txns: out, skipped: skipped, totalLines: lines.length };
}

/* ---- CSV ---- */
function parseCSVText(text) {
  var rows = [], row = [], cur = '', q = false;
  text = String(text || '');
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (q) { if (ch === '"') { if (text[i+1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i+1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.length > 1 || row[0] !== '') rows.push(row);
  return rows;
}
function parseCSV(text) {
  var rows = parseCSVText(text).filter(function (r) { return r.join('').trim(); });
  if (rows.length < 2) return { txns: [], skipped: rows.length, format: 'unknown' };
  // Find header row within first 6 rows
  var hi = -1, hdr = null;
  for (var r = 0; r < Math.min(6, rows.length); r++) {
    var j = rows[r].join(',').toLowerCase();
    if (/date/.test(j) && /(description|name|note|from|merchant)/.test(j)) { hi = r; hdr = rows[r].map(function (h) { return h.trim().toLowerCase(); }); break; }
  }
  if (hi < 0) return { txns: [], skipped: rows.length, format: 'unknown' };
  function col() { for (var a = 0; a < arguments.length; a++) { var ix = hdr.indexOf(arguments[a]); if (ix >= 0) return ix; } return -1; }
  function colLike(re) { for (var i = 0; i < hdr.length; i++) if (re.test(hdr[i])) return i; return -1; }
  var isVenmo = hdr.indexOf('from') >= 0 && colLike(/amount/) >= 0 && /venmo|note/.test(hdr.join(','));
  var iDate = col('transaction date', 'posted date', 'date', 'datetime') >= 0 ? (col('transaction date') >= 0 ? col('transaction date') : colLike(/date/)) : colLike(/date/);
  var iDesc = col('description', 'name', 'note', 'details');
  var iFrom = col('from'), iTo = col('to');
  var iAmt = colLike(/^amount/);
  var iDebit = col('debit'), iCredit = col('credit');
  var format = isVenmo ? 'Venmo' : (iDebit >= 0 || iCredit >= 0 ? 'Capital One' : (iAmt >= 0 ? 'BofA / generic' : 'generic'));
  var source = isVenmo ? 'Venmo' : (format === 'Capital One' ? 'Capital One' : 'BofA');
  var txns = [], skipped = 0;
  for (var k = hi + 1; k < rows.length; k++) {
    var cells = rows[k];
    var date = extractDate(cells[iDate] || '', null);
    if (!cells[iDate] || date === todayISO() && !/\d/.test(cells[iDate])) { skipped++; continue; }
    var cents = null, direction = 'out', merchant = '';
    if (isVenmo) {
      cents = moneyToCents(cells[iAmt]);
      if (cents == null) { skipped++; continue; }
      direction = cents < 0 ? 'out' : 'in'; cents = Math.abs(cents);
      merchant = cleanMerchant(direction === 'out' ? (cells[iTo] || cells[iDesc]) : (cells[iFrom] || cells[iDesc]));
    } else if (iDebit >= 0 || iCredit >= 0) {
      var d = moneyToCents(cells[iDebit]), c = moneyToCents(cells[iCredit]);
      if (d) { cents = Math.abs(d); direction = 'out'; } else if (c) { cents = Math.abs(c); direction = 'in'; }
      if (!cents) { skipped++; continue; }
      merchant = cleanMerchant(cells[iDesc]);
    } else {
      cents = moneyToCents(cells[iAmt]);
      if (cents == null) { skipped++; continue; }
      direction = cents < 0 ? 'out' : 'in';
      if (/bank of america/i.test(text.slice(0, 500))) direction = cents < 0 ? 'out' : 'in';
      cents = Math.abs(cents); merchant = cleanMerchant(cells[iDesc]);
    }
    if (!merchant) { skipped++; continue; }
    txns.push(mk(date, cents, direction, merchant, source, ''));
  }
  return { txns: txns, skipped: skipped, format: format };
}

/* ---- Dedup + totals (totals always recomputed fresh from the txn list) ---- */
function hashTxn(t) {
  return [t.date, t.cents, String(t.merchant || '').toLowerCase().replace(/[^a-z0-9]/g, ''), t.source, t.direction].join('|');
}
function dedup(existing, incoming) {
  var seen = {}, added = [], dupes = 0;
  existing.forEach(function (t) { seen[hashTxn(t)] = 1; });
  incoming.forEach(function (t) { var h = hashTxn(t); if (seen[h]) dupes++; else { seen[h] = 1; added.push(t); } });
  return { added: added, dupes: dupes };
}
function periodRange(kind, anchorISO) {
  var a = new Date(anchorISO + 'T12:00:00');
  var p = function (x) { return String(x).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  if (kind === 'month') {
    var s = new Date(a.getFullYear(), a.getMonth(), 1), e = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    return { start: iso(s), end: iso(e), days: e.getDate() };
  }
  var dow = (a.getDay() + 6) % 7; // Monday start
  var s2 = new Date(a); s2.setDate(a.getDate() - dow);
  var e2 = new Date(s2); e2.setDate(s2.getDate() + 6);
  return { start: iso(s2), end: iso(e2), days: 7 };
}
function totals(txns, range) {
  var spent = 0, income = 0, byCat = {}, byDay = {}, byDayNoBills = {};
  // byDayNoBills mirrors byDay minus the fixed-cost categories, so the
  // "Include bills" switch can drive the daily bars too (2026-12-26:
  // Justin caught the bars ignoring the switch — Dec 1 stayed $1,244.87
  // with bills off, dwarfing every other day).
  function isBillsCat(c) { return c === 'Housing' || c === 'Bills & Utilities'; }
  var byId = {}; txns.forEach(function (t) { byId[t.id] = t; });
  // Linked offsets ("counteracts"): a money-in txn tied to a specific
  // expense pays THAT expense down — the target's category and day take
  // the reduction, not the reimbursement's. Sum them per target first.
  var linkedBack = {};
  txns.forEach(function (t) {
    if (t.omitted || t.date < range.start || t.date > range.end) return;
    if (t.direction === 'in' && t.offset && t.offsetFor && byId[t.offsetFor]) linkedBack[t.offsetFor] = (linkedBack[t.offsetFor] || 0) + t.cents;
  });
  txns.forEach(function (t) {
    if (t.omitted) return; // omitted transactions never count and are hidden from lists
    if (t.date < range.start || t.date > range.end) return;
    if (t.direction === 'out' && t.category !== 'Transfer') {
      var back = Math.min(linkedBack[t.id] || 0, t.cents);
      var excess = (linkedBack[t.id] || 0) - back; // reimbursed beyond the charge: pays down total spending only
      spent += (t.cents - back) - excess;
      byCat[t.category] = (byCat[t.category] || 0) + (t.cents - back);
      byDay[t.date] = (byDay[t.date] || 0) + (t.cents - back);
      if (!isBillsCat(t.category)) byDayNoBills[t.date] = (byDayNoBills[t.date] || 0) + (t.cents - back);
    }
    else if (t.direction === 'in' && t.category !== 'Transfer') {
      if (t.offset) { // money back that pays down spending instead of counting as income
        var tgt = t.offsetFor ? byId[t.offsetFor] : null;
        if (tgt && !tgt.omitted && tgt.date >= range.start && tgt.date <= range.end) {
          // fully handled against the target above (cap + excess there)
        } else if (tgt) {
          spent -= t.cents; // target outside this period: total-only fallback
        } else {
          spent -= t.cents;
          if (t.category !== 'Income') { byCat[t.category] = (byCat[t.category] || 0) - t.cents; byDay[t.date] = (byDay[t.date] || 0) - t.cents;
            if (!isBillsCat(t.category)) byDayNoBills[t.date] = (byDayNoBills[t.date] || 0) - t.cents; }
        }
      } else income += t.cents;
    }
    else if (t.category === 'Transfer') { /* transfers tracked in list, excluded from spent/income */ }
  });
  return { spent: spent, income: income, net: income - spent, byCat: byCat, byDay: byDay, byDayNoBills: byDayNoBills };
}

/* ---- Gmail alert emails (used by the direct Gmail sync) ----
   Mirrors the subject rules of the Luna-side scanner: only completed payments
   count; requests, cancellations, comments, statements and marketing are out. */
var GMAIL_SENDERS = ['venmo@venmo.com', 'capitalone@notification.capitalone.com', 'onlinebanking@ealerts.bankofamerica.com', 'gustonoreply@gusto.com'];
function gmailSearchQuery(sinceISO) {
  var d = new Date(sinceISO + 'T12:00:00');
  var p = function (x) { return String(x).padStart(2, '0'); };
  return 'from:(' + GMAIL_SENDERS.join(' OR ') + ') after:' + d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate());
}
function parseGmailAlert(from, subject, dateISO) {
  var subj = String(subject || '').trim();
  var sender = String(from || '').toLowerCase();
  var date = dateISO || todayISO();
  if (!subj) return null;
  var low = subj.toLowerCase();
  var skip = ['request', 'cancel', 'comment', 'history', 'statement', 'security', 'rewards', 'autopay', 'password', 'verification', 'sign-in', 'sign in'];
  for (var i = 0; i < skip.length; i++) if (low.indexOf(skip[i]) >= 0) return null;
  var m;
  if (sender.indexOf('gusto') >= 0) {
    // Payday subjects carry no amount — return null so the sync fetches the
    // full email and parseNotification reads the Check amount from the body.
    // Non-payday Gusto mail (welcome notes etc.) also lands here and is
    // ignored by parseNotification, which requires the payday markers.
    return null;
  }
  if (sender.indexOf('venmo') >= 0) {
    // Person payments: return null so the sync fetches the full email and
    // parseNotification can read the payment note (the item line — what the
    // payment was for) from the body. The subject alone has no note.
    if (/^You paid .+? \$[\d,]+\.\d{2}/.test(subj)) return null;
    if (/^.+? paid \$[\d,]+\.\d{2} to your Venmo account/.test(subj)) return null;
    if (/^.+? paid (?:you )?\$[\d,]+\.\d{2}/.test(subj)) return null;
    if (/^.+? paid your \$[\d,]+\.\d{2} request/.test(subj)) return null; // request paid: body carries the note
    if (/bank/i.test(subj) && (m = subj.match(/transfer\w*\s+(?:of\s+)?\$([\d,]+\.\d{2})/i))) return mk(date, Math.round(parseFloat(m[1].replace(/,/g, '')) * 100), 'out', 'Bank transfer', 'Venmo', '');
    return null;
  }
  var src = sender.indexOf('capitalone') >= 0 ? 'Capital One' : (sender.indexOf('bankofamerica') >= 0 ? 'BofA' : null);
  if (src) {
    if ((m = subj.match(/\$([\d,]+\.\d{2})\s+(?:charge|spent|purchase)[^$]*?(?:at|from)\s+(.+)$/i))) {
      var draft = mk(date, Math.round(parseFloat(m[1].replace(/,/g, '')) * 100), 'out', cleanMerchant(m[2]), src, '');
      draft.category = categorize(draft.merchant, src, 'out');
      return draft;
    }
    // Fall back to the generic notification parser for other bank subject shapes.
    var g = parseNotification(subj + ' ' + src, date);
    if (g) { g.source = src; if (g.category === 'Transfer' && !/payment/i.test(subj)) g.category = categorize(g.merchant, src, g.direction); return g; }
  }
  return null;
}
function decodeBase64Url(data) {
  var b64 = String(data || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
  var bin = atob(b64);
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

var api = { CATEGORIES: CATEGORIES, categorize: categorize, moneyToCents: moneyToCents, todayISO: todayISO, extractDate: extractDate, parseNotification: parseNotification, parseBulk: parseBulk, parseCSV: parseCSV, parseCSVText: parseCSVText, hashTxn: hashTxn, dedup: dedup, periodRange: periodRange, totals: totals, GMAIL_SENDERS: GMAIL_SENDERS, gmailSearchQuery: gmailSearchQuery, parseGmailAlert: parseGmailAlert, decodeBase64Url: decodeBase64Url, venmoNote: venmoNote };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.PBT = api;
})(typeof window !== 'undefined' ? window : globalThis);
