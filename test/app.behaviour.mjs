/* "Characterization" tests: they record what the app does TODAY, so a refactor can
   prove it changed nothing. Run:  node --test test/app.behaviour.mjs */
import { test } from "node:test";
import fs from "node:fs";
import { makeBrowser, matchSnapshot } from "./fake-browser.mjs";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const NOW = 1798000000000;

async function open(storage, historyStart) {
  const b = makeBrowser({ html: read("index.html"), now: NOW, storage, historyStart });
  b.run(read("app.js"));
  b.in = (id, selector, n = 0) => b.$(id).querySelectorAll(selector)[n];
  b.product = (id, text) => b.$(id).querySelectorAll("[data-id]").find((e) => e.textContent.includes(text));
  b.sell = (name) => b.tap(b.product("sell-grid", name));
  b.submit = (id) => b.$(id).dispatch("submit");
  b.key = (key, shiftKey = false) => b.doc.listeners.keydown[0]({ key, shiftKey, preventDefault: () => b.events.push("tab kept inside") });
  b.setting = (name, value) =>
    b.tap(b.doc.querySelectorAll("[data-setting]").find((e) => e.dataset.setting === name && e.dataset.value === value));
  b.outside = (id) => b.$(id).dispatch("click");
  b.step = (target, delta) =>
    b.tap(b.doc.querySelectorAll("[data-target]").find((e) => e.dataset.target === target && e.dataset.delta === delta));
  b.upload = (file) => {
    b.$("backup-file").files = [file];
    b.$("backup-file").dispatch("change");
  };
  return b;
}

async function fullTour(language) {
  const b = await open();
  const snap = (label) => b.snap(language + ": " + label);
  await snap("first visit");
  b.tap("go-settings");
  b.setting("lang", language);
  await snap("language chosen");
  b.tap("back");

  /* empty screens */
  for (const go of ["go-sell", "go-products", "go-today", "go-debts"]) {
    b.tap(go);
    await snap("empty " + go);
    b.tap("back");
  }

  /* samples, then every message of the product form */
  b.tap("go-products");
  b.tap("use-samples");
  await snap("samples");
  b.tap("products-add");
  await snap("new product");
  const save = async (label, fields) => {
    for (const [id, value] of Object.entries(fields)) b.type(id, value);
    b.submit("product-form");
    await snap(label);
  };
  await save("no name", {});
  await save("same name", { "f-name": "  itlog  (1 pc) " });
  await save("no price", { "f-name": "Yelo" });
  await save("zero price", { "f-price": "0" });
  await save("bad cost", { "f-price": "1,500.00", "f-cost": "x" });
  await save("bad stock", { "f-cost": "", "f-stock": "-" });
  await save("bad reminder", { "f-stock": "2", "f-low": "" });
  b.step("f-low", "1");
  b.step("f-stock", "20");
  b.step("f-stock", "-1");
  await save("saved new", {});
  for (let i = 0; i < 4; i++) {
    b.tap("products-add");
    await save("extra " + i, { "f-name": "Extra " + i, "f-price": "5,50", "f-cost": "3", "f-stock": "9", "f-low": "1" });
  }
  b.tap(b.product("products-list", "Yelo"));
  await snap("edit");
  await save("edited", { "f-name": "Yelo (bag)", "f-price": "7" });
  b.tap(b.product("products-list", "Yelo"));
  b.tap("form-delete");
  await snap("ask delete");
  b.tap("confirm-no");
  b.tap("form-delete");
  b.tap("confirm-yes");
  await snap("deleted");
  b.tap("back");

  /* low stock */
  b.tap("home-low");
  await snap("low list");
  b.tap(b.product("low-list", "Sabon"));
  await save("restocked", { "f-stock": "30" });
  b.tap("back");

  /* selling one thing */
  b.tap("go-sell");
  await snap("sell screen");
  b.type("search", "kape");
  await snap("search");
  b.type("search", "zzz");
  await snap("search nothing");
  b.type("search", "");
  b.sell("Itlog");
  await snap("sheet");
  b.step("sheet-qty", "1");
  b.step("sheet-qty", "1");
  b.step("sheet-qty", "1");
  await snap("more than stock");
  b.type("sheet-qty", "");
  b.tap("sheet-ok");
  b.tap("sheet-add");
  await snap("no number");
  b.tap("sheet-cancel");
  await snap("cancelled sheet");
  b.sell("Itlog");
  b.outside("sheet");
  b.sell("Itlog");
  b.key("Tab");
  b.$("sheet-add").focus();
  b.key("Tab");
  await snap("Tab wraps to the first button");
  b.key("Tab", true);
  await snap("Shift+Tab wraps to the last button");
  b.doc.body.focus();
  b.key("Tab", true);
  await snap("Shift+Tab from outside the box");
  b.key("Escape");
  b.sell("Kape");
  b.tap("sheet-ok");
  await snap("sold one");
  b.tap("sell-undo");
  await snap("undone");

  /* the Cart */
  b.sell("Itlog");
  b.type("sheet-qty", "5");
  b.tap("sheet-add");
  await snap("in the cart");
  b.sell("Kape");
  await snap("sheet with a cart");
  b.tap("sheet-add");
  b.sell("Kape");
  b.tap("sheet-add");
  b.tap("cart-bar");
  await snap("cart open");
  const cartButton = (kind, n = 0) => b.$("cart-lines").querySelectorAll("[data-cart]").filter((e) => e.dataset.cart === kind)[n];
  b.tap(cartButton("inc"));
  b.tap(cartButton("dec", 1));
  b.tap(cartButton("dec", 1));
  b.tap(cartButton("dec", 1));
  await snap("cart changed");
  b.tap(cartButton("rm", 1));
  await snap("one removed");
  b.tap("pay-credit");
  b.tap("cart-ok");
  await snap("no name");
  b.type("credit-name", "  Aling   Nena ");
  b.tap("cart-ok");
  await snap("sold on credit");
  b.sell("Lucky");
  b.tap("sheet-add");
  b.tap("cart-bar");
  b.tap("pay-credit");
  await snap("name chips");
  b.tap(b.in("credit-chips", ".chip"));
  await snap("chip picked");
  b.tap("cart-ok");
  await snap("second credit");
  b.sell("Lucky");
  b.tap("sheet-add");
  b.tap("cart-bar");
  b.tap("cart-clear");
  b.tap("confirm-no");
  b.outside("cart");
  b.tap("cart-bar");
  b.tap(cartButton("rm"));
  await snap("removed the last one");
  b.sell("Lucky");
  b.tap("sheet-add");
  b.tap("cart-bar");
  b.tap("cart-clear");
  b.key("Escape");
  await snap("escape closes the question");
  b.tap("cart-clear");
  b.tap("confirm-yes");
  await snap("cleared");
  b.sell("Lucky");
  b.tap("sheet-add");
  b.tap("cart-bar");
  b.tap("cart-back");
  b.tap("cart-bar");
  b.history.back();
  await snap("phone back closes the cart");
  b.tap("cart-bar");
  b.tap("cart-ok");
  await snap("cash cart sold");
  b.tap("sell-done");

  /* today and debts */
  b.tap("go-today");
  await snap("today");
  b.tap(b.in("today-list", "[data-bill]"));
  await snap("ask cancel sale");
  b.outside("confirm");
  b.tap(b.in("today-list", "[data-bill]"));
  b.tap("confirm-yes");
  await snap("sale cancelled");
  b.tap("back");
  b.tap("go-debts");
  await snap("debts");
  b.tap(b.in("debts-list", "[data-key]"));
  await snap("customer");
  const pay = async (label, amount) => {
    b.type("pay-amount", amount);
    b.submit("pay-form");
    await snap(label);
  };
  await pay("no amount", "");
  await pay("too much", "9999");
  await pay("part paid", "5");
  b.tap("pay-all");
  await snap("pay all filled");
  b.submit("pay-form");
  await snap("all paid");
  b.tap("back");

  /* backup */
  b.tap("go-settings");
  b.setting("size", "normal");
  b.setting("theme", "dark");
  await snap("settings");
  b.tap("backup-save");
  b.advance(4000);
  await snap("backup saved");
  b.tap("backup-restore");
  b.upload({ size: 6 * 1024 * 1024 });
  await snap("too big");
  b.upload({ size: 10, text: "nope" });
  await snap("not json");
  b.upload({ size: 10, broken: true });
  await snap("unreadable");
  b.upload({
    size: 100,
    text: JSON.stringify({
      app: "tindahan-ko",
      products: [{ id: "p1", name: "Asin", price: 500, stock: 2, low: 1 }, { bad: true }],
      sales: [{ id: "s1", name: "Asin", qty: 2, total: 1000, ts: NOW }, { id: "old", name: "x", qty: 1, total: 1, ts: 5 }],
    }),
  });
  await snap("ask restore");
  b.tap("confirm-yes");
  await snap("restored");
  b.tap("back");
  b.tap("go-today");
  await snap("today after restore");

  b.localStorage.failing = true;
  b.tap("back");
  b.tap("go-settings");
  b.setting("theme", "light");
  await snap("cannot save");
  b.doc.listeners.visibilitychange[0]();
  b.window.emit("popstate", { state: { v: "nowhere" } });
  await snap("unknown history goes home");
  return b.text();
}

