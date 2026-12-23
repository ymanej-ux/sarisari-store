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
  var MAX_QTY = 999; // most pieces of one product in the Cart
  var MAX_CHIPS = 6; // recent utang customers offered as buttons
  var MAX_NOTE = 100; // longest note kept with an utang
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

  var CHOICES = { size: ["large", "normal"], lang: ["tl", "ceb", "en"], theme: ["light", "dark", "auto"] };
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
  function makeButton(cls, text) {
    var button = make("button", cls, text);
    button.type = "button";
    return button;
  }
  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }
  // add up one number from every item in a list
  function sumOf(list, numberOf) {
    return list.reduce(function (sum, item) {
      return sum + numberOf(item);
    }, 0);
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
    markDynamic(first);
    wrap.appendChild(first);
    wrap.appendChild(make("span", "en", en));
    return wrap;
  }
  function setBi(tlId, enId, tl, en, n) {
    $(tlId).textContent = t(tl, n);
    $(enId).textContent = en;
  }
  function twoDigits(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function peso(centavos) {
    var neg = centavos < 0;
    var c = Math.abs(centavos);
    var whole = Math.floor(c / 100);
    var text = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + "₱" + text + "." + twoDigits(c % 100);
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
    var ampm = h >= 12 ? "PM" : "AM";
    return (h % 12 || 12) + ":" + twoDigits(d.getMinutes()) + " " + ampm;
  }
  function dateText(ts) {
    var d = new Date(ts);
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + timeText(ts);
  }
  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + twoDigits(d.getMonth() + 1) + "-" + twoDigits(d.getDate());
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
    return (
      products.filter(function (p) {
        return p.id === id;
      })[0] || null
    );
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
  // keep only the good items. Anything that is not a list becomes an empty list.
  function filterList(data, test) {
    return data instanceof Array ? data.filter(test) : [];
  }
  function readJson(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  // fill in the fields that older versions of the app did not save
  function upgradeSale(sale) {
    if (!isNum(sale.cost)) sale.cost = 0;
    if (!isNum(sale.price)) sale.price = Math.round(sale.total / Math.max(1, sale.qty));
    if (typeof sale.bill !== "string") sale.bill = sale.id;
  }
  function fixLists() {
    products.forEach(function (p) {
      if (!isNum(p.cost)) p.cost = 0;
    });
    var cutoff = Date.now() - KEEP_DAYS * DAY;
    sales = sales.filter(function (sale) {
      return !(sale.ts < cutoff);
    });
    sales.forEach(upgradeSale);
  }
  function showStorageProblem(problem) {
    $("storage-note").hidden = !problem;
  }
  function save() {
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(products));
      localStorage.setItem(KEYS.sales, JSON.stringify(sales));
      localStorage.setItem(KEYS.debts, JSON.stringify(debts));
      localStorage.setItem(KEYS.cart, JSON.stringify(cart));
      showStorageProblem(false);
    } catch (e) {
      showStorageProblem(true);
    }
  }
  function saveSettings() {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch (e) {
      showStorageProblem(true);
    }
  }
  function load() {
    products = filterList(readJson(KEYS.products), isGoodProduct);
    sales = filterList(readJson(KEYS.sales), isGoodSale);
    debts = filterList(readJson(KEYS.debts), isGoodDebt);
    cart = filterList(readJson(KEYS.cart), isGoodCartLine);
    fixLists();
    loadSettings(readJson(KEYS.settings));
  }
  // accept only the values we know
  function loadSettings(saved) {
    if (!saved) return;
    Object.keys(CHOICES).forEach(function (name) {
      if (CHOICES[name].indexOf(saved[name]) !== -1) settings[name] = saved[name];
    });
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
    return sales.filter(function (sale) {
      return sameDay(sale.ts, now);
    });
  }
  function todayStats() {
    var stats = { total: 0, credit: 0, profit: 0, hasCost: false };
    todaySales().forEach(function (sale) {
      stats.total += sale.total;
      if (sale.credit) stats.credit += sale.total;
      if (sale.cost > 0) {
        stats.hasCost = true;
        stats.profit += (sale.price - sale.cost) * sale.qty;
      }
    });
    return stats;
  }
  function lowProducts() {
    return products.filter(isLow).sort(function (a, b) {
      return a.stock - b.stock || byName(a, b);
    });
  }
  // who owes how much: [{key, name, bal, last}], biggest first (only people who still owe)
  function balances() {
    var map = {};
    var order = [];
    debts.forEach(function (d) {
      if (!map[d.key]) {
        map[d.key] = { key: d.key, name: d.name, bal: 0, last: 0 };
        order.push(map[d.key]);
      }
      map[d.key].bal += d.amount;
      if (d.ts >= map[d.key].last) map[d.key].last = d.ts; // the name stays as first typed
    });
    return order
      .filter(function (customer) {
        return customer.bal > 0;
      })
      .sort(function (a, b) {
        return b.bal - a.bal;
      });
  }
  function debtsOf(key) {
    return debts.filter(function (d) {
      return d.key === key;
    });
  }
  function balanceOf(key) {
    return sumOf(debtsOf(key), function (d) {
      return d.amount;
    });
  }
  function totalOwed() {
    return sumOf(balances(), function (customer) {
      return customer.bal;
    });
  }
  // the name exactly as it was first typed
  function customerName(key) {
    var first = debtsOf(key)[0];
    return first ? first.name : key;
  }
  function recentCustomers() {
    var seen = {};
    var names = [];
    for (var i = debts.length - 1; i >= 0 && names.length < MAX_CHIPS; i--) {
      if (!seen[debts[i].key]) {
        seen[debts[i].key] = true;
        names.push(debts[i].name);
      }
    }
    return names;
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
    return sumOf(lines, function (item) {
      return item.p.price * item.qty;
    });
  }
  function cartCount(lines) {
    return sumOf(lines, function (item) {
      return item.qty;
    });
  }
  function cartIndex(pid) {
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].pid === pid) return i;
    }
    return -1;
  }
  function addToCart(pid, qty) {
    var at = cartIndex(pid);
    if (at === -1) cart.push({ pid: pid, qty: qty });
    else cart[at].qty = Math.min(MAX_QTY, cart[at].qty + qty);
  }
  // the - , + and Remove buttons
  function changeCartLine(pid, action) {
    var at = cartIndex(pid);
    if (at === -1) return;
    if (action === "inc") cart[at].qty = Math.min(MAX_QTY, cart[at].qty + 1);
    else if (action === "dec") cart[at].qty = Math.max(1, cart[at].qty - 1);
    else cart.splice(at, 1);
  }

  /* ---------- screens ---------- */
  // the first line of a message that is already translated, so applyStaticText must skip it
  function markDynamic(el) {
    el.setAttribute("data-dyn", "1");
  }
  // a "Saved!" style message, shown on the next screen that has a place for it
  function setFlash(tl, en) {
    flash = { tl: tl, en: en };
  }
  function showFlash(el) {
    if (!flash) {
      el.hidden = true;
      return;
    }
    clear(el);
    var message = bi(flash.tl, flash.en);
    message.firstChild.textContent = "✓ " + t(flash.tl);
    el.appendChild(message);
    el.hidden = false;
    announce(line(flash.tl, flash.en));
    flash = null;
  }
  // a red message in one of the error boxes. fieldId = where to put the cursor (optional)
  function showError(boxId, tl, en, fieldId) {
    var box = $(boxId);
    clear(box);
    box.appendChild(bi(tl, en));
    box.hidden = false;
    if (fieldId) $(fieldId).focus();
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
  // extra CSS class for sold out or running low
  function stockClass(p) {
    if (p.stock <= 0) return " is-out";
    return isLow(p) ? " is-low" : "";
  }
  // "name ........ money" line used by rows everywhere
  function nameAndMoney(tag, name, money) {
    var main = make(tag, "row-main");
    main.appendChild(make("span", "row-name", name));
    main.appendChild(make("span", "row-money", money));
    return main;
  }

  function makeTile(p) {
    var tile = makeButton("tile" + stockClass(p));
    tile.setAttribute("data-id", p.id);
    tile.appendChild(make("span", "tile-name", p.name));
    tile.appendChild(make("span", "tile-price", peso(p.price)));
    tile.appendChild(stockInfo(p));
    return tile;
  }

  // products whose name contains what was typed in the search box
  function searchProducts() {
    var term = $("search").value.replace(/^\s+|\s+$/g, "").toLowerCase();
    return products
      .slice()
      .sort(byName)
      .filter(function (p) {
        return !term || p.name.toLowerCase().indexOf(term) !== -1;
      });
  }

  function renderSellGrid() {
    var grid = $("sell-grid");
    clear(grid);
    $("search-wrap").hidden = products.length <= 8;
    var found = searchProducts();
    found.forEach(function (p) {
      grid.appendChild(makeTile(p));
    });
    $("sell-empty").hidden = found.length > 0;
    if (found.length === 0) renderSellEmpty();
  }

  function renderSellEmpty() {
    var noProducts = products.length === 0;
    if (noProducts) setBi("sell-empty-tl", "sell-empty-en", "Wala pang paninda. Magdagdag muna.", "No products yet. Add some first.");
    else setBi("sell-empty-tl", "sell-empty-en", "Walang nahanap.", "Nothing found.");
    $("sell-add").hidden = !noProducts;
  }

  // the "Sold! Undo" message
  function renderSoldMessage() {
    var msg = $("sell-msg");
    clear(msg);
    msg.hidden = !lastBill;
    if (!lastBill) return;
    var head = bi("Nabenta na!", "Sold!");
    head.firstChild.textContent = "✓ " + t("Nabenta na!");
    msg.appendChild(head);
    msg.appendChild(make("p", null, lastBill.summary));
    if (lastBill.credit) msg.appendChild(make("p", null, t("Utang ni") + " " + lastBill.credit));
    var undo = makeButton("bigbtn undo");
    undo.id = "sell-undo";
    undo.appendChild(bi("Ibalik (mali ang benta)", "Undo (wrong sale)"));
    msg.appendChild(undo);
  }

  function renderCartBar() {
    var lines = cartLines();
    var bar = $("cart-bar");
    bar.hidden = lines.length === 0;
    if (lines.length === 0) return;
    clear(bar);
    var count = cartCount(lines);
    bar.appendChild(bi("Tingnan ang Cart ({n})", "View Cart (" + count + ")", count));
    bar.appendChild(make("span", "cart-sum", peso(cartTotal(lines))));
  }

  function renderSell() {
    renderSellGrid();
    renderSoldMessage();
    renderCartBar();
  }

  function makeRow(p) {
    var row = makeButton("row" + stockClass(p));
    row.setAttribute("data-id", p.id);
    row.appendChild(nameAndMoney("span", p.name, peso(p.price)));
    var sub = make("span", "row-sub");
    sub.appendChild(stockInfo(p));
    row.appendChild(sub);
    if (isLow(p)) row.appendChild(lowFlag(p));
    return row;
  }
  function lowFlag(p) {
    if (p.stock <= 0) return make("span", "flag out", line("Ubos na", "Sold out"));
    return make("span", "flag", line("Mababa na", "Running low"));
  }

  // fill a list box with product rows
  function renderRows(listId, list) {
    var box = $(listId);
    clear(box);
    list.forEach(function (p) {
      box.appendChild(makeRow(p));
    });
  }

  function renderProducts() {
    showFlash($("products-flash"));
    renderRows("products-list", products.slice().sort(byName));
    $("products-empty").hidden = products.length > 0;
  }

  function renderLow() {
    showFlash($("low-flash"));
    var low = lowProducts();
    renderRows("low-list", low);
    $("low-empty").hidden = low.length > 0;
  }

  // sales that were made together (one Cart) are one "bill"
  function todayBills() {
    var map = {};
    var bills = [];
    todaySales().forEach(function (s) {
      if (!map[s.bill]) {
        map[s.bill] = { bill: s.bill, ts: s.ts, total: 0, credit: s.credit || null, lines: [] };
        bills.push(map[s.bill]);
      }
      map[s.bill].total += s.total;
      map[s.bill].lines.push(s);
    });
    return bills.sort(function (a, b) {
      return b.ts - a.ts;
    });
  }
  // "2 × Kape"
  function lineText(sale) {
    return sale.qty + " × " + sale.name;
  }

  function billRow(bill) {
    var row = make("div", "sale-row");
    row.appendChild(nameAndMoney("div", timeText(bill.ts), peso(bill.total)));
    bill.lines.forEach(function (sale) {
      row.appendChild(make("div", "row-sub", lineText(sale)));
    });
    if (bill.credit) row.appendChild(make("span", "flag", t("Utang ni") + " " + bill.credit));
    var cancel = makeButton("bigbtn");
    cancel.setAttribute("data-bill", bill.bill);
    cancel.appendChild(bi("Kanselahin ang benta", "Cancel this sale"));
    row.appendChild(cancel);
    return row;
  }

  function renderToday() {
    var stats = todayStats();
    var bills = todayBills();
    $("today-total").textContent = peso(stats.total);
    $("today-cash").textContent = peso(stats.total - stats.credit);
    $("today-credit").textContent = peso(stats.credit);
    $("today-count").textContent = line("{n} benta", bills.length + (bills.length === 1 ? " sale" : " sales"), bills.length);
    $("today-profit-box").hidden = !stats.hasCost;
    $("today-profit").textContent = peso(stats.profit);
    var box = $("today-list");
    clear(box);
    bills.forEach(function (bill) {
      box.appendChild(billRow(bill));
    });
    $("today-empty").hidden = bills.length > 0;
  }

  function debtRow(customer) {
    var row = makeButton("row");
    row.setAttribute("data-key", customer.key);
    row.appendChild(nameAndMoney("span", customer.name, peso(customer.bal)));
    row.appendChild(make("span", "row-sub", dateText(customer.last)));
    return row;
  }

  function renderDebts() {
    showFlash($("debts-flash"));
    var list = balances();
    $("debts-total").textContent = peso(totalOwed());
    var box = $("debts-list");
    clear(box);
    list.forEach(function (customer) {
      box.appendChild(debtRow(customer));
    });
    $("debts-empty").hidden = list.length > 0;
  }

  // one line in a customer's history: an utang or a payment
  function historyRow(entry) {
    var label = t(entry.kind === "bayad" ? "Bayad" : "Utang") + " · " + dateText(entry.ts);
    var row = make("div", "sale-row");
    row.appendChild(nameAndMoney("div", label, (entry.amount < 0 ? "−" : "+") + peso(Math.abs(entry.amount))));
    if (entry.note) row.appendChild(make("div", "row-sub", entry.note));
    return row;
  }

  function renderCustomer() {
    showFlash($("cust-flash"));
    var bal = balanceOf(custKey);
    $("h-customer").textContent = customerName(custKey);
    $("cust-balance").textContent = peso(Math.max(0, bal));
    $("pay-form").hidden = bal <= 0;
    $("pay-error").hidden = true;
    var box = $("cust-history");
    clear(box);
    debtsOf(custKey)
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .forEach(function (entry) {
        box.appendChild(historyRow(entry));
      });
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

  var RENDERERS = {
    home: renderHome,
    sell: renderSell,
    products: renderProducts,
    form: refreshFormTitle,
    low: renderLow,
    today: renderToday,
    debts: renderDebts,
    customer: renderCustomer,
    settings: renderSettings
  };
  function renderView(name) {
    RENDERERS[name]();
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
      notes.push(lineText({ qty: qty, name: p.name }));
    }
    if (creditName) {
      var note = notes.join(", ");
      if (note.length > MAX_NOTE) note = note.slice(0, MAX_NOTE - 3) + "...";
      debts.push({ id: newId("d"), kind: "utang", key: keyOf(creditName), name: creditName, amount: total, bill: bill, note: note, ts: ts });
    }
    save();
    lastBill = { bill: bill, summary: summaryOf(lines), credit: creditName || null };
    announce(line("Nabenta na!", "Sold!") + " " + lastBill.summary);
  }

  // What is on the sale sheet right now? null = nothing valid to sell yet.
  function sheetChoice() {
    var qty = sheetQty();
    if (!sheetProduct || $("sheet").hidden || qty === null) {
      updateSheet();
      return null;
    }
    return { p: sheetProduct, qty: qty };
  }

  function sellNow(lines, creditName) {
    hideOverlays();
    finalizeSale(lines, creditName);
    renderSell();
    var undo = $("sell-undo");
    if (undo) undo.focus();
  }

  function sellOne() {
    var choice = sheetChoice();
    if (choice) sellNow([choice], null);
  }

  function addFromSheet() {
    var choice = sheetChoice();
    if (!choice) return;
    addToCart(choice.p.id, choice.qty);
    save();
    hideOverlays();
    renderSell();
    announce(line("Idagdag sa Cart", "Added to Cart") + ": " + choice.qty + " " + choice.p.name);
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
    recentCustomers().forEach(function (name) {
      var chip = makeButton("chip", name);
      chip.setAttribute("data-name", name);
      box.appendChild(chip);
    });
  }

  function cartButton(cls, text, action, pid, label) {
    var button = makeButton(cls, text);
    button.setAttribute("data-cart", action);
    button.setAttribute("data-pid", pid);
    if (label) button.setAttribute("aria-label", label);
    return button;
  }

  function cartRow(p, qty) {
    var row = make("div", "cart-line");
    row.appendChild(nameAndMoney("div", p.name, peso(p.price * qty)));
    var ctrl = make("div", "cart-ctrl");
    var remove = cartButton("remove", undefined, "rm", p.id);
    remove.appendChild(bi("Alisin", "Remove"));
    ctrl.appendChild(cartButton("step-btn", "−", "dec", p.id, "Bawasan / Less"));
    ctrl.appendChild(make("span", "qty", String(qty)));
    ctrl.appendChild(cartButton("step-btn", "+", "inc", p.id, "Dagdagan / More"));
    ctrl.appendChild(remove);
    row.appendChild(ctrl);
    if (qty > p.stock) {
      row.appendChild(make("p", "warn", line("Kulang ang stock", "Stock is short") + " (" + p.stock + ")"));
    }
    return row;
  }

  function renderCart() {
    var lines = cartLines();
    var box = $("cart-lines");
    clear(box);
    lines.forEach(function (item) {
      box.appendChild(cartRow(item.p, item.qty));
    });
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

  function sellCart() {
    var lines = cartLines();
    if (lines.length === 0) return;
    var name = null;
    if (cartPay === "credit") {
      name = cleanName($("credit-name").value);
      if (!name) {
        showError("cart-error", "Ilagay ang pangalan ng may utang.", "Enter the customer's name.", "credit-name");
        return;
      }
    }
    cart = [];
    sellNow(lines, name);
  }

  function onCartClick(e) {
    var button = closest(e.target, this, function (el) {
      return !!el.getAttribute("data-cart");
    });
    if (!button) return;
    changeCartLine(button.getAttribute("data-pid"), button.getAttribute("data-cart"));
    save();
    if (cartLines().length === 0) closeCart();
    else renderCart();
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

  function nameTaken(name) {
    return products.some(function (p) {
      return p.id !== formId && p.name.toLowerCase() === name.toLowerCase();
    });
  }

  // Read and check the form. Returns the product fields, or null after showing what is wrong.
  function readProductForm() {
    function fail(tl, en, fieldId) {
      showError("form-error", tl, en, fieldId);
      return null;
    }
    var name = cleanName($("f-name").value);
    if (!name) return fail("Ilagay ang pangalan ng paninda.", "Enter the product name.", "f-name");
    if (nameTaken(name)) return fail("Meron nang ganitong paninda.", "You already have a product with this name.", "f-name");
    var price = parsePrice($("f-price").value);
    if (price === null || price <= 0) {
      return fail("Ilagay ang presyo. Halimbawa: 15 o 15.50", "Enter the price. Example: 15 or 15.50", "f-price");
    }
    var cost = cleanName($("f-cost").value) === "" ? 0 : parsePrice($("f-cost").value);
    if (cost === null) return fail("Mali ang puhunan. Halimbawa: 12 o 12.50", "The cost price is not right. Example: 12 or 12.50", "f-cost");
    var stock = parseWhole($("f-stock").value);
    if (stock === null) return fail("Ilagay kung ilan ang natira. Pwedeng 0.", "Enter how many are left. It can be 0.", "f-stock");
    var low = parseWhole($("f-low").value);
    if (low === null) {
      return fail("Ilagay ang bilang para sa paalala. Pwedeng 0.", "Enter the number for the reminder. It can be 0.", "f-low");
    }
    return { name: name, price: price, cost: cost, stock: stock, low: low };
  }

  function addProduct(fields) {
    products.push({
      id: newId("p"),
      name: fields.name,
      price: fields.price,
      cost: fields.cost,
      stock: fields.stock,
      low: fields.low
    });
  }

  function saveForm(event) {
    event.preventDefault();
    var fields = readProductForm();
    if (!fields) return;
    var p = formId ? findProduct(formId) : null;
    if (p) {
      Object.keys(fields).forEach(function (key) {
        p[key] = fields[key];
      });
    } else {
      addProduct(fields);
    }
    save();
    setFlash("Na-save na!", "Saved!");
    goBack();
  }

  function deleteProduct() {
    var p = formId ? findProduct(formId) : null;
    if (!p) return;
    askConfirm("Burahin ang paninda?", "Delete this product?", p.name, "Oo, burahin", "Yes, delete", function () {
      products.splice(products.indexOf(p), 1);
      save();
      setFlash("Nabura na.", "Deleted.");
      goBack();
    });
  }

  /* ---------- utang payments ---------- */
  function payError(tl, en) {
    showError("pay-error", tl, en, "pay-amount");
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
    debts.push({ id: newId("d"), kind: "bayad", key: custKey, name: customerName(custKey), amount: -amount, bill: null, note: "", ts: Date.now() });
    save();
    $("pay-amount").value = "";
    if (bal - amount <= 0) {
      setFlash("Bayad na lahat!", "All paid!");
      goBack();
    } else {
      setFlash("Na-save na!", "Saved!");
      renderCustomer();
    }
  }

  /* ---------- backup ---------- */
  function showSettingsError(tl, en) {
    showError("settings-error", tl, en);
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
    setFlash("Na-save na ang backup file.", "Backup file saved.");
    renderSettings();
  }

  // the backup as an object, or null if the text is not a Tindahan Ko backup
  function parseBackup(text) {
    try {
      var data = JSON.parse(text);
      var ok = data && data.app === "tindahan-ko" && data.products instanceof Array && data.sales instanceof Array;
      return ok ? data : null;
    } catch (e) {
      return null;
    }
  }

  function restore(newProducts, newSales, newDebts) {
    products = newProducts;
    sales = newSales;
    debts = newDebts;
    cart = [];
    fixLists();
    save();
    setFlash("Naibalik na ang backup.", "Backup restored.");
    renderSettings();
  }

  function askRestore(data) {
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
        restore(newProducts, newSales, newDebts);
      }
    );
  }

  function readBackup(file) {
    $("settings-error").hidden = true;
    if (file.size > MAX_FILE) {
      showSettingsError("Masyadong malaki ang file.", "The file is too big.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var data = parseBackup(String(reader.result));
      if (data) askRestore(data);
      else showSettingsError("Hindi ito tamang backup file.", "This is not a Tindahan Ko backup file.");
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

  // run action(element) when something with this attribute or class is tapped inside a box
  function onTap(boxId, matches, action) {
    on(boxId, "click", function (e) {
      var hit = closest(e.target, this, matches);
      if (hit) action(hit);
    });
  }
  function hasAttr(name) {
    return function (el) {
      return el.hasAttribute(name);
    };
  }
  // tapping this button opens that screen
  function opens(buttonId, view) {
    on(buttonId, "click", function () {
      go(view);
    });
  }
  function newProduct() {
    openForm(null);
  }

  on("go-sell", "click", function () {
    $("search").value = "";
    go("sell");
  });
  opens("go-products", "products");
  opens("go-today", "today");
  opens("go-debts", "debts");
  opens("go-settings", "settings");
  opens("home-low", "low");
  on("back", "click", goBack);
  on("sell-done", "click", goBack);
  on("sell-add", "click", newProduct);
  on("products-add", "click", newProduct);
  on("use-samples", "click", function () {
    SAMPLES.forEach(addProduct);
    save();
    renderProducts();
    announce(line("Nadagdag ang halimbawang paninda.", "Sample products added."));
  });

  on("search", "input", renderSell);

  function undoLastSale() {
    if (!lastBill) return;
    removeBill(lastBill.bill);
    lastBill = null;
    renderSell();
    announce(line("Naibalik na ang benta.", "Sale undone."));
  }

  // Tiles and the Undo button on the Sell screen
  function isSellTarget(el) {
    return el.id === "sell-undo" || el.id === "cart-bar" || el.classList.contains("tile");
  }
  onTap("view-sell", isSellTarget, function (hit) {
    if (hit.id === "sell-undo") {
      undoLastSale();
    } else if (hit.id === "cart-bar") {
      openCart();
    } else {
      var p = findProduct(hit.getAttribute("data-id"));
      if (p) openSheet(p);
    }
  });

  // Rows in Products and Running low open the edit screen
  function isRow(el) {
    return el.classList.contains("row");
  }
  function editRow(row) {
    openForm(row.getAttribute("data-id"));
  }
  onTap("products-list", isRow, editRow);
  onTap("low-list", isRow, editRow);

  // Cancel a sale from the Today list
  function askCancelSale(id) {
    var bill = todayBills().filter(function (b) {
      return b.bill === id;
    })[0];
    if (!bill) return;
    askConfirm(
      "Kanselahin ang benta?",
      "Cancel this sale?",
      bill.lines.map(lineText).join(", ") + " — " + peso(bill.total),
      "Oo, kanselahin",
      "Yes, cancel",
      function () {
        removeBill(id);
        renderToday();
        announce(line("Nakansela na ang benta.", "Sale cancelled."));
      }
    );
  }
  onTap("today-list", hasAttr("data-bill"), function (button) {
    askCancelSale(button.getAttribute("data-bill"));
  });

  onTap("debts-list", hasAttr("data-key"), function (row) {
    custKey = row.getAttribute("data-key");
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
  onTap("view-settings", hasAttr("data-setting"), function (button) {
    settings[button.getAttribute("data-setting")] = button.getAttribute("data-value");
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
  onTap("credit-chips", hasAttr("data-name"), function (chip) {
    $("credit-name").value = chip.getAttribute("data-name");
    $("cart-error").hidden = true;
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
  function closeOnOutsideTap(boxId, close) {
    on(boxId, "click", function (e) {
      if (e.target === this) close();
    });
  }
  closeOnOutsideTap("sheet", closeSheet);
  closeOnOutsideTap("cart", closeCart);
  closeOnOutsideTap("confirm", closeConfirm);

  function topBox() {
    if (!$("confirm").hidden) return $("confirm");
    if (!$("cart").hidden) return $("cart");
    return $("sheet");
  }

  function closeTopBox() {
    if (!$("confirm").hidden) closeConfirm();
    else if (!$("cart").hidden) closeCart();
    else closeSheet();
  }

  // the buttons and boxes you can Tab to right now
  function tabStops(box) {
    function isHidden(el) {
      return el.hidden;
    }
    var all = box.querySelectorAll("button:not([disabled]), input");
    return Array.prototype.filter.call(all, function (el) {
      return !closest(el, box.parentNode, isHidden);
    });
  }

  // keep the Tab key inside the open box
  function trapTab(e) {
    var box = topBox();
    var items = tabStops(box);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    if (e.shiftKey && (active === first || !box.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener("keydown", function (e) {
    var key = e.key || "";
    if (!overlayOpen()) return;
    if (key === "Escape" || key === "Esc") closeTopBox();
    else if (key === "Tab") trapTab(e);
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
