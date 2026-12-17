/* Tindahan Ko: inventory, sales, Cart, debts (utang) and settings for a sari-sari store.
   Written in plain ES5 (var + function, no arrow functions, no template strings)
   so it also runs on old Android phones.

   Everything is saved in localStorage as TEXT (JSON). Money is kept in centavos
   (whole numbers) so there are no 0.1 + 0.2 mistakes. All text from the user is
   shown with textContent, never innerHTML. */
(function () {
  "use strict";

  var KEYS = {
    products: "tindahan.products.v1",
    sales: "tindahan.sales.v1",
    debts: "tindahan.debts.v1",
    cart: "tindahan.cart.v1",
    settings: "tindahan.settings.v1"
  };
  var KEEP_DAYS = 90; // older sales are dropped so the storage never gets too big
  var DAY = 24 * 60 * 60 * 1000;
  var MAX_FILE = 5 * 1024 * 1024;
  var VIEWS = ["home", "sell", "products", "form", "low", "today", "debts", "customer", "settings"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var SAMPLES = [
    { name: "Lucky Me Pancit Canton", price: 1600, cost: 1300, stock: 24, low: 6 },
    { name: "Kape 3-in-1", price: 800, cost: 600, stock: 40, low: 10 },
    { name: "Itlog (1 pc)", price: 1000, cost: 800, stock: 3, low: 6 },
    { name: "Asukal (1/4 kilo)", price: 2500, cost: 2000, stock: 12, low: 4 },
    { name: "Sabon (1 bar)", price: 2000, cost: 1600, stock: 0, low: 3 }
  ];

  /* ---------- Bisaya words. Tagalog is the key; {n} is a number. ---------- */
  var CEB = {
    "← Balik": "← Balik",
    "Tindahan Ko": "Akong Tindahan",
    "Benta ngayon": "Baligya karon",
    "Magbenta": "Magbaligya",
    "Mga Paninda": "Mga Paninda",
    "Mga Benta Ngayon": "Mga Baligya Karon",
    "Mga Utang": "Mga Utang",
    "Mga Setting": "Mga Setting",
    "Pindutin ang paninda.": "I-tap ang paninda.",
    "Hanapin": "Pangita",
    "Magdagdag ng Paninda": "Dugang og Paninda",
    "+ Magdagdag ng Paninda": "+ Dugang og Paninda",
    "Tapos Na": "Human Na",
    "Wala pang paninda.": "Wala pay paninda.",
    "Wala pang paninda. Magdagdag muna.": "Wala pay paninda. Dugang una.",
    "Walang nahanap.": "Walay nakita.",
    "Gamitin ang halimbawa": "Gamita ang sample",
    "Ayusin ang Paninda": "Ayoha ang Paninda",
    "Pangalan ng paninda": "Ngalan sa paninda",
    "Puhunan (₱) - pwedeng iwanan": "Puhunan (₱) - pwede dili ibutang",
    "Ilan ang natira?": "Pila ang nahabilin?",
    "Ipaalala kapag natira na lang": "Pahinumdomi ko kung nahabilin na lang",
    "Burahin ang paninda": "Papasa ang paninda",
    "Malapit Nang Maubos": "Hapit Na Maubos",
    "Pindutin para dagdagan ang stock.": "I-tap aron dugangan ang stock.",
    "Walang kulang na paninda. Magaling!": "Walay kulang nga paninda. Maayo!",
    "Kabuuan": "Total",
    "Tubo ngayon": "Kita karon",
    "Kasama lang ang paninda na may puhunan.": "Apil ra ang paninda nga naay puhunan.",
    "Wala pang benta ngayon.": "Wala pay baligya karon.",
    "Kabuuang utang": "Total nga utang",
    "Pindutin ang pangalan para magbayad.": "I-tap ang ngalan aron mobayad.",
    "Walang utang. Magaling!": "Walay utang. Maayo!",
    "Para magtala ng utang: Magbenta, idagdag sa Cart, piliin ang Utang.": "Aron magtala og utang: Magbaligya, idugang sa Cart, pilia ang Utang.",
    "Natitirang utang": "Nahabilin nga utang",
    "Magkano ang binayad?": "Pila ang gibayad?",
    "Bayad lahat": "Bayad tanan",
    "Kasaysayan": "Kasaysayan",
    "Laki ng letra": "Gidak-on sa letra",
    "Malaki": "Dako",
    "Wika": "Pinulongan",
    "English lang": "English ra",
    "Kulay": "Kolor",
    "Maliwanag": "Hayag",
    "Madilim": "Ngitngit",
    "Ayon sa phone": "Sama sa phone",
    "Backup ng datos": "Backup sa datos",
    "Ang datos ay nasa phone na ito lang. I-save ang backup at itago sa ligtas na lugar (halimbawa: i-send sa sarili mo).":
      "Ang datos naa ra sa kini nga phone. I-save ang backup ug tipigi sa luwas nga lugar (pananglitan: i-send sa imong kaugalingon).",
    "Hindi ma-save. Mawawala ang datos.": "Dili ma-save. Mawala ang datos.",
    "Ilan?": "Pila?",
    "Kanselahin": "Kanselahon",
    "IBENTA": "IBALIGYA",
    "Idagdag sa Cart": "Idugang sa Cart",
    "Paano ang bayad?": "Unsaon ang bayad?",
    "Pangalan ng may utang": "Ngalan sa utangan",
    "IBENTA LAHAT": "IBALIGYA TANAN",
    "Alisin lahat sa Cart": "Tangtanga tanan sa Cart",
    "Hindi": "Dili",
    "May {n} paninda na malapit nang maubos": "Naay {n} ka paninda nga hapit na maubos",
    "Ubos na": "Ubos na",
    "Natira: {n}": "Nahabilin: {n}",
    "Mababa na": "Mubo na",
    "Nabenta na!": "Nabaligya na!",
    "Ibalik (mali ang benta)": "Ibalik (sayop ang baligya)",
    "Alisin": "Tangtanga",
    "Kulang ang stock": "Kulang ang stock",
    "Kanselahin ang benta": "Kanselahon ang baligya",
    "Maglagay ng bilang.": "Butangi og numero.",
    "Kulang ang stock sa listahan (natira: {n}). Pwede pa ring ibenta.": "Kulang ang stock sa listahan (nahabilin: {n}). Pwede pa gihapon ibaligya.",
    "isa": "usa",
    "{n} benta": "{n} ka baligya",
    "Tingnan ang Cart ({n})": "Tan-awa ang Cart ({n})",
    "Utang ni": "Utang ni",
    "Ilagay ang pangalan ng paninda.": "Ibutang ang ngalan sa paninda.",
    "Meron nang ganitong paninda.": "Naa na ni nga paninda.",
    "Ilagay ang presyo. Halimbawa: 15 o 15.50": "Ibutang ang presyo. Pananglitan: 15 o 15.50",
    "Mali ang puhunan. Halimbawa: 12 o 12.50": "Sayop ang puhunan. Pananglitan: 12 o 12.50",
    "Ilagay kung ilan ang natira. Pwedeng 0.": "Ibutang kung pila ang nahabilin. Pwede 0.",
    "Ilagay ang bilang para sa paalala. Pwedeng 0.": "Ibutang ang numero para sa pahibalo. Pwede 0.",
    "Ilagay ang pangalan ng may utang.": "Ibutang ang ngalan sa utangan.",
    "Ilagay ang halagang binayad.": "Ibutang ang kantidad nga gibayad.",
    "Sobra sa utang ang bayad.": "Sobra ang bayad sa utang.",
    "Na-save na!": "Na-save na!",
    "Nabura na.": "Napapas na.",
    "Bayad na lahat!": "Bayad na tanan!",
    "Na-save na ang backup file.": "Na-save na ang backup file.",
    "Naibalik na ang backup.": "Nabalik na ang backup.",
    "Nadagdag ang halimbawang paninda.": "Nadugang ang sample nga paninda.",
    "Naibalik na ang benta.": "Nabalik na ang baligya.",
    "Nakansela na ang benta.": "Nakansela na ang baligya.",
    "Hindi ito tamang backup file.": "Dili kini husto nga backup file.",
    "Masyadong malaki ang file.": "Dako ra kaayo ang file.",
    "Burahin ang paninda?": "Papason ang paninda?",
    "Oo, burahin": "Oo, papasa",
    "Kanselahin ang benta?": "Kanselahon ang baligya?",
    "Oo, kanselahin": "Oo, kanselahon",
    "Alisin lahat sa Cart?": "Tangtangon tanan sa Cart?",
    "Oo, alisin": "Oo, tangtanga",
    "Palitan ang lahat ng datos?": "Ilisan ang tanang datos?",
    "Oo, palitan": "Oo, ilisan",
    "Bayad": "Bayad"
  };

  var settings = { size: "large", lang: "tl", theme: "auto" };
  var products = [];
  var sales = [];
  var debts = []; // utang ledger: {kind:"utang"|"bayad", amount (+ owed, - paid), key, name, bill, note, ts}
  var cart = []; // [{pid, qty}]
  var cartPay = "cash";
  var currentView = "home";
  var formId = null; // product being edited, or null for a new one
  var custKey = null; // customer shown on the customer screen
  var sheetProduct = null;
  var lastBill = null; // the sale that can still be undone from the Sell screen
  var flash = null; // {tl, en}
  var confirmAction = null;
  var canHistory = true;

  /* ---------- small helpers ---------- */
  function $(id) {
    return document.getElementById(id);
  }
  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }
  function t(key, n) {
    var s = settings.lang === "ceb" && CEB[key] ? CEB[key] : key;
    return n === undefined ? s : s.replace("{n}", n);
  }
  // one line of text: first language, a dot, English (or English only)
  function line(tl, en, n) {
    return settings.lang === "en" ? en : t(tl, n) + " · " + en;
  }
  // first language on top (big), English under it (smaller)
  function bi(tl, en, n) {
    var wrap = make("span", "bi");
    var first = make("span", "tl", t(tl, n));
    first.setAttribute("data-dyn", "1");
    wrap.appendChild(first);
    wrap.appendChild(make("span", "en", en));
    return wrap;
  }
  function setBi(tlId, enId, tl, en, n) {
    $(tlId).textContent = t(tl, n);
    $(enId).textContent = en;
  }
  function peso(centavos) {
    var neg = centavos < 0;
    var c = Math.abs(centavos);
    var whole = Math.floor(c / 100);
    var cents = c % 100;
    var text = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + "₱" + text + "." + (cents < 10 ? "0" : "") + cents;
  }
  function parseWhole(text) {
    var s = String(text).replace(/\s/g, "");
    if (!/^\d{1,9}$/.test(s)) return null;
    return parseInt(s, 10);
  }
  // "15", "15.50", "15,50" and "1,500.00" all work. Returns centavos or null.
  function parsePrice(text) {
    var s = String(text).replace(/[₱\s]/g, "");
    if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) {
      s = s.replace(/,/g, "");
    } else {
      s = s.replace(",", ".");
    }
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
    return Math.round(parseFloat(s) * 100);
  }
  function cleanName(text) {
    return String(text).replace(/\s+/g, " ").replace(/^ | $/g, "");
  }
  function keyOf(name) {
    return cleanName(name).toLowerCase();
  }
  function newId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function sameDay(ts, now) {
    var a = new Date(ts);
    var b = new Date(now);
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
  function timeText(ts) {
    var d = new Date(ts);
    var h = d.getHours();
    var m = d.getMinutes();
    var ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return h + ":" + (m < 10 ? "0" : "") + m + " " + ampm;
  }
  function dateText(ts) {
    var d = new Date(ts);
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + timeText(ts);
  }
  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate();
  }
  function announce(text) {
    $("announce").textContent = "";
    $("announce").textContent = text;
  }
  function byName(a, b) {
    var x = a.name.toLowerCase();
    var y = b.name.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  function isLow(p) {
    return p.stock <= p.low;
  }
  function findProduct(id) {
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === id) return products[i];
    }
    return null;
  }

  /* ---------- storage ---------- */
  function isNum(x) {
    return typeof x === "number" && isFinite(x);
  }
  function isGoodProduct(p) {
    return p && typeof p.id === "string" && typeof p.name === "string" && isNum(p.price) && isNum(p.stock) && isNum(p.low);
  }
  function isGoodSale(s) {
    return s && typeof s.id === "string" && typeof s.name === "string" && isNum(s.qty) && isNum(s.total) && isNum(s.ts);
  }
  function isGoodDebt(d) {
    return d && typeof d.id === "string" && typeof d.key === "string" && typeof d.name === "string" && isNum(d.amount) && isNum(d.ts);
  }
  function isGoodCartLine(c) {
    return c && typeof c.pid === "string" && isNum(c.qty) && c.qty > 0;
  }
  function filterList(data, test) {
    var out = [];
    if (!(data instanceof Array)) return out;
    for (var i = 0; i < data.length; i++) {
      if (test(data[i])) out.push(data[i]);
    }
    return out;
  }
  function readJson(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function fixLists() {
    var i;
    for (i = 0; i < products.length; i++) {
      if (!isNum(products[i].cost)) products[i].cost = 0;
    }
    var cutoff = Date.now() - KEEP_DAYS * DAY;
    var kept = [];
    for (i = 0; i < sales.length; i++) {
      if (sales[i].ts < cutoff) continue;
      if (!isNum(sales[i].cost)) sales[i].cost = 0;
      if (!isNum(sales[i].price)) sales[i].price = Math.round(sales[i].total / Math.max(1, sales[i].qty));
      if (typeof sales[i].bill !== "string") sales[i].bill = sales[i].id;
      kept.push(sales[i]);
    }
    sales = kept;
  }
  function save() {
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(products));
      localStorage.setItem(KEYS.sales, JSON.stringify(sales));
      localStorage.setItem(KEYS.debts, JSON.stringify(debts));
      localStorage.setItem(KEYS.cart, JSON.stringify(cart));
      $("storage-note").hidden = true;
      return true;
    } catch (e) {
      $("storage-note").hidden = false;
      return false;
    }
  }
  function saveSettings() {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch (e) {
      $("storage-note").hidden = false;
    }
  }
  function load() {
    products = filterList(readJson(KEYS.products), isGoodProduct);
    sales = filterList(readJson(KEYS.sales), isGoodSale);
    debts = filterList(readJson(KEYS.debts), isGoodDebt);
    cart = filterList(readJson(KEYS.cart), isGoodCartLine);
    fixLists();
    var s = readJson(KEYS.settings);
    if (s) {
      if (s.size === "large" || s.size === "normal") settings.size = s.size;
      if (s.lang === "tl" || s.lang === "ceb" || s.lang === "en") settings.lang = s.lang;
      if (s.theme === "light" || s.theme === "dark" || s.theme === "auto") settings.theme = s.theme;
    }
  }

  /* ---------- language, text size and colors ---------- */
  function applyStaticText() {
    var els = document.querySelectorAll(".tl");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.hasAttribute("data-dyn")) continue;
      var key = el.getAttribute("data-key");
      if (key === null) {
        key = el.textContent;
        el.setAttribute("data-key", key);
      }
      el.textContent = t(key);
    }
  }
  function applySettings() {
    var root = document.documentElement;
    root.className = "size-" + settings.size + " lang-" + settings.lang + " theme-" + settings.theme;
    root.setAttribute("lang", settings.lang === "en" ? "en" : settings.lang === "ceb" ? "ceb" : "fil");
    applyStaticText();
  }

  /* ---------- numbers shown on screen ---------- */
  function todaySales() {
    var now = Date.now();
    var list = [];
    for (var i = 0; i < sales.length; i++) {
      if (sameDay(sales[i].ts, now)) list.push(sales[i]);
    }
    return list;
  }
  function todayStats() {
    var list = todaySales();
    var r = { total: 0, credit: 0, profit: 0, hasCost: false };
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      r.total += s.total;
      if (s.credit) r.credit += s.total;
      if (s.cost > 0) {
        r.hasCost = true;
        r.profit += (s.price - s.cost) * s.qty;
      }
    }
    return r;
  }
  function lowProducts() {
    var list = [];
    for (var i = 0; i < products.length; i++) {
      if (isLow(products[i])) list.push(products[i]);
    }
    list.sort(function (a, b) {
      return a.stock - b.stock || byName(a, b);
    });
    return list;
  }
  // who owes how much: [{key, name, bal, last}], biggest first (only people who still owe)
  function balances() {
    var map = {};
    var order = [];
    for (var i = 0; i < debts.length; i++) {
      var d = debts[i];
      if (!map[d.key]) {
        map[d.key] = { key: d.key, name: d.name, bal: 0, last: 0 };
        order.push(d.key);
      }
      map[d.key].bal += d.amount;
      if (d.ts >= map[d.key].last) map[d.key].last = d.ts; // the name stays as first typed
    }
    var list = [];
    for (var j = 0; j < order.length; j++) {
      if (map[order[j]].bal > 0) list.push(map[order[j]]);
    }
    list.sort(function (a, b) {
      return b.bal - a.bal;
    });
    return list;
  }
  function balanceOf(key) {
    var sum = 0;
    for (var i = 0; i < debts.length; i++) {
      if (debts[i].key === key) sum += debts[i].amount;
    }
    return sum;
  }
  function totalOwed() {
    var list = balances();
    var sum = 0;
    for (var i = 0; i < list.length; i++) sum += list[i].bal;
    return sum;
  }
  function recentCustomers() {
    var seen = {};
    var out = [];
    for (var i = debts.length - 1; i >= 0 && out.length < 6; i--) {
      if (!seen[debts[i].key]) {
        seen[debts[i].key] = true;
        out.push(debts[i].name);
      }
    }
    return out;
  }

  /* ---------- the Cart ---------- */
  function cartLines() {
    var lines = [];
    var keep = [];
    for (var i = 0; i < cart.length; i++) {
      var p = findProduct(cart[i].pid);
      if (p) {
        lines.push({ p: p, qty: cart[i].qty });
        keep.push(cart[i]);
      }
    }
    cart = keep; // forget products that were deleted
    return lines;
  }
  function cartTotal(lines) {
    var sum = 0;
    for (var i = 0; i < lines.length; i++) sum += lines[i].p.price * lines[i].qty;
    return sum;
  }
  function cartCount(lines) {
    var n = 0;
    for (var i = 0; i < lines.length; i++) n += lines[i].qty;
    return n;
  }
  function addToCart(pid, qty) {
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].pid === pid) {
        cart[i].qty = Math.min(999, cart[i].qty + qty);
        return;
      }
    }
    cart.push({ pid: pid, qty: qty });
  }

  /* ---------- screens ---------- */
  function showFlash(el) {
    if (flash) {
      clear(el);
      var wrap = make("span", "bi");
      wrap.appendChild(make("span", "tl", "✓ " + t(flash.tl)));
      wrap.lastChild.setAttribute("data-dyn", "1");
      wrap.appendChild(make("span", "en", flash.en));
      el.appendChild(wrap);
      el.hidden = false;
      announce(line(flash.tl, flash.en));
      flash = null;
    } else {
      el.hidden = true;
    }
  }

  function renderHome() {
    $("home-total").textContent = peso(todayStats().total);
    var low = lowProducts();
    var btn = $("home-low");
    if (low.length === 0) {
      btn.hidden = true;
    } else {
      btn.hidden = false;
      setBi(
        "home-low-tl",
        "home-low-en",
        "May {n} paninda na malapit nang maubos",
        low.length + (low.length === 1 ? " product is" : " products are") + " running low",
        low.length
      );
    }
    var owed = totalOwed();
    $("home-debt").hidden = owed <= 0;
    $("home-debt").textContent = peso(owed);
  }

  function stockInfo(p) {
    if (p.stock <= 0) return bi("Ubos na", "Sold out");
    return bi("Natira: {n}", "Left: " + p.stock, p.stock);
  }

  function renderSell() {
    var grid = $("sell-grid");
    clear(grid);
    var term = $("search").value.replace(/^\s+|\s+$/g, "").toLowerCase();
    $("search-wrap").hidden = products.length <= 8;
    var list = [];
    var sorted = products.slice().sort(byName);
    for (var i = 0; i < sorted.length; i++) {
      if (!term || sorted[i].name.toLowerCase().indexOf(term) !== -1) list.push(sorted[i]);
    }
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      var tile = make("button", "tile" + (p.stock <= 0 ? " is-out" : isLow(p) ? " is-low" : ""));
      tile.type = "button";
      tile.setAttribute("data-id", p.id);
      tile.appendChild(make("span", "tile-name", p.name));
      tile.appendChild(make("span", "tile-price", peso(p.price)));
      tile.appendChild(stockInfo(p));
      grid.appendChild(tile);
    }
    if (list.length === 0) {
      $("sell-empty").hidden = false;
      if (products.length === 0) {
        setBi("sell-empty-tl", "sell-empty-en", "Wala pang paninda. Magdagdag muna.", "No products yet. Add some first.");
        $("sell-add").hidden = false;
      } else {
        setBi("sell-empty-tl", "sell-empty-en", "Walang nahanap.", "Nothing found.");
        $("sell-add").hidden = true;
      }
    } else {
      $("sell-empty").hidden = true;
    }

    // the "Sold! Undo" message
    var msg = $("sell-msg");
    clear(msg);
    if (lastBill) {
      var head = bi("Nabenta na!", "Sold!");
      head.firstChild.textContent = "✓ " + t("Nabenta na!");
      msg.appendChild(head);
      msg.appendChild(make("p", null, lastBill.summary));
      if (lastBill.credit) msg.appendChild(make("p", null, t("Utang ni") + " " + lastBill.credit));
      var undo = make("button", "bigbtn undo");
      undo.type = "button";
      undo.id = "sell-undo";
      undo.appendChild(bi("Ibalik (mali ang benta)", "Undo (wrong sale)"));
      msg.appendChild(undo);
      msg.hidden = false;
    } else {
      msg.hidden = true;
    }

    // the Cart bar
    var lines = cartLines();
    var bar = $("cart-bar");
    if (lines.length === 0) {
      bar.hidden = true;
    } else {
      clear(bar);
      var count = cartCount(lines);
      bar.appendChild(bi("Tingnan ang Cart ({n})", "View Cart (" + count + ")", count));
      bar.appendChild(make("span", "cart-sum", peso(cartTotal(lines))));
      bar.hidden = false;
    }
  }

  function makeRow(p, withFlag) {
    var row = make("button", "row" + (p.stock <= 0 ? " is-out" : isLow(p) ? " is-low" : ""));
    row.type = "button";
    row.setAttribute("data-id", p.id);
    var main = make("span", "row-main");
    main.appendChild(make("span", "row-name", p.name));
    main.appendChild(make("span", "row-money", peso(p.price)));
    row.appendChild(main);
    var sub = make("span", "row-sub");
    sub.appendChild(stockInfo(p));
    row.appendChild(sub);
    if (withFlag && isLow(p)) {
      row.appendChild(
        p.stock <= 0 ? make("span", "flag out", line("Ubos na", "Sold out")) : make("span", "flag", line("Mababa na", "Running low"))
      );
    }
    return row;
  }

  function renderProducts() {
    showFlash($("products-flash"));
    var list = $("products-list");
    clear(list);
    var sorted = products.slice().sort(byName);
    for (var i = 0; i < sorted.length; i++) list.appendChild(makeRow(sorted[i], true));
    $("products-empty").hidden = products.length > 0;
  }

  function renderLow() {
    showFlash($("low-flash"));
    var list = $("low-list");
    clear(list);
    var low = lowProducts();
    for (var i = 0; i < low.length; i++) list.appendChild(makeRow(low[i], true));
    $("low-empty").hidden = low.length > 0;
  }

  // sales that were made together (one Cart) are one "bill"
  function todayBills() {
    var map = {};
    var bills = [];
    var list = todaySales();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!map[s.bill]) {
        map[s.bill] = { bill: s.bill, ts: s.ts, total: 0, credit: s.credit || null, lines: [] };
        bills.push(map[s.bill]);
      }
      map[s.bill].total += s.total;
      map[s.bill].lines.push(s);
    }
    bills.sort(function (a, b) {
      return b.ts - a.ts;
    });
    return bills;
  }

  function renderToday() {
    var st = todayStats();
    var bills = todayBills();
    $("today-total").textContent = peso(st.total);
    $("today-cash").textContent = peso(st.total - st.credit);
    $("today-credit").textContent = peso(st.credit);
    $("today-count").textContent = line("{n} benta", bills.length + (bills.length === 1 ? " sale" : " sales"), bills.length);
    $("today-profit-box").hidden = !st.hasCost;
    $("today-profit").textContent = peso(st.profit);
    var box = $("today-list");
    clear(box);
    for (var i = 0; i < bills.length; i++) {
      var b = bills[i];
      var row = make("div", "sale-row");
      var main = make("div", "row-main");
      main.appendChild(make("span", "row-name", timeText(b.ts)));
      main.appendChild(make("span", "row-money", peso(b.total)));
      row.appendChild(main);
      for (var j = 0; j < b.lines.length; j++) {
        row.appendChild(make("div", "row-sub", b.lines[j].qty + " × " + b.lines[j].name));
      }
      if (b.credit) row.appendChild(make("span", "flag", t("Utang ni") + " " + b.credit));
      var cancel = make("button", "bigbtn");
      cancel.type = "button";
      cancel.setAttribute("data-bill", b.bill);
      cancel.appendChild(bi("Kanselahin ang benta", "Cancel this sale"));
      row.appendChild(cancel);
      box.appendChild(row);
    }
    $("today-empty").hidden = bills.length > 0;
  }

  function renderDebts() {
    showFlash($("debts-flash"));
    var list = balances();
    $("debts-total").textContent = peso(totalOwed());
    var box = $("debts-list");
    clear(box);
    for (var i = 0; i < list.length; i++) {
      var row = make("button", "row");
      row.type = "button";
      row.setAttribute("data-key", list[i].key);
      var main = make("span", "row-main");
      main.appendChild(make("span", "row-name", list[i].name));
      main.appendChild(make("span", "row-money", peso(list[i].bal)));
      row.appendChild(main);
      row.appendChild(make("span", "row-sub", dateText(list[i].last)));
      box.appendChild(row);
    }
    $("debts-empty").hidden = list.length > 0;
  }

  function renderCustomer() {
    showFlash($("cust-flash"));
    var bal = balanceOf(custKey);
    var name = custKey;
    var entries = [];
    for (var i = 0; i < debts.length; i++) {
      if (debts[i].key === custKey) {
        if (entries.length === 0) name = debts[i].name; // first typed spelling
        entries.push(debts[i]);
      }
    }
    $("h-customer").textContent = name;
    $("cust-balance").textContent = peso(Math.max(0, bal));
    $("pay-form").hidden = bal <= 0;
    $("pay-error").hidden = true;
    var box = $("cust-history");
    clear(box);
    entries.sort(function (a, b) {
      return b.ts - a.ts;
    });
    for (var j = 0; j < entries.length; j++) {
      var e = entries[j];
      var row = make("div", "sale-row");
      var main = make("div", "row-main");
      main.appendChild(make("span", "row-name", t(e.kind === "bayad" ? "Bayad" : "Utang") + " · " + dateText(e.ts)));
      main.appendChild(make("span", "row-money", (e.amount < 0 ? "−" : "+") + peso(Math.abs(e.amount))));
      row.appendChild(main);
      if (e.note) row.appendChild(make("div", "row-sub", e.note));
      box.appendChild(row);
    }
  }

  function renderSettings() {
    showFlash($("settings-flash"));
    var btns = $("view-settings").querySelectorAll("[data-setting]");
    for (var i = 0; i < btns.length; i++) {
      var on = settings[btns[i].getAttribute("data-setting")] === btns[i].getAttribute("data-value");
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function refreshFormTitle() {
    var editing = !!formId;
    setBi("form-title-tl", "form-title-en", editing ? "Ayusin ang Paninda" : "Magdagdag ng Paninda", editing ? "Edit product" : "Add a product");
  }

  function renderView(name) {
    if (name === "home") renderHome();
    else if (name === "sell") renderSell();
    else if (name === "products") renderProducts();
    else if (name === "form") refreshFormTitle();
    else if (name === "low") renderLow();
    else if (name === "today") renderToday();
    else if (name === "debts") renderDebts();
    else if (name === "customer") renderCustomer();
    else if (name === "settings") renderSettings();
  }

  function show(name) {
    var changed = name !== currentView;
    for (var i = 0; i < VIEWS.length; i++) {
      $("view-" + VIEWS[i]).hidden = VIEWS[i] !== name;
    }
    currentView = name;
    $("back").hidden = name === "home";
    if (name !== "sell") lastBill = null;
    renderView(name);
    if (changed) {
      window.scrollTo(0, 0);
      $("h-" + name).focus();
    }
  }

  // go() adds a step to the phone's history, so the phone's own Back button works too.
  function go(name) {
    if (canHistory) {
      try {
        history.pushState({ v: name }, "");
      } catch (e) {
        canHistory = false;
      }
    }
    show(name);
  }
  function goBack() {
    if (currentView === "home") return;
    if (canHistory) history.back();
    else show("home");
  }

  /* ---------- boxes on top of the screen: sale sheet, Cart, yes/no ---------- */
  function overlayOpen() {
    return !$("sheet").hidden || !$("cart").hidden || !$("confirm").hidden;
  }
  function hideOverlays() {
    $("sheet").hidden = true;
    $("cart").hidden = true;
    $("confirm").hidden = true;
    sheetProduct = null;
    confirmAction = null;
  }

  /* ---------- the sale sheet (tap a product, tap IBENTA) ---------- */
  function sheetQty() {
    var qty = parseWhole($("sheet-qty").value);
    return qty !== null && qty >= 1 ? qty : null;
  }

  function updateSheet() {
    var qty = sheetQty();
    var ok = sheetProduct && qty !== null;
    var warn = $("sheet-warn");
    $("sheet-ok").disabled = !ok;
    $("sheet-add").disabled = !ok;
    if (!ok) {
      $("sheet-total").textContent = peso(0);
      warn.textContent = line("Maglagay ng bilang.", "Enter a number.");
      warn.hidden = false;
      return;
    }
    $("sheet-total").textContent = peso(sheetProduct.price * qty);
    if (qty > sheetProduct.stock) {
      warn.textContent = line(
        "Kulang ang stock sa listahan (natira: {n}). Pwede pa ring ibenta.",
        "Stock list is short (left: " + sheetProduct.stock + "). You can still sell.",
        sheetProduct.stock
      );
      warn.hidden = false;
    } else {
      warn.hidden = true;
    }
  }

  function openSheet(p) {
    sheetProduct = p;
    $("sheet-name").textContent = p.name;
    $("sheet-price").textContent = peso(p.price) + " " + line("isa", "each");
    $("sheet-qty").value = "1";
    // With things already in the Cart, the main button adds to the Cart.
    var hasCart = cartLines().length > 0;
    $("sheet-ok").hidden = hasCart;
    $("sheet-add").className = hasCart ? "bigbtn add-cart main" : "bigbtn add-cart";
    updateSheet();
    $("sheet").hidden = false;
    $("sheet-name").focus();
  }

  function closeSheet() {
    var id = sheetProduct ? sheetProduct.id : null;
    hideOverlays();
    var tiles = $("sell-grid").querySelectorAll(".tile");
    for (var i = 0; i < tiles.length; i++) {
      if (tiles[i].getAttribute("data-id") === id) {
        tiles[i].focus();
        break;
      }
    }
  }

  function summaryOf(lines) {
    if (lines.length === 1) return lines[0].qty + " × " + lines[0].p.name + " — " + peso(lines[0].p.price * lines[0].qty);
    return cartCount(lines) + " × " + lines.length + " items — " + peso(cartTotal(lines));
  }

  // One finished sale. lines = [{p, qty}]. creditName = the customer, or null when paid.
  function finalizeSale(lines, creditName) {
    var bill = newId("b");
    var ts = Date.now();
    var total = 0;
    var notes = [];
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].p;
      var qty = lines[i].qty;
      sales.push({
        id: newId("s"),
        bill: bill,
        pid: p.id,
        name: p.name,
        price: p.price,
        cost: p.cost || 0,
        qty: qty,
        total: p.price * qty,
        ts: ts,
        credit: creditName || null
      });
      p.stock = Math.max(0, p.stock - qty);
      total += p.price * qty;
      notes.push(qty + " × " + p.name);
    }
    if (creditName) {
      var note = notes.join(", ");
      if (note.length > 100) note = note.slice(0, 97) + "...";
      debts.push({ id: newId("d"), kind: "utang", key: keyOf(creditName), name: creditName, amount: total, bill: bill, note: note, ts: ts });
    }
    save();
    lastBill = { bill: bill, summary: summaryOf(lines), credit: creditName || null };
    announce(line("Nabenta na!", "Sold!") + " " + lastBill.summary);
  }

  function sellOne() {
    var qty = sheetQty();
    if (!sheetProduct || $("sheet").hidden || qty === null) {
      updateSheet();
      return;
    }
    var p = sheetProduct;
    hideOverlays();
    finalizeSale([{ p: p, qty: qty }], null);
    renderSell();
    var undo = $("sell-undo");
    if (undo) undo.focus();
  }

  function addFromSheet() {
    var qty = sheetQty();
    if (!sheetProduct || $("sheet").hidden || qty === null) {
      updateSheet();
      return;
    }
    var p = sheetProduct;
    addToCart(p.id, qty);
    save();
    hideOverlays();
    renderSell();
    announce(line("Idagdag sa Cart", "Added to Cart") + ": " + qty + " " + p.name);
    $("cart-bar").focus();
  }

  // Take a whole sale back: goods return to the shelf, and any utang for it is removed.
  function removeBill(bill) {
    var found = 0;
    var i;
    for (i = sales.length - 1; i >= 0; i--) {
      if (sales[i].bill === bill) {
        var p = findProduct(sales[i].pid);
        if (p) p.stock += sales[i].qty;
        sales.splice(i, 1);
        found++;
      }
    }
    for (i = debts.length - 1; i >= 0; i--) {
      if (debts[i].bill === bill) debts.splice(i, 1);
    }
    if (found) save();
    return found > 0;
  }

  /* ---------- the Cart box ---------- */
  function setPay(mode) {
    cartPay = mode;
    $("pay-cash").setAttribute("aria-pressed", mode === "cash" ? "true" : "false");
    $("pay-credit").setAttribute("aria-pressed", mode === "credit" ? "true" : "false");
    $("credit-box").hidden = mode !== "credit";
    $("cart-error").hidden = true;
    if (mode === "credit") renderChips();
  }

  function renderChips() {
    var box = $("credit-chips");
    clear(box);
    var names = recentCustomers();
    for (var i = 0; i < names.length; i++) {
      var chip = make("button", "chip", names[i]);
      chip.type = "button";
      chip.setAttribute("data-name", names[i]);
      box.appendChild(chip);
    }
  }

  function renderCart() {
    var lines = cartLines();
    var box = $("cart-lines");
    clear(box);
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].p;
      var qty = lines[i].qty;
      var row = make("div", "cart-line");
      var main = make("div", "row-main");
      main.appendChild(make("span", "row-name", p.name));
      main.appendChild(make("span", "row-money", peso(p.price * qty)));
      row.appendChild(main);
      var ctrl = make("div", "cart-ctrl");
      var dec = make("button", "step-btn", "−");
      dec.type = "button";
      dec.setAttribute("data-cart", "dec");
      dec.setAttribute("data-pid", p.id);
      dec.setAttribute("aria-label", "Bawasan / Less");
      var inc = make("button", "step-btn", "+");
      inc.type = "button";
      inc.setAttribute("data-cart", "inc");
      inc.setAttribute("data-pid", p.id);
      inc.setAttribute("aria-label", "Dagdagan / More");
      var rm = make("button", "remove");
      rm.type = "button";
      rm.setAttribute("data-cart", "rm");
      rm.setAttribute("data-pid", p.id);
      rm.appendChild(bi("Alisin", "Remove"));
      ctrl.appendChild(dec);
      ctrl.appendChild(make("span", "qty", String(qty)));
      ctrl.appendChild(inc);
      ctrl.appendChild(rm);
      row.appendChild(ctrl);
      if (qty > p.stock) {
        row.appendChild(make("p", "warn", line("Kulang ang stock", "Stock is short") + " (" + p.stock + ")"));
      }
      box.appendChild(row);
    }
    $("cart-total").textContent = peso(cartTotal(lines));
    $("cart-ok").disabled = lines.length === 0;
  }

  function openCart() {
    if (cartLines().length === 0) return;
    renderCart();
    $("credit-name").value = "";
    setPay("cash");
    $("cart").hidden = false;
    $("cart-title").focus();
  }

  function closeCart() {
    hideOverlays();
    renderSell();
    $("cart-bar").focus();
  }

  function cartError(tl, en, fieldId) {
    var box = $("cart-error");
    clear(box);
    box.appendChild(bi(tl, en));
    box.hidden = false;
    if (fieldId) $(fieldId).focus();
  }

  function sellCart() {
    var lines = cartLines();
    if (lines.length === 0) return;
    var name = null;
    if (cartPay === "credit") {
      name = cleanName($("credit-name").value);
      if (!name) {
        cartError("Ilagay ang pangalan ng may utang.", "Enter the customer's name.", "credit-name");
        return;
      }
    }
    cart = [];
    hideOverlays();
    finalizeSale(lines, name);
    renderSell();
    var undo = $("sell-undo");
    if (undo) undo.focus();
  }

  function onCartClick(e) {
    var el = e.target;
    while (el && el !== this) {
      var action = el.getAttribute && el.getAttribute("data-cart");
      if (action) {
        var pid = el.getAttribute("data-pid");
        for (var i = 0; i < cart.length; i++) {
          if (cart[i].pid !== pid) continue;
          if (action === "inc") cart[i].qty = Math.min(999, cart[i].qty + 1);
          else if (action === "dec") cart[i].qty = Math.max(1, cart[i].qty - 1);
          else cart.splice(i, 1);
          break;
        }
        save();
        if (cartLines().length === 0) closeCart();
        else renderCart();
        return;
      }
      el = el.parentNode;
    }
  }

  /* ---------- big yes / no question ---------- */
  function askConfirm(tl, en, detail, yesTl, yesEn, action) {
    setBi("confirm-tl", "confirm-en", tl, en);
    $("confirm-detail").textContent = detail;
    setBi("confirm-yes-tl", "confirm-yes-en", yesTl, yesEn);
    confirmAction = action;
    $("confirm").hidden = false;
    $("confirm-no").focus(); // the safe answer is focused first
  }
  function closeConfirm() {
    $("confirm").hidden = true;
    confirmAction = null;
  }

  /* ---------- add / edit product ---------- */
  function setFormError(tl, en, fieldId) {
    var box = $("form-error");
    clear(box);
    box.appendChild(bi(tl, en));
    box.hidden = false;
    if (fieldId) $(fieldId).focus();
  }

  function openForm(id) {
    var p = id ? findProduct(id) : null;
    formId = p ? p.id : null;
    $("f-name").value = p ? p.name : "";
    $("f-price").value = p ? String(p.price / 100) : "";
    $("f-cost").value = p && p.cost ? String(p.cost / 100) : "";
    $("f-stock").value = p ? String(p.stock) : "0";
    $("f-low").value = p ? String(p.low) : "5";
    $("form-error").hidden = true;
    $("form-delete").hidden = !p;
    go("form");
  }

  function saveForm(event) {
    event.preventDefault();
    var name = cleanName($("f-name").value);
    if (!name) {
      setFormError("Ilagay ang pangalan ng paninda.", "Enter the product name.", "f-name");
      return;
    }
    for (var i = 0; i < products.length; i++) {
      if (products[i].id !== formId && products[i].name.toLowerCase() === name.toLowerCase()) {
        setFormError("Meron nang ganitong paninda.", "You already have a product with this name.", "f-name");
        return;
      }
    }
    var price = parsePrice($("f-price").value);
    if (price === null || price <= 0) {
      setFormError("Ilagay ang presyo. Halimbawa: 15 o 15.50", "Enter the price. Example: 15 or 15.50", "f-price");
      return;
    }
    var cost = 0;
    if (cleanName($("f-cost").value) !== "") {
      cost = parsePrice($("f-cost").value);
      if (cost === null) {
        setFormError("Mali ang puhunan. Halimbawa: 12 o 12.50", "The cost price is not right. Example: 12 or 12.50", "f-cost");
        return;
      }
    }
    var stock = parseWhole($("f-stock").value);
    if (stock === null) {
      setFormError("Ilagay kung ilan ang natira. Pwedeng 0.", "Enter how many are left. It can be 0.", "f-stock");
      return;
    }
    var low = parseWhole($("f-low").value);
    if (low === null) {
      setFormError("Ilagay ang bilang para sa paalala. Pwedeng 0.", "Enter the number for the reminder. It can be 0.", "f-low");
      return;
    }
    var p = formId ? findProduct(formId) : null;
    if (p) {
      p.name = name;
      p.price = price;
      p.cost = cost;
      p.stock = stock;
      p.low = low;
    } else {
      products.push({ id: newId("p"), name: name, price: price, cost: cost, stock: stock, low: low });
    }
    save();
    flash = { tl: "Na-save na!", en: "Saved!" };
    goBack();
  }

  function deleteProduct() {
    var p = formId ? findProduct(formId) : null;
    if (!p) return;
    askConfirm("Burahin ang paninda?", "Delete this product?", p.name, "Oo, burahin", "Yes, delete", function () {
      for (var i = 0; i < products.length; i++) {
        if (products[i].id === p.id) {
          products.splice(i, 1);
          break;
        }
      }
      save();
      flash = { tl: "Nabura na.", en: "Deleted." };
      goBack();
    });
  }

  /* ---------- utang payments ---------- */
  function payError(tl, en, n) {
    var box = $("pay-error");
    clear(box);
    box.appendChild(bi(tl, en, n));
    box.hidden = false;
    $("pay-amount").focus();
  }

  function savePayment(event) {
    event.preventDefault();
    var bal = balanceOf(custKey);
    var amount = parsePrice($("pay-amount").value);
    if (amount === null || amount <= 0) {
      payError("Ilagay ang halagang binayad.", "Enter the amount that was paid.");
      return;
    }
    if (amount > bal) {
      payError("Sobra sa utang ang bayad.", "The payment is more than the debt (" + peso(bal) + ").");
      return;
    }
    var name = custKey;
    for (var i = debts.length - 1; i >= 0; i--) {
      if (debts[i].key === custKey) name = debts[i].name; // ends on the first entry
    }
    debts.push({ id: newId("d"), kind: "bayad", key: custKey, name: name, amount: -amount, bill: null, note: "", ts: Date.now() });
    save();
    $("pay-amount").value = "";
    if (bal - amount <= 0) {
      flash = { tl: "Bayad na lahat!", en: "All paid!" };
      goBack();
    } else {
      flash = { tl: "Na-save na!", en: "Saved!" };
      renderCustomer();
    }
  }

  /* ---------- backup ---------- */
  function showSettingsError(tl, en) {
    var box = $("settings-error");
    clear(box);
    box.appendChild(bi(tl, en));
    box.hidden = false;
  }

  function saveBackup() {
    var data = { app: "tindahan-ko", version: 1, saved: Date.now(), products: products, sales: sales, debts: debts, settings: settings };
    var blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "tindahan-ko-backup-" + dateStamp() + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 3000);
    $("settings-error").hidden = true;
    flash = { tl: "Na-save na ang backup file.", en: "Backup file saved." };
    renderSettings();
  }

  function readBackup(file) {
    $("settings-error").hidden = true;
    if (file.size > MAX_FILE) {
      showSettingsError("Masyadong malaki ang file.", "The file is too big.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var data = null;
      try {
        data = JSON.parse(String(reader.result));
      } catch (e) {
        data = null;
      }
      if (!data || data.app !== "tindahan-ko" || !(data.products instanceof Array) || !(data.sales instanceof Array)) {
        showSettingsError("Hindi ito tamang backup file.", "This is not a Tindahan Ko backup file.");
        return;
      }
      var newProducts = filterList(data.products, isGoodProduct);
      var newSales = filterList(data.sales, isGoodSale);
      var newDebts = filterList(data.debts, isGoodDebt);
      askConfirm(
        "Palitan ang lahat ng datos?",
        "Replace all data on this phone?",
        newProducts.length + " products, " + newSales.length + " sales, " + newDebts.length + " debt entries",
        "Oo, palitan",
        "Yes, replace",
        function () {
          products = newProducts;
          sales = newSales;
          debts = newDebts;
          cart = [];
          fixLists();
          save();
          flash = { tl: "Naibalik na ang backup.", en: "Backup restored." };
          renderSettings();
        }
      );
    };
    reader.onerror = function () {
      showSettingsError("Hindi ito tamang backup file.", "The file could not be read.");
    };
    reader.readAsText(file);
  }

  /* ---------- number buttons (- and +) ---------- */
  function step(btn) {
    var input = $(btn.getAttribute("data-target"));
    var min = parseInt(btn.getAttribute("data-min"), 10);
    var max = parseInt(btn.getAttribute("data-max"), 10);
    var delta = parseInt(btn.getAttribute("data-delta"), 10);
    var now = parseWhole(input.value);
    if (now === null) now = min;
    input.value = String(Math.min(max, Math.max(min, now + delta)));
    if (input.id === "sheet-qty") updateSheet();
  }

  /* ---------- events ---------- */
  function on(id, type, fn) {
    $(id).addEventListener(type, fn);
  }
  function closest(el, stop, test) {
    while (el && el !== stop) {
      if (el.nodeType === 1 && test(el)) return el;
      el = el.parentNode;
    }
    return null;
  }

  on("go-sell", "click", function () {
    $("search").value = "";
    go("sell");
  });
  on("go-products", "click", function () {
    go("products");
  });
  on("go-today", "click", function () {
    go("today");
  });
  on("go-debts", "click", function () {
    go("debts");
  });
  on("go-settings", "click", function () {
    go("settings");
  });
  on("home-low", "click", function () {
    go("low");
  });
  on("back", "click", goBack);
  on("sell-done", "click", goBack);
  on("sell-add", "click", function () {
    openForm(null);
  });
  on("products-add", "click", function () {
    openForm(null);
  });
  on("use-samples", "click", function () {
    for (var i = 0; i < SAMPLES.length; i++) {
      var s = SAMPLES[i];
      products.push({ id: newId("p"), name: s.name, price: s.price, cost: s.cost, stock: s.stock, low: s.low });
    }
    save();
    renderProducts();
    announce(line("Nadagdag ang halimbawang paninda.", "Sample products added."));
  });

  on("search", "input", renderSell);

  // Tiles and the Undo button on the Sell screen
  on("view-sell", "click", function (e) {
    var hit = closest(e.target, this, function (el) {
      return el.id === "sell-undo" || el.id === "cart-bar" || el.classList.contains("tile");
    });
    if (!hit) return;
    if (hit.id === "sell-undo") {
      if (lastBill) {
        removeBill(lastBill.bill);
        lastBill = null;
        renderSell();
        announce(line("Naibalik na ang benta.", "Sale undone."));
      }
    } else if (hit.id === "cart-bar") {
      openCart();
    } else {
      var p = findProduct(hit.getAttribute("data-id"));
      if (p) openSheet(p);
    }
  });

  // Rows in Products and Running low open the edit screen
  function rowClick(e) {
    var hit = closest(e.target, this, function (el) {
      return el.classList.contains("row");
    });
    if (hit) openForm(hit.getAttribute("data-id"));
  }
  on("products-list", "click", rowClick);
  on("low-list", "click", rowClick);

  // Cancel a sale from the Today list
  on("today-list", "click", function (e) {
    var hit = closest(e.target, this, function (el) {
      return el.hasAttribute("data-bill");
    });
    if (!hit) return;
    var id = hit.getAttribute("data-bill");
    var bill = null;
    var bills = todayBills();
    for (var i = 0; i < bills.length; i++) {
      if (bills[i].bill === id) bill = bills[i];
    }
    if (!bill) return;
    var detail = [];
    for (var j = 0; j < bill.lines.length; j++) detail.push(bill.lines[j].qty + " × " + bill.lines[j].name);
    askConfirm(
      "Kanselahin ang benta?",
      "Cancel this sale?",
      detail.join(", ") + " — " + peso(bill.total),
      "Oo, kanselahin",
      "Yes, cancel",
      function () {
        removeBill(id);
        renderToday();
        announce(line("Nakansela na ang benta.", "Sale cancelled."));
      }
    );
  });

  on("debts-list", "click", function (e) {
    var hit = closest(e.target, this, function (el) {
      return el.hasAttribute("data-key");
    });
    if (!hit) return;
    custKey = hit.getAttribute("data-key");
    go("customer");
  });

  on("pay-form", "submit", savePayment);
  on("pay-all", "click", function () {
    $("pay-amount").value = (Math.max(0, balanceOf(custKey)) / 100).toFixed(2);
    $("pay-amount").focus();
  });

  on("product-form", "submit", saveForm);
  on("form-delete", "click", deleteProduct);

  // Settings
  on("view-settings", "click", function (e) {
    var hit = closest(e.target, this, function (el) {
      return el.hasAttribute("data-setting");
    });
    if (!hit) return;
    settings[hit.getAttribute("data-setting")] = hit.getAttribute("data-value");
    saveSettings();
    applySettings();
    renderView(currentView);
  });
  on("backup-save", "click", saveBackup);
  on("backup-restore", "click", function () {
    $("backup-file").click();
  });
  on("backup-file", "change", function () {
    var file = this.files && this.files[0];
    if (file) readBackup(file);
    this.value = ""; // so the same file can be chosen again
  });

  // - and + buttons (also the +5 +10 +20 buttons)
  document.addEventListener("click", function (e) {
    var hit = closest(e.target, document, function (el) {
      return el.classList.contains("step-btn") && el.hasAttribute("data-target");
    });
    if (hit) step(hit);
  });

  on("sheet-qty", "input", updateSheet);
  on("sheet-ok", "click", sellOne);
  on("sheet-add", "click", addFromSheet);
  on("sheet-cancel", "click", closeSheet);

  on("cart-lines", "click", onCartClick);
  on("pay-cash", "click", function () {
    setPay("cash");
  });
  on("pay-credit", "click", function () {
    setPay("credit");
    $("credit-name").focus();
  });
  on("credit-chips", "click", function (e) {
    var hit = closest(e.target, this, function (el) {
      return el.hasAttribute("data-name");
    });
    if (hit) {
      $("credit-name").value = hit.getAttribute("data-name");
      $("cart-error").hidden = true;
    }
  });
  on("cart-ok", "click", sellCart);
  on("cart-back", "click", closeCart);
  on("cart-clear", "click", function () {
    askConfirm("Alisin lahat sa Cart?", "Clear the Cart?", "", "Oo, alisin", "Yes, clear", function () {
      cart = [];
      save();
      closeCart();
    });
  });

  on("confirm-no", "click", closeConfirm);
  on("confirm-yes", "click", function () {
    var action = confirmAction;
    closeConfirm();
    if (action) action();
  });

  // Tap the dark area outside a box = close it
  on("sheet", "click", function (e) {
    if (e.target === this) closeSheet();
  });
  on("cart", "click", function (e) {
    if (e.target === this) closeCart();
  });
  on("confirm", "click", function (e) {
    if (e.target === this) closeConfirm();
  });

  function topBox() {
    if (!$("confirm").hidden) return $("confirm");
    if (!$("cart").hidden) return $("cart");
    return $("sheet");
  }

  document.addEventListener("keydown", function (e) {
    var key = e.key || "";
    if ((key === "Escape" || key === "Esc") && overlayOpen()) {
      if (!$("confirm").hidden) closeConfirm();
      else if (!$("cart").hidden) closeCart();
      else closeSheet();
      return;
    }
    if (key === "Tab" && overlayOpen()) {
      // keep the Tab key inside the open box
      var box = topBox();
      var all = box.querySelectorAll("button:not([disabled]), input");
      var items = [];
      for (var i = 0; i < all.length; i++) {
        if (!closest(all[i], box.parentNode, function (el) { return el.hidden; })) items.push(all[i]);
      }
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // The phone's own Back button
  window.addEventListener("popstate", function (e) {
    if (overlayOpen()) {
      // Back closes the open box and stays on the same screen
      var wasCart = !$("cart").hidden && $("confirm").hidden && $("sheet").hidden;
      hideOverlays();
      if (wasCart) renderSell();
      try {
        history.pushState({ v: currentView }, "");
      } catch (err) {
        canHistory = false;
      }
      return;
    }
    var name = e.state && e.state.v;
    if (VIEWS.indexOf(name) === -1) name = "home";
    show(name);
  });

  // If the app stays open past midnight, today's total starts again
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) renderView(currentView);
  });

  /* ---------- start ---------- */
  function start() {
    load();
    applySettings();
    var startView = "home";
    try {
      var s = history.state;
      if (s && s.v && s.v !== "form" && s.v !== "customer" && VIEWS.indexOf(s.v) !== -1) startView = s.v;
      else history.replaceState({ v: "home" }, "");
    } catch (e) {
      canHistory = false;
    }
    show(startView);
    currentView = startView;
    $("h-" + startView).blur();
    save();
  }
  start();

  // Offline support: only on https or localhost
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
