/* Tindahan Ko: inventory and sales for a sari-sari store.
   Written in plain ES5 (var + function, no arrow functions, no template strings)
   so it also runs on old Android phones.

   Everything is saved in localStorage as TEXT (JSON). Money is kept in centavos
   (whole numbers) so there are no 0.1 + 0.2 mistakes. All text from the user is
   shown with textContent, never innerHTML. */
(function () {
  "use strict";

  var PRODUCTS_KEY = "tindahan.products.v1";
  var SALES_KEY = "tindahan.sales.v1";
  var KEEP_DAYS = 90; // older sales are dropped so the storage never gets too big
  var DAY = 24 * 60 * 60 * 1000;
  var VIEWS = ["home", "sell", "products", "form", "low", "today"];

  var SAMPLES = [
    { name: "Lucky Me Pancit Canton", price: 1600, stock: 24, low: 6 },
    { name: "Kape 3-in-1", price: 800, stock: 40, low: 10 },
    { name: "Itlog (1 pc)", price: 1000, stock: 3, low: 6 },
    { name: "Asukal (1/4 kilo)", price: 2500, stock: 12, low: 4 },
    { name: "Sabon (1 bar)", price: 2000, stock: 0, low: 3 }
  ];

  var products = [];
  var sales = [];
  var currentView = "home";
  var formId = null; // id of the product being edited, or null for a new one
  var sheetProduct = null; // product in the sale sheet
  var lastSale = null; // the sale that can still be undone from the Sell screen
  var flash = null; // {tl, en}: "Saved!" message shown once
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
  // Tagalog on top (big), English under it (smaller)
  function bi(tl, en) {
    var wrap = make("span", "bi");
    wrap.appendChild(make("span", "tl", tl));
    wrap.appendChild(make("span", "en", en));
    return wrap;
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
  function isGoodProduct(p) {
    return (
      p &&
      typeof p.id === "string" &&
      typeof p.name === "string" &&
      typeof p.price === "number" &&
      typeof p.stock === "number" &&
      typeof p.low === "number"
    );
  }
  function isGoodSale(s) {
    return (
      s &&
      typeof s.id === "string" &&
      typeof s.name === "string" &&
      typeof s.qty === "number" &&
      typeof s.total === "number" &&
      typeof s.ts === "number"
    );
  }
  function loadList(key, test) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return [];
      var data = JSON.parse(raw);
      if (!(data instanceof Array)) return [];
      var out = [];
      for (var i = 0; i < data.length; i++) {
        if (test(data[i])) out.push(data[i]);
      }
      return out;
    } catch (e) {
      return [];
    }
  }
  function save() {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
      localStorage.setItem(SALES_KEY, JSON.stringify(sales));
      $("storage-note").hidden = true;
      return true;
    } catch (e) {
      $("storage-note").hidden = false;
      return false;
    }
  }
  function load() {
    products = loadList(PRODUCTS_KEY, isGoodProduct);
    var cutoff = Date.now() - KEEP_DAYS * DAY;
    var all = loadList(SALES_KEY, isGoodSale);
    sales = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].ts >= cutoff) sales.push(all[i]);
    }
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
  function todayTotal() {
    var list = todaySales();
    var sum = 0;
    for (var i = 0; i < list.length; i++) sum += list[i].total;
    return sum;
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

  /* ---------- screens ---------- */
  function showFlash(el) {
    if (flash) {
      clear(el);
      var wrap = make("span", "bi");
      wrap.appendChild(make("span", "tl", "✓ " + flash.tl));
      wrap.appendChild(make("span", "en", flash.en));
      el.appendChild(wrap);
      el.hidden = false;
      announce(flash.tl + ". " + flash.en);
      flash = null;
    } else {
      el.hidden = true;
    }
  }

  function renderHome() {
    $("home-total").textContent = peso(todayTotal());
    var low = lowProducts();
    var btn = $("home-low");
    if (low.length === 0) {
      btn.hidden = true;
    } else {
      btn.hidden = false;
      $("home-low-tl").textContent = "May " + low.length + " paninda na malapit nang maubos";
      $("home-low-en").textContent = low.length + (low.length === 1 ? " product is" : " products are") + " running low";
    }
  }

  function stockInfo(p) {
    if (p.stock <= 0) return bi("Ubos na", "Sold out");
    return bi("Natira: " + p.stock, "Left: " + p.stock);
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
    var empty = $("sell-empty");
    if (list.length === 0) {
      empty.hidden = false;
      if (products.length === 0) {
        $("sell-empty-tl").textContent = "Wala pang paninda. Magdagdag muna.";
        $("sell-empty-en").textContent = "No products yet. Add some first.";
        $("sell-add").hidden = false;
      } else {
        $("sell-empty-tl").textContent = "Walang nahanap.";
        $("sell-empty-en").textContent = "Nothing found.";
        $("sell-add").hidden = true;
      }
    } else {
      empty.hidden = true;
    }
    // the "Sold! Undo" message
    var msg = $("sell-msg");
    clear(msg);
    if (lastSale) {
      var head = bi("Nabenta na!", "Sold!");
      head.firstChild.textContent = "✓ Nabenta na!";
      msg.appendChild(head);
      msg.appendChild(make("p", null, lastSale.qty + " × " + lastSale.name + " — " + peso(lastSale.total)));
      var undo = make("button", "bigbtn undo");
      undo.type = "button";
      undo.id = "sell-undo";
      undo.appendChild(bi("Ibalik (mali ang benta)", "Undo (wrong sale)"));
      msg.appendChild(undo);
      msg.hidden = false;
    } else {
      msg.hidden = true;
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
        p.stock <= 0 ? make("span", "flag out", "Ubos na · Sold out") : make("span", "flag", "Mababa na · Running low")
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

  function renderToday() {
    var list = todaySales().sort(function (a, b) {
      return b.ts - a.ts;
    });
    $("today-total").textContent = peso(todayTotal());
    $("today-count").textContent = list.length + (list.length === 1 ? " benta / sale" : " benta / sales");
    var box = $("today-list");
    clear(box);
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var row = make("div", "sale-row");
      var main = make("div", "row-main");
      main.appendChild(make("span", "row-name", s.qty + " × " + s.name));
      main.appendChild(make("span", "row-money", peso(s.total)));
      row.appendChild(main);
      row.appendChild(make("div", "row-sub", timeText(s.ts)));
      var cancel = make("button", "bigbtn");
      cancel.type = "button";
      cancel.setAttribute("data-sale", s.id);
      cancel.appendChild(bi("Kanselahin ang benta", "Cancel this sale"));
      row.appendChild(cancel);
      box.appendChild(row);
    }
    $("today-empty").hidden = list.length > 0;
  }

  function renderView(name) {
    if (name === "home") renderHome();
    else if (name === "sell") renderSell();
    else if (name === "products") renderProducts();
    else if (name === "low") renderLow();
    else if (name === "today") renderToday();
  }

  function show(name) {
    var changed = name !== currentView;
    for (var i = 0; i < VIEWS.length; i++) {
      $("view-" + VIEWS[i]).hidden = VIEWS[i] !== name;
    }
    currentView = name;
    $("back").hidden = name === "home";
    if (name !== "sell") lastSale = null;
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

  /* ---------- the sale sheet (tap a product, tap IBENTA) ---------- */
  function overlayOpen() {
    return !$("sheet").hidden || !$("confirm").hidden;
  }
  function hideOverlays() {
    $("sheet").hidden = true;
    $("confirm").hidden = true;
    sheetProduct = null;
    confirmAction = null;
  }

  function updateSheet() {
    var qty = parseWhole($("sheet-qty").value);
    var ok = sheetProduct && qty !== null && qty >= 1;
    var warn = $("sheet-warn");
    $("sheet-ok").disabled = !ok;
    if (!ok) {
      $("sheet-total").textContent = peso(0);
      warn.textContent = "Maglagay ng bilang. / Enter a number.";
      warn.hidden = false;
      return;
    }
    $("sheet-total").textContent = peso(sheetProduct.price * qty);
    if (qty > sheetProduct.stock) {
      warn.textContent =
        "Kulang ang stock sa listahan (natira: " +
        sheetProduct.stock +
        "). Pwede pa ring ibenta. / Stock list is short (left: " +
        sheetProduct.stock +
        "). You can still sell.";
      warn.hidden = false;
    } else {
      warn.hidden = true;
    }
  }

  function openSheet(p) {
    sheetProduct = p;
    $("sheet-name").textContent = p.name;
    $("sheet-price").textContent = peso(p.price) + " isa / each";
    $("sheet-qty").value = "1";
    updateSheet();
    $("sheet").hidden = false;
    $("sheet-name").focus();
  }

  function closeSheet() {
    var id = sheetProduct ? sheetProduct.id : null;
    hideOverlays();
    // put the focus back on the same tile
    var tiles = $("sell-grid").querySelectorAll(".tile");
    for (var i = 0; i < tiles.length; i++) {
      if (tiles[i].getAttribute("data-id") === id) {
        tiles[i].focus();
        break;
      }
    }
  }

  function sell() {
    if (!sheetProduct || $("sheet").hidden) return;
    var qty = parseWhole($("sheet-qty").value);
    if (qty === null || qty < 1) {
      updateSheet();
      return;
    }
    var p = sheetProduct;
    var sale = { id: newId("s"), pid: p.id, name: p.name, price: p.price, qty: qty, total: p.price * qty, ts: Date.now() };
    sales.push(sale);
    p.stock = Math.max(0, p.stock - qty);
    save();
    lastSale = sale;
    hideOverlays();
    renderSell();
    announce("Nabenta na! Sold! " + qty + " " + sale.name + " " + peso(sale.total));
    var undo = $("sell-undo");
    if (undo) undo.focus();
  }

  function removeSale(id) {
    for (var i = 0; i < sales.length; i++) {
      if (sales[i].id === id) {
        var s = sales[i];
        sales.splice(i, 1);
        var p = findProduct(s.pid);
        if (p) p.stock += s.qty; // the goods go back on the shelf
        save();
        return s;
      }
    }
    return null;
  }

  /* ---------- big yes / no question ---------- */
  function askConfirm(tl, en, detail, yesTl, yesEn, action) {
    $("confirm-tl").textContent = tl;
    $("confirm-en").textContent = en;
    $("confirm-detail").textContent = detail;
    $("confirm-yes-tl").textContent = yesTl;
    $("confirm-yes-en").textContent = yesEn;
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
    $("form-title-tl").textContent = p ? "Ayusin ang Paninda" : "Magdagdag ng Paninda";
    $("form-title-en").textContent = p ? "Edit product" : "Add a product";
    $("f-name").value = p ? p.name : "";
    $("f-price").value = p ? String(p.price / 100) : "";
    $("f-stock").value = p ? String(p.stock) : "0";
    $("f-low").value = p ? String(p.low) : "5";
    $("form-error").hidden = true;
    $("form-delete").hidden = !p;
    go("form");
  }

  function saveForm(event) {
    event.preventDefault();
    var name = $("f-name").value.replace(/\s+/g, " ").replace(/^ | $/g, "");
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
      p.stock = stock;
      p.low = low;
    } else {
      products.push({ id: newId("p"), name: name, price: price, stock: stock, low: low });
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

  /* ---------- number buttons (- and +) ---------- */
  function step(btn) {
    var input = $(btn.getAttribute("data-target"));
    var min = parseInt(btn.getAttribute("data-min"), 10);
    var max = parseInt(btn.getAttribute("data-max"), 10);
    var delta = parseInt(btn.getAttribute("data-delta"), 10);
    var now = parseWhole(input.value);
    if (now === null) now = min;
    var next = Math.min(max, Math.max(min, now + delta));
    input.value = String(next);
    if (input.id === "sheet-qty") updateSheet();
  }

  /* ---------- events ---------- */
  function on(id, type, fn) {
    $(id).addEventListener(type, fn);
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
      products.push({ id: newId("p"), name: s.name, price: s.price, stock: s.stock, low: s.low });
    }
    save();
    renderProducts();
    announce("Nadagdag ang halimbawang paninda. Sample products added.");
  });

  on("search", "input", renderSell);

  // Tiles on the Sell screen, and the Undo button (event delegation)
  on("view-sell", "click", function (e) {
    var el = e.target;
    while (el && el !== this) {
      if (el.id === "sell-undo" && lastSale) {
        var s = removeSale(lastSale.id);
        lastSale = null;
        renderSell();
        if (s) announce("Naibalik na ang benta. Sale undone.");
        return;
      }
      if (el.classList && el.classList.contains("tile")) {
        var p = findProduct(el.getAttribute("data-id"));
        if (p) openSheet(p);
        return;
      }
      el = el.parentNode;
    }
  });

  // Rows in Products and Running low open the edit screen
  function rowClick(e) {
    var el = e.target;
    while (el && el !== this) {
      if (el.classList && el.classList.contains("row")) {
        openForm(el.getAttribute("data-id"));
        return;
      }
      el = el.parentNode;
    }
  }
  on("products-list", "click", rowClick);
  on("low-list", "click", rowClick);

  // Cancel a sale from the Today list
  on("today-list", "click", function (e) {
    var el = e.target;
    while (el && el !== this) {
      var id = el.getAttribute && el.getAttribute("data-sale");
      if (id) {
        var found = null;
        for (var i = 0; i < sales.length; i++) {
          if (sales[i].id === id) found = sales[i];
        }
        if (!found) return;
        askConfirm(
          "Kanselahin ang benta?",
          "Cancel this sale?",
          found.qty + " × " + found.name + " — " + peso(found.total),
          "Oo, kanselahin",
          "Yes, cancel",
          function () {
            removeSale(id);
            renderToday();
            announce("Nakansela na ang benta. Sale cancelled.");
          }
        );
        return;
      }
      el = el.parentNode;
    }
  });

  on("product-form", "submit", saveForm);
  on("form-delete", "click", deleteProduct);

  // - and + buttons (also the +5 +10 +20 buttons)
  document.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== document) {
      if (el.classList && el.classList.contains("step-btn")) {
        step(el);
        return;
      }
      el = el.parentNode;
    }
  });

  on("sheet-qty", "input", updateSheet);
  on("sheet-ok", "click", sell);
  on("sheet-cancel", "click", closeSheet);
  on("confirm-no", "click", closeConfirm);
  on("confirm-yes", "click", function () {
    var action = confirmAction;
    closeConfirm();
    if (action) action();
  });

  // Tap the dark area outside the sheet = cancel
  on("sheet", "click", function (e) {
    if (e.target === this) closeSheet();
  });
  on("confirm", "click", function (e) {
    if (e.target === this) closeConfirm();
  });

  document.addEventListener("keydown", function (e) {
    var key = e.key || "";
    if ((key === "Escape" || key === "Esc") && overlayOpen()) {
      if (!$("confirm").hidden) closeConfirm();
      else closeSheet();
      return;
    }
    if (key === "Tab" && overlayOpen()) {
      // keep the Tab key inside the open box
      var box = !$("confirm").hidden ? $("confirm") : $("sheet");
      var items = box.querySelectorAll("button:not([disabled]), input");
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
      hideOverlays();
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
    var startView = "home";
    try {
      var s = history.state;
      if (s && s.v && s.v !== "form" && VIEWS.indexOf(s.v) !== -1) startView = s.v;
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