test("sari-sari store behaves the same as before", async () => {
  let all = "";
  for (const language of ["tl", "ceb", "en"]) all += await fullTour(language);

  const broken = await open(
    { "tindahan.products.v1": "{x", "tindahan.sales.v1": "{}", "tindahan.settings.v1": '{"size":"huge","lang":"fr"}' },
    { v: "today" },
  );
  await broken.snap("broken data, reload on today");
  all += broken.text();

  const onForm = await open({}, { v: "form" });
  await onForm.snap("reload on the form goes home");
  all += onForm.text();

  /* many customers: the order of the debts list and of the name buttons */
  const debt = (id, name, amount, minutesAgo, kind = "utang") => ({
    id, kind, key: name.toLowerCase(), name, amount, bill: null, note: "", ts: NOW - minutesAgo * 60000,
  });
  const many = await open({
    "tindahan.debts.v1": JSON.stringify([
      debt("1", "Ana", 500, 90), debt("2", "Ben", 9000, 80), debt("3", "Cora", 100, 70), debt("4", "Dodong", 4000, 60),
      debt("5", "Ella", 200, 50), debt("6", "Fe", 7000, 40), debt("7", "Gina", 300, 30), debt("8", "Cora", -100, 20, "bayad"),
      debt("9", "ANA", 800, 10),
    ]),
    "tindahan.products.v1": JSON.stringify([{ id: "p1", name: "Asin", price: 500, stock: 2000, low: 1 }]),
  });
  many.tap("go-debts");
  await many.snap("many debtors");
  many.tap(many.in("debts-list", "[data-key]", 2));
  await many.snap("one of them");
  many.tap("back");
  many.tap("back");
  many.tap("go-sell");
  many.sell("Asin");
  many.type("sheet-qty", "999");
  many.tap("sheet-add");
  many.sell("Asin");
  many.tap("sheet-add");
  many.tap("cart-bar");
  many.tap("pay-credit");
  await many.snap("six recent names, at most 999 in the Cart");
  many.type("credit-name", "A very long customer name for the note");
  many.tap("cart-ok");
  all += many.text();

  matchSnapshot(new URL("behaviour.snapshot.txt", import.meta.url), all);
});
