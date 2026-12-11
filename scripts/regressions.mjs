import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { devices } from "playwright";

import { selectLanguage } from "./select-language.mjs";

async function checkCatalog(page, context, origin, records) {
  const cdp = await context.newCDPSession(page);

  const search = page.getByRole("textbox");

  await page.goto(origin + "/ru/catalog?budget=&q=%20");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  assert.equal(await page.getByTestId("catalog-results").count(), 0);
  assert.equal(
    await page
      .locator(
        "button[aria-controls=catalog-filters] strong, #catalog-filters [role=combobox]:not([data-value='']), [data-testid=catalog-results] button",
      )
      .count(),
    0,
  );
  await page.goto(origin + "/ru/catalog?budget=0");
  const free = records.filter((record) => record.budget === 0);

  assert.equal(
    await page.locator("[data-testid=catalog-results] strong").innerText(),
    String(free.length),
  );
  assert.equal(
    await page
      .getByRole("combobox", { name: "На старте", exact: true })
      .innerText(),
    "Бесплатно",
  );
  console.log("Budget · the result count appears only with a filter");

  const searchLabel = page.locator("label").filter({ has: search });
  const searchOutline = () =>
    searchLabel.evaluate((label) => getComputedStyle(label).outlineStyle);
  await searchLabel.click({ position: { x: 3, y: 3 } });
  await search.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await searchOutline(), "none");
  await page.keyboard.press("Tab");
  await search.and(page.locator(":focus-visible")).waitFor();
  assert.notEqual(await searchOutline(), "none");
  await page.goto(
    origin +
      "/ru/catalog?category=games&place=home&budget=0&duration=120&format=solo&kind=hobby&q=шахматы&page=2",
  );
  await page.locator("article[data-id=chess]").waitFor();
  const activeFilters = new URL(page.url()).searchParams;
  const categories = page.getByRole("group", { name: "Категория" });
  const games = categories.getByRole("button", { name: "Игры", pressed: true });
  await games.focus();
  await page.keyboard.press("Enter");
  activeFilters.delete("category");
  activeFilters.delete("page");
  await page.waitForURL(
    (url) => url.searchParams.toString() === activeFilters.toString(),
  );
  await categories
    .getByRole("button", { name: "Игры", pressed: false })
    .waitFor();
  assert.equal(
    await categories.getByRole("button", { pressed: true }).count(),
    0,
  );

  for (const [key, label] of [
    ["budget", "На старте"],
    ["place", "Место"],
    ["duration", "Сколько времени"],
    ["format", "Формат"],
    ["kind", "Тип занятия"],
  ]) {
    const clear = page.getByRole("button", {
      name: "Сбросить фильтр «" + label + "»",
      exact: true,
    });
    await clear.focus();
    await page.keyboard.press("Enter");
    activeFilters.delete(key);
    activeFilters.delete("page");
    await page.waitForURL(
      (url) => url.searchParams.toString() === activeFilters.toString(),
    );
    await page
      .getByRole("combobox", { name: label, exact: true })
      .and(page.locator(":focus"))
      .waitFor();
    assert.equal(await page.getByRole("listbox").count(), 0);
    assert.equal(await clear.count(), 0);
  }
  assert.equal(await search.inputValue(), "шахматы");

  await page.goto(origin + "/ru/catalog");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  try {
    for (const delay of [45, 0]) {
      await search.pressSequentially("линогравюра", { delay });
      await page.waitForFunction(
        () => new URL(location.href).searchParams.get("q") === "линогравюра",
      );
      assert.equal(await search.inputValue(), "линогравюра");
      await page.locator('article[data-id][data-id="linocut"]').waitFor();
      await page.getByRole("button", { name: "Очистить поиск" }).click();
      assert.equal(await search.inputValue(), "");
      await search.and(page.locator(":focus")).waitFor();
    }
  } finally {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }
  console.log(
    "Search · rapid typing survives a 4× CPU slowdown in the input, URL and results",
  );
}

async function checkCategorySelection(page, origin, records) {
  await page.goto(origin + "/ru/catalog?category=collect&budget=0&page=2");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  const categories = page.getByRole("group", { name: "Категория" });
  const nature = categories.locator('button[data-interest="nature"]');
  const craft = categories.locator('button[data-interest="craft"]');
  await nature.click({ modifiers: ["Control"] });
  await craft.click({ modifiers: ["Shift"] });
  await page.waitForURL(
    (url) =>
      url.searchParams.getAll("category").join(",") === "collect,nature,craft",
  );
  assert.equal(
    await categories.getByRole("button", { pressed: true }).count(),
    3,
  );

  await craft.click({ modifiers: ["Shift"] });
  await page.waitForURL(
    (url) => url.searchParams.getAll("category").join(",") === "collect,nature",
  );
  const filters = new URL(page.url()).searchParams;
  assert.equal(filters.get("budget"), "0");
  assert.equal(filters.has("page"), false);

  await page.reload();
  assert.equal(
    await categories.getByRole("button", { pressed: true }).count(),
    2,
  );
  const matches = records.filter(
    (a) =>
      a.budget === 0 &&
      a.categories.some(
        (category) => category === "collect" || category === "nature",
      ),
  );
  assert.equal(
    await page.getByTestId("catalog-results").locator("strong").innerText(),
    String(matches.length),
  );

  await craft.click();
  await page.waitForURL(
    (url) => url.searchParams.getAll("category").join(",") === "craft",
  );
  assert.equal(
    await categories.getByRole("button", { pressed: true }).count(),
    1,
  );
  await craft.click();
  await page.waitForURL((url) => !url.searchParams.has("category"));
  assert.equal(new URL(page.url()).searchParams.get("budget"), "0");
  assert.equal(
    await categories.getByRole("button", { pressed: true }).count(),
    0,
  );
  console.log(
    "Categories · plain selection and removal, modifier toggles and reload",
  );
}

async function checkTouchCategories(browser, origin) {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    locale: "ru-RU",
  });
  try {
    await page.goto(origin + "/catalog?category=craft");
    const bookmark = page.getByTestId("bookmark").first();
    await bookmark.tap();
    await page
      .locator('[data-testid=bookmark][aria-pressed="true"]')
      .first()
      .waitFor();
    const categories = page.getByRole("group", { name: "Категория" });
    const nature = categories.getByRole("button", { name: "Природа" });
    await nature.tap();
    await page.waitForURL(
      (url) => url.searchParams.getAll("category").join(",") === "nature",
    );
    assert.equal(
      await categories.getByRole("button", { pressed: true }).count(),
      1,
    );
    await nature.tap();
    await page.waitForURL((url) => !url.searchParams.has("category"));
    assert.equal(
      await categories.getByRole("button", { pressed: true }).count(),
      0,
    );
    console.log("Touch categories · tap to replace, tap again to clear");
  } finally {
    await page.close();
  }
}

async function checkKeyboardControls(page, origin) {
  await page.goto(origin + "/ru/discover");
  await page.locator("[data-testid=bookmark]:enabled").waitFor();
  const language = page.locator("header").getByRole("combobox");
  await language.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("listbox").waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  const focused = page.locator(":focus");
  await language.and(focused).waitFor();
  assert.equal(
    await page.locator("[data-leaving]").getAttribute("data-id"),
    "linocut",
  );
  assert.equal(
    await page.locator("[data-leaving]").getAttribute("data-leaving"),
    "false",
  );

  const opener = page.getByRole("link", { name: "Линогравюра" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  const bookmark = dialog.getByTestId("bookmark");
  const lastRating = dialog.getByRole("button", {
    name: "Интересно",
    exact: true,
    disabled: false,
  });
  await lastRating.waitFor();
  const close = dialog.getByRole("button", { name: "Закрыть" });
  await dialog.getByRole("region").and(focused).waitFor();
  await page.keyboard.press("Tab");
  await bookmark.and(focused).waitFor();
  await lastRating.focus();
  await page.keyboard.press("Tab");
  await close.and(focused).waitFor();
  await page.keyboard.press("Shift+Tab");
  await lastRating.and(focused).waitFor();
  await close.focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  await opener.and(focused).waitFor();
  console.log(
    "Keyboard controls · language selection leaves the feed in place, the dialog traps focus and closing restores its opener",
  );
}

async function checkActivityLinks(page, origin) {
  const catalogUrl = origin + "/ru/catalog?category=craft";
  const detailUrl = origin + "/ru/hobbies/bookbinding";

  await page.goto(catalogUrl);
  const link = page.locator('[data-id="bookbinding"] a:not([aria-label])');
  const dialog = page.getByRole("dialog");

  assert.equal(await link.evaluate((a) => a.href), detailUrl);
  await link.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(detailUrl);
  await dialog.waitFor();
  await page
    .locator('button[data-interest="craft"][aria-pressed="true"]')
    .waitFor();
  await page.goBack();
  await page.waitForURL(catalogUrl);
  await dialog.waitFor({ state: "hidden" });

  await page.goForward();
  await page.waitForURL(detailUrl);
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await page.waitForURL(catalogUrl);
  await dialog.waitFor({ state: "hidden" });

  const [tab] = await Promise.all([
    page.context().waitForEvent("page"),
    link.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  try {
    await tab.waitForURL(detailUrl);
    await tab
      .getByRole("main")
      .getByRole("heading", { level: 1, name: "Переплёт книг" })
      .waitFor();
    assert.equal(await tab.getByRole("dialog").count(), 0);
    assert.equal(page.url(), catalogUrl);
    assert.equal(await dialog.count(), 0);
  } finally {
    await tab.close();
  }
  await link.click();
  await dialog.waitFor();
  await page.reload();
  await page
    .getByRole("heading", { level: 1, name: "Переплёт книг" })
    .waitFor();
  assert.equal(await dialog.count(), 0);
  console.log(
    "Activity links · filtered background, Back/Forward, new tab and refresh on the standalone page",
  );
}

async function checkDialogMotion(page, origin) {
  await page.goto(origin + "/ru/catalog?category=craft");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  const link = page.locator('[data-id="bookbinding"] a:not([aria-label])');
  const dialog = page.locator('[role="dialog"]');
  await page.evaluate(() => {
    window.dialogFades = [];
    document.addEventListener("animationstart", (event) => {
      const el = event.target;
      if (el.matches('[role="dialog"], [role="presentation"]'))
        window.dialogFades.push({ role: el.role, closing: false });
    });
    document.addEventListener("transitionrun", (event) => {
      const el = event.target;
      if (event.propertyName !== "opacity") return;
      if (!el.matches('[role="dialog"], [role="presentation"]')) return;
      window.dialogFades.push({
        role: el.role,
        closing: el.hasAttribute("data-ending-style"),
        hasDetails: Boolean(el.querySelector("h2")),
      });
    });
  });

  await link.click();
  await dialog.getByRole("heading", { name: "Переплёт книг" }).waitFor();
  await page.waitForFunction(() =>
    window.dialogFades.some((fade) => fade.role === "dialog" && !fade.closing),
  );
  await dialog.evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished)),
  );
  await page.goBack();
  await dialog.waitFor({ state: "detached" });
  const fades = await page.evaluate(() => window.dialogFades);
  for (const role of ["dialog", "presentation"]) {
    assert.ok(fades.some((fade) => fade.role === role && !fade.closing));
    assert.ok(fades.some((fade) => fade.role === role && fade.closing));
  }
  assert.ok(fades.some((fade) => fade.closing && fade.hasDetails));

  await page.emulateMedia({ reducedMotion: "reduce" });
  try {
    await page.evaluate(() => {
      window.dialogFades = [];
    });
    await page.goForward();
    await dialog.getByRole("heading", { name: "Переплёт книг" }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert.deepEqual(await page.evaluate(() => window.dialogFades), []);
  } finally {
    await page.emulateMedia({ reducedMotion: null });
  }
  console.log(
    "Dialog motion · panel and backdrop fade on entry and Back, with immediate dismissal under reduced motion",
  );
}

async function checkPendingCatalogLink(page, origin) {
  const query = "переплёт книг";
  const url = new URL("/ru/catalog", origin);
  url.searchParams.set("q", query);

  await page.goto(origin + "/ru/catalog");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();

  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  const isFilterRequest = (request) =>
    new URL(request.url()).searchParams.get("q") === query &&
    request.headers().rsc === "1";
  const intercept = async (route) => {
    if (isFilterRequest(route.request())) await held;
    await route.continue();
  };

  await page.route("**/catalog?**", intercept);
  try {
    const request = page.waitForRequest(isFilterRequest);
    await page.getByRole("textbox").fill(query);
    await request;
    const place = page.getByRole("combobox", {
      name: "Место",
      exact: true,
    });
    await place.click();
    await page.getByRole("option", { name: "Дома", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("textbox").inputValue(), "");
    const link = page
      .locator('[data-id="bookbinding"]')
      .getByRole("link", { name: "Переплёт книг", exact: true })
      .last();

    assert.equal(
      await link.evaluate((a) => a.href),
      origin + "/ru/hobbies/bookbinding",
    );
    await link.click();
    release();
    await page.waitForURL(origin + "/ru/hobbies/bookbinding");
    await page.getByRole("dialog").waitFor();
    await page.goBack();
    await page.waitForURL(url.href);
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("textbox").inputValue(), query);
  } finally {
    release();
    await page.unroute("**/catalog?**", intercept);
  }
  console.log(
    "Activity links · a click during a pending filter request keeps the query after Back",
  );
}

async function checkInterruptedSearch(page, origin) {
  const catalog = origin + "/ru/catalog";
  const query = "оригам";
  await page.goto(catalog);
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();

  const search = page.getByRole("textbox");
  const results = page.getByTestId("catalog-results");
  const gate = Promise.withResolvers();
  await page.route(
    (url) =>
      url.pathname === "/ru/catalog" && url.searchParams.get("q") === query,
    async (route) => {
      await gate.promise;
      const location = new URL(route.request().url());
      location.searchParams.delete("q");
      await route.fulfill({
        status: 307,
        headers: { location: location.href },
      });
    },
    { times: 1 },
  );
  try {
    await search.fill(query);
    await results.and(page.locator('[aria-busy="true"]')).waitFor();
    assert.equal(await search.inputValue(), query);
  } finally {
    gate.resolve();
  }
  await results.waitFor({ state: "hidden" });
  assert.equal(page.url(), catalog);
  assert.equal(await search.inputValue(), query);

  await search.pressSequentially("и");
  await page.waitForURL((url) => url.searchParams.get("q") === "оригами");
  await page.locator('article[data-id="origami"]').waitFor();
  assert.equal(await search.inputValue(), "оригами");

  // Give the browser a newer URL while the focused field still owns its text.
  await page.evaluate(() => {
    history.replaceState(null, "", "/ru/catalog");
  });
  assert.equal(await search.inputValue(), "оригами");
  await search.press("Tab");
  await page.waitForFunction(
    () => document.querySelector("main input").value === "",
  );
  assert.notEqual(
    await page.evaluate(() => document.activeElement.tagName),
    "BODY",
  );
  await search.focus();
  assert.equal(await search.inputValue(), "");

  await search.fill("шахматы");
  await search.blur();
  await page.waitForURL((url) => url.searchParams.get("q") === "шахматы");
  assert.equal(await search.inputValue(), "шахматы");
  console.log(
    "Search · focused text survives a rollback and blurring restores the URL value",
  );
}

async function checkNavigation(browser, origin, mobile) {
  const context = await browser.newContext({
    ...(mobile
      ? devices["iPhone 13"]
      : { viewport: { width: 1280, height: 800 } }),
    locale: "ru-RU",
  });
  try {
    const page = await context.newPage();

    await page.goto(origin + "/ru/catalog?place=home");
    await page.getByRole("button", { name: "Показать ещё" }).click();
    await page.locator("article[data-id]").nth(47).waitFor();
    const link = mobile
      ? page.locator('nav a[href="/ru/discover"]')
      : page.locator('footer a[href="/ru/guides"]');

    if (mobile) await page.evaluate(() => window.scrollTo(0, 1300));
    else await link.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => scrollY);

    const url = page.url();

    assert.ok(y > 1000);
    await link.click();
    await page.waitForURL(origin + (mobile ? "/ru/discover" : "/ru/guides"));
    await page.waitForFunction(() => scrollY === 0);
    assert.ok((await page.locator("h1").boundingBox()).y >= 0);
    await page.goBack();
    await page.waitForURL(url);
    await page.locator("article[data-id]").nth(47).waitFor();
    await page.waitForFunction(
      (previous) => Math.abs(scrollY - previous) < 8,
      y,
    );
    console.log(
      "Navigation · " +
        (mobile ? "mobile tab" : "desktop footer") +
        " starts at top, Back restores 48 cards and scroll " +
        y,
    );
  } finally {
    await context.close();
  }
}

async function checkLocalizedSearch(page, origin) {
  await page.goto(origin + "/ru/catalog");
  const search = page.getByRole("textbox");

  await selectLanguage(page, "ja");
  await page.waitForFunction(() => document.documentElement.lang === "ja");
  await search.fill("プラモデル作り".normalize("NFD"));
  await page.locator('[data-id="scale-modelling"]').waitFor();

  await search.fill("ブラモデル作り");
  await page.waitForFunction(
    () =>
      document.querySelector("[data-testid=catalog-results] strong")
        ?.textContent === "0",
  );

  await selectLanguage(page, "es");
  await page.waitForFunction(() => document.documentElement.lang === "es");
  await search.fill("observacion de aves");
  await page.locator('[data-id="birdwatching"]').waitFor();
  console.log(
    "Search · Japanese voicing distinguishes words, Spanish accents are optional",
  );
}

async function checkStoredPreferences(page, origin) {
  const key = "hobby-maxxing.preferences";
  const now = Date.now();
  await page.clock.setFixedTime(now);
  const skip = { id: "linocut" };
  const rating = {
    id: "birdwatching",
    rating: {
      applied: { value: 1, at: 3 },
      before: { value: -1, at: 2 },
    },
  };

  async function loadAndBookmark(raw) {
    await page.evaluate(
      ([key, raw]) => localStorage.setItem(key, raw),
      [key, raw],
    );
    await page.goto(origin + "/ru/discover");
    await page.locator('[data-id="linocut"]').hover();
    await page
      .locator('[data-id="linocut"] [data-testid=bookmark]:enabled')
      .click();
    await page
      .locator(
        '[data-id="linocut"] [data-testid=bookmark][aria-pressed="true"]',
      )
      .waitFor();
    return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  }

  const mixed = await loadAndBookmark(
    JSON.stringify({
      cursor: ["broken"],
      savedAt: { sourdough: 1, birdwatching: "yes", "not an id": 2 },
      ratings: {
        birdwatching: { value: 1, at: 3 },
        watercolor: { value: 0, at: 4 },
        linocut: { value: "1", at: 5 },
        sourdough: { value: 1, at: "6" },
        bookbinding: { value: 2, at: 7 },
        constructor: { value: 1, at: 8 },
      },
      history: [
        { ...skip, id: "watercolor" },
        ...Array(59).fill(skip),
        { ...rating, extra: true },
        { ...rating, rating: { ...rating.rating, before: {} } },
        { ...skip, discoveryAnchor: 1 },
        { ...skip, rating: {} },
        null,
      ],
      extra: true,
    }),
  );
  assert.deepEqual(mixed, {
    cursor: "linocut",
    ratings: {
      birdwatching: { value: 1, at: 3 },
      watercolor: { value: 0, at: 4 },
    },
    savedAt: { sourdough: 1, linocut: now },
    history: [...Array(59).fill(skip), rating],
  });

  for (const raw of [
    "{",
    "null",
    JSON.stringify({ ratings: [], savedAt: "yes", history: {} }),
  ]) {
    assert.deepEqual(await loadAndBookmark(raw), {
      cursor: "linocut",
      ratings: {},
      savedAt: { linocut: now },
      history: [],
    });
  }
  console.log(
    "Storage · malformed JSON recovers defaults, mixed preferences retain valid entries and the latest 60 undo actions",
  );
}

async function checkStorageFallback(browser, origin) {
  const context = await browser.newContext({ locale: "en-US" });

  try {
    const first = await context.newPage();
    const second = await context.newPage();

    await Promise.all([first.goto(origin), second.goto(origin)]);
    await second.mouse.move(0, 0);
    const bookmark = (page) =>
      page.locator('[data-id="linocut"] [data-testid=bookmark]');
    await second
      .locator('[data-id="linocut"] [data-testid=bookmark]:enabled')
      .waitFor();
    const pointerEvents = () =>
      bookmark(second).evaluate((el) => getComputedStyle(el).pointerEvents);
    await second.waitForFunction(() => {
      const el = document.querySelector(
        '[data-id="linocut"] [data-testid=bookmark][aria-pressed="false"]',
      );
      return el && getComputedStyle(el).pointerEvents === "none";
    });
    await first.locator('article[data-id="linocut"]').hover();
    await bookmark(first).click();
    await second
      .locator(
        '[data-id="linocut"] [data-testid=bookmark][aria-pressed="true"]',
      )
      .waitFor();
    assert.equal(await pointerEvents(), "auto");

    const differentCard = second.locator('article[data-id="birdwatching"]');
    await differentCard.hover();
    const storageKey = "hobby-maxxing.preferences";
    await first.evaluate(
      (key) =>
        new Promise((acquired) => {
          void navigator.locks.request(
            key,
            () =>
              new Promise((release) => {
                window.addEventListener("release-test-lock", release, {
                  once: true,
                });
                acquired();
              }),
          );
        }),
      storageKey,
    );
    try {
      await Promise.all([
        bookmark(first).click(),
        differentCard.getByTestId("bookmark").click(),
      ]);
      await first.waitForFunction(async (key) => {
        const { pending } = await navigator.locks.query();
        return pending.filter((lock) => lock.name === key).length === 2;
      }, storageKey);
      assert.deepEqual(
        await first.evaluate(
          (key) => Object.keys(JSON.parse(localStorage.getItem(key)).savedAt),
          storageKey,
        ),
        ["linocut"],
      );
    } finally {
      await first.evaluate(() =>
        window.dispatchEvent(new Event("release-test-lock")),
      );
    }
    await first.waitForFunction(() => {
      const { savedAt } = JSON.parse(
        localStorage.getItem("hobby-maxxing.preferences"),
      );
      return (
        Object.hasOwn(savedAt, "birdwatching") &&
        !Object.hasOwn(savedAt, "linocut")
      );
    });

    await second.evaluate(() => localStorage.clear());
    await first
      .locator(
        '[data-id="linocut"] [data-testid=bookmark][aria-pressed="false"]',
      )
      .waitFor();
    await bookmark(first).click();

    await bookmark(first)
      .and(first.getByRole("button", { pressed: true }))
      .waitFor();
    await first.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      };
      window.addEventListener(
        "storage",
        () => (document.body.dataset.storageEvent = "received"),
        { once: true },
      );
    });

    await bookmark(first).click();
    await first.locator('[data-testid=app-notice][role="status"]').waitFor();
    const otherCard = second
      .locator('article[data-id]:not([data-id="linocut"])')
      .first();
    await otherCard.hover();
    await otherCard.getByTestId("bookmark").click();
    await first.waitForFunction(
      () => document.body.dataset.storageEvent === "received",
    );
    assert.equal(await bookmark(first).getAttribute("aria-pressed"), "false");
    await bookmark(first).click();
    assert.equal(await bookmark(first).getAttribute("aria-pressed"), "true");
    await first.locator('nav a[href="/me"]').click();
    await first
      .getByRole("tabpanel")
      .locator(
        '[data-id="linocut"] [data-testid=bookmark][aria-pressed="true"]',
      )
      .waitFor();
    console.log(
      "Storage · tabs sync until a failed write, then the affected tab keeps its local edits",
    );
  } finally {
    await context.close();
  }
}

async function checkProfile(page, origin) {
  await page.goto(origin + "/ru/catalog");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  await page.locator('[data-id="linocut"] a:not([aria-label])').click();
  const dialog = page.getByRole("dialog");

  await dialog
    .getByRole("button", { name: "Пока не знаю", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Сохранить идею" }).click();
  await dialog
    .getByRole("button", { name: "Убрать из сохранённых", pressed: true })
    .waitFor();
  const stored = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("hobby-maxxing.preferences")),
    );
  const { savedAt, ratings } = await stored();
  assert.ok(Number.isSafeInteger(savedAt.linocut));
  assert.ok(Number.isSafeInteger(ratings.linocut.at));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.locator('nav a[href="/ru/me"]').click();
  const saved = page.getByRole("tabpanel", { name: /Сохранённые идеи/ });
  const card = saved.locator('article[data-id="linocut"]');
  await card.getByTestId("bookmark").waitFor();
  const interests = page.getByRole("region", { name: "Похоже, тебе нравится" });
  await interests.getByRole("link", { name: "Печать оттисков" }).waitFor();
  assert.equal(
    await page.getByRole("region", { name: "Скорее не твоё" }).count(),
    0,
  );
  assert.equal(await card.getByTestId("rating-tag").count(), 0);
  const recommendations = page.getByTestId("recommendations");
  await recommendations.locator("article[data-id]").nth(3).waitFor();
  assert.equal(await recommendations.locator("article[data-id]").count(), 4);
  assert.match(
    await recommendations
      .getByTestId("recommendation-reason")
      .first()
      .innerText(),
    /Общее с занятием «Линогравюра»/,
  );
  await card.locator("a:not([aria-label])").click();
  await dialog
    .getByRole("button", { name: "Убрать из сохранённых", pressed: true })
    .click();
  await dialog
    .getByRole("button", { name: "Сохранить идею", pressed: false })
    .waitFor();
  assert.equal((await stored()).savedAt.linocut, undefined);
  assert.deepEqual((await stored()).ratings.linocut, ratings.linocut);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await interests.waitFor({ state: "hidden" });
  assert.equal(
    await page
      .locator("[data-testid=profile-tabs] [role=tab]:focus")
      .getAttribute("aria-selected"),
    "true",
  );
  await page.keyboard.press("ArrowRight");
  const liked = page.getByRole("tab", {
    name: /Понравившиеся идеи/,
    selected: true,
  });
  await liked.waitFor();
  assert.equal(
    await liked.evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(
    await page
      .getByRole("tabpanel", { name: /Понравившиеся идеи/ })
      .isVisible(),
    true,
  );
  console.log(
    "Focus · removing the opener returns keyboard focus to the selected profile tab",
  );
}

async function checkLibraryOrder(browser, origin) {
  const page = await browser.newPage({ locale: "ru-RU" });

  try {
    await page.addInitScript(() => {
      localStorage.setItem(
        "hobby-maxxing.preferences",
        JSON.stringify({
          savedAt: { sourdough: 500, birdwatching: 1000, ukulele: 2000 },
          ratings: {
            linocut: { value: 1, at: 1500 },
            origami: { value: 1, at: 1000 },
            sourdough: { value: 0, at: 2000 },
            watercolor: { value: 1, at: 3000 },
            chess: { value: -1, at: 2500 },
          },
        }),
      );
    });
    await page.goto(origin + "/ru/me");

    const saved = page.getByRole("tabpanel", { name: /Сохранённые идеи/ });
    await saved.locator('[data-id="sourdough"]').waitFor();
    const ids = (panel) =>
      panel
        .getByTestId("library-ideas")
        .locator("article")
        .evaluateAll((cards) => cards.map((card) => card.dataset.id));
    assert.deepEqual(await ids(saved), [
      "ukulele",
      "birdwatching",
      "sourdough",
    ]);
    await page.getByRole("tab", { name: /Понравившиеся идеи/ }).click();
    const liked = page.getByRole("tabpanel", { name: /Понравившиеся идеи/ });
    await liked.locator('[data-id="linocut"]').waitFor();
    assert.deepEqual(await ids(liked), ["watercolor", "linocut", "origami"]);
    assert.equal(await liked.getByTestId("rating-tag").count(), 0);
    const interests = page.getByRole("region", {
      name: "Похоже, тебе нравится",
    });
    await interests.getByRole("link", { name: "Печать оттисков" }).waitFor();
    assert.equal(await interests.getByRole("link").count(), 4);
    await interests
      .getByRole("button", { name: "Ещё 16", expanded: false })
      .press("Enter");
    const collapse = interests.getByRole("button", {
      name: "Свернуть",
      expanded: true,
    });
    await collapse.and(page.locator(":focus")).waitFor();
    assert.equal(await interests.getByRole("link").count(), 20);
    assert.equal(
      await interests.getByRole("listitem").last().innerText(),
      "Свернуть",
    );
    await collapse.press("Enter");
    assert.equal(await interests.getByRole("link").count(), 4);
    await page
      .getByRole("region", { name: "Скорее не твоё" })
      .getByRole("link", { name: "Планирование ходов" })
      .click();
    await page.waitForURL(origin + "/ru/catalog?tag=strategy");
    console.log("Profile · bookmark and rating timestamps sort independently");
  } finally {
    await page.close();
  }
}

async function checkProfileScroll(browser, origin, records) {
  const page = await browser.newPage({
    locale: "ru-RU",
    viewport: { width: 1280, height: 800 },
  });
  const ids = records.slice(0, 40).map(({ id }) => id);
  try {
    await page.addInitScript((ids) => {
      localStorage.setItem(
        "hobby-maxxing.preferences",
        JSON.stringify({
          ratings: Object.fromEntries(
            ids.map((id) => [id, { value: 1, at: 1000 }]),
          ),
        }),
      );
    }, ids);
    await page.goto(origin + "/ru/me");
    const likedTab = page.getByRole("tab", {
      name: /Понравившиеся идеи/,
      selected: true,
    });
    await likedTab.waitFor();
    const grid = page.getByTestId("library-ideas");
    const card = grid.locator(`[data-id="${ids[16]}"]`);
    const heart = card.getByRole("button", {
      name: "Понравилось",
      pressed: true,
    });
    await heart.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    assert.ok(before > 800);

    await heart.click();
    await card.waitFor({ state: "hidden" });
    assert.equal(await grid.locator("article").count(), ids.length - 1);
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - before) < 8);

    await likedTab.getByText(String(ids.length - 1), { exact: true }).waitFor();
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - before) < 8);
    console.log(
      "Profile · removing a like keeps the remaining cards and scroll position",
    );
  } finally {
    await page.close();
  }
}

async function checkSharedInterests(browser, origin, records) {
  const page = await browser.newPage({ locale: "ru-RU" });
  const dictionary = JSON.parse(
    readFileSync(
      new URL("../generated/hobbies/locales/ru.json", import.meta.url),
    ),
  );
  const { ru: labels } = JSON.parse(
    readFileSync(new URL("../content/tags.json", import.meta.url)),
  );
  const tags = new Map(records.map(({ id, tags }) => [id, tags]));
  const section = page.getByTestId("recommendations");

  async function loadProfile(savedIds, ratings = {}) {
    await page.evaluate(
      (preferences) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify(preferences),
        ),
      {
        savedAt: Object.fromEntries(savedIds.map((id) => [id, 1000])),
        ratings: Object.fromEntries(
          Object.entries(ratings).map(([id, value]) => [
            id,
            { value, at: 1000 },
          ]),
        ),
      },
    );
    await page.reload();
  }

  try {
    await page.goto(origin + "/ru/me");
    for (const [seed, closest, unrelated] of [
      ["birdwatching", "butterfly-watching", "ukulele"],
      ["ukulele", "acoustic-guitar", "birdwatching"],
    ]) {
      await loadProfile([seed]);
      await section.locator("article").first().waitFor();
      const cards = section.locator("article");
      const ids = await cards.evaluateAll((items) =>
        items.map((item) => item.dataset.id),
      );
      assert.equal(ids[0], closest);
      assert.ok(!ids.includes(unrelated) && !ids.includes(seed));
      for (const id of ids) {
        const card = section.locator(`[data-id="${id}"]`);
        assert.ok(
          (await card.innerText()).includes(dictionary[id].description),
        );
        const [source, ...reasons] = (
          await card.getByTestId("recommendation-reason").innerText()
        ).split(" · ");
        assert.ok(source.includes(dictionary[seed].name));
        const shared = tags
          .get(seed)
          .filter((tag) => tags.get(id).includes(tag))
          .map((tag) => labels[tag]);
        assert.ok(
          reasons.length > 0 &&
            reasons.every((reason) => shared.includes(reason)),
        );
      }
    }

    await loadProfile(["birdwatching", "linocut"]);
    await section.locator("article").nth(3).waitFor();
    const reasons = await section
      .getByTestId("recommendation-reason")
      .allInnerTexts();
    for (const seed of ["birdwatching", "linocut"]) {
      assert.ok(
        reasons.filter((reason) => reason.includes(dictionary[seed].name))
          .length >= 2,
      );
    }

    await loadProfile(["salsa-dancing"]);
    await section.locator('[data-id="swing-dancing"]').waitFor();
    await loadProfile(["linocut", "salsa-dancing"], { "tap-dancing": -1 });
    await section.locator("article").first().waitFor();
    const recommended = await section
      .locator("article")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
    assert.ok(
      records
        .filter((a) => a.family === "dance")
        .every((a) => !recommended.includes(a.id)),
    );

    await loadProfile(["juggling"]);
    await section.locator('[data-id="ultimate-frisbee"]').waitFor();
    assert.ok((await section.locator("article").count()) < 4);

    await loadProfile(["birdwatching"], { ukulele: 1 });
    const reasonsForTab = section.getByTestId("recommendation-reason");
    const assertSource = async (cardId, sourceId) => {
      await section.locator(`[data-id="${cardId}"]`).waitFor();
      const notes = await reasonsForTab.allInnerTexts();
      assert.ok(notes.length > 0);
      assert.ok(
        notes.every((reason) => reason.includes(dictionary[sourceId].name)),
      );
    };
    await assertSource("butterfly-watching", "birdwatching");
    await page.getByRole("tab", { name: /Понравившиеся идеи/ }).click();
    await assertSource("acoustic-guitar", "ukulele");
    assert.equal(await section.locator("article").count(), 4);
    const recommendation = section.locator('[data-id="acoustic-guitar"]');
    const heart = recommendation.getByRole("button", {
      name: "Понравилось",
      pressed: false,
    });
    const pointerEvents = () =>
      heart.evaluate((button) => getComputedStyle(button).pointerEvents);
    assert.equal(await recommendation.getByTestId("bookmark").count(), 0);
    if (
      await page.evaluate(
        () => matchMedia("(hover: hover) and (pointer: fine)").matches,
      )
    ) {
      assert.equal(await pointerEvents(), "none");
      await recommendation.hover();
    }
    assert.equal(await pointerEvents(), "auto");
    await heart.click();

    const likedCard = page
      .getByTestId("library-ideas")
      .locator('[data-id="acoustic-guitar"]');
    const filledHeart = likedCard.getByRole("button", {
      name: "Понравилось",
      pressed: true,
    });
    await filledHeart.waitFor();
    assert.equal(await likedCard.getByTestId("bookmark").count(), 0);
    assert.deepEqual(
      await page.evaluate(() => {
        const { ratings, savedAt } = JSON.parse(
          localStorage.getItem("hobby-maxxing.preferences"),
        );
        return [ratings["acoustic-guitar"]?.value, savedAt["acoustic-guitar"]];
      }),
      [1, undefined],
    );
    await filledHeart.press("Enter");
    await likedCard.waitFor({ state: "hidden" });
    await assertSource("acoustic-guitar", "ukulele");

    await page.getByRole("tab", { name: /Сохранённые идеи/ }).click();
    await assertSource("butterfly-watching", "birdwatching");

    await loadProfile([], { birdwatching: -1 });
    await page.getByRole("tab", { name: /Понравившиеся идеи/ }).click();
    await page
      .getByRole("tabpanel")
      .getByRole("heading", { name: "Пока нет понравившихся идей" })
      .waitFor();
    assert.equal(await section.count(), 0);
    console.log(
      "Shared interests · each tab uses its own source ideas and filters rejected matches",
    );
  } finally {
    await page.close();
  }
}

async function checkHome(page, origin) {
  const sample = JSON.parse(
    readFileSync(
      new URL("../generated/hobbies/locales/ru.json", import.meta.url),
    ),
  ).bookbinding;

  const response = await page.goto(origin + "/ru");

  const html = await response.text();

  assert.ok(!html.includes(sample.step));
  assert.ok(!html.includes(sample.kit));
  const responseDetails = await page.goto(origin + "/ru/hobbies/bookbinding");
  assert.equal(responseDetails.status(), 200);
  const main = page.getByRole("main");
  await main
    .getByRole("heading", { level: 1, name: sample.name, exact: true })
    .waitFor();
  assert.equal(
    await main.locator("[data-testid=first-step] p").first().innerText(),
    sample.step,
  );
  assert.equal(await page.getByRole("dialog").count(), 0);
  const unknown = await page.request.get(origin + "/ru/hobbies/does-not-exist");
  assert.equal(unknown.status(), 404);
  console.log(
    "Home payload · " +
      Buffer.byteLength(html) +
      " bytes of Russian HTML, direct hobby pages render localized instructions and unknown hobbies return 404",
  );
}

async function checkFonts(page, origin) {
  const loadedFamilies = () =>
    page.evaluate(() =>
      [
        ...new Set(
          [...document.fonts]
            .map((face) => face.family.replace(/["']/g, ""))
            .filter((family) => family.includes("Noto")),
        ),
      ].sort(),
    );

  await page.goto(origin + "/ru");
  await page.locator("[data-testid=bookmark]:enabled").first().waitFor();
  assert.deepEqual(await loadedFamilies(), []);
  for (const [locale, family] of [
    ["ja", "Noto Sans JP Variable"],
    ["zh", "Noto Sans SC Variable"],
  ]) {
    await selectLanguage(page, locale);
    await page.waitForFunction(
      (name) =>
        [...document.fonts].some(
          (face) => face.family.includes(name) && face.status === "loaded",
        ),
      family,
    );
    await page.reload();
    await page.waitForFunction(
      (name) =>
        [...document.fonts].some(
          (face) => face.family.includes(name) && face.status === "loaded",
        ),
      family,
    );
    assert.deepEqual(await loadedFamilies(), [family]);
    assert.equal(
      await page.locator("html").getAttribute("lang"),
      locale === "zh" ? "zh-Hans" : locale,
    );
  }
  console.log(
    "Fonts · Russian loads no CJK faces, Japanese and Chinese load their own family on selection and direct entry",
  );
}

async function checkLanguages(request, origin) {
  for (const [accept, cookie] of [
    ["de;q=0.1,en;q=1", ""],
    ["it-IT", "hm-language=unknown"],
  ]) {
    const response = await request.get(origin, {
      headers: { "accept-language": accept, cookie },
      maxRedirects: 0,
    });

    assert.equal(response.status(), 200);
    assert.equal(
      (await response.text()).match(/<html[^>]+lang="([^"]+)/)?.[1],
      "en",
    );
  }
  for (const [accept, cookie, locale] of [
    ["de;q=0,fr-CA;q=0.5", "", "fr"],
    ["es,de;q=0.9", "hm-language=ja", "ja"],
  ]) {
    const response = await request.get(origin + "/catalog?q=chess", {
      headers: { "accept-language": accept, cookie },
      maxRedirects: 0,
    });
    assert.equal(response.status(), 307);
    assert.equal(
      new URL(response.headers().location, origin).href,
      `${origin}/${locale}/catalog?q=chess`,
    );
  }
  for (const [url, path] of [
    ["/en", "/"],
    ["/en/catalog?q=chess", "/catalog?q=chess"],
  ]) {
    const response = await request.get(origin + url, {
      headers: { "accept-language": "ru", cookie: "hm-language=ja" },
      maxRedirects: 0,
    });
    assert.equal(response.status(), 307);
    assert.equal(
      new URL(response.headers().location, origin).href,
      origin + path,
    );
    assert.match(response.headers()["set-cookie"], /hm-language=en/);
  }

  for (const [prefix, lang] of [
    ["", "en"],
    ["/ru", "ru"],
  ]) {
    const path = `${prefix}/hobbies/linocut`;
    const response = await request.get(origin + path, {
      headers: { "accept-language": "de", cookie: "hm-language=en" },
      maxRedirects: 0,
    });
    assert.equal(response.status(), 200);
    const html = await response.text();
    assert.match(html, new RegExp(`<html[^>]+lang="${lang}"`));
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).pathname, path);
    const crumbs = [
      ...html.matchAll(
        /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
      ),
    ]
      .map(([, contents]) => JSON.parse(contents))
      .find((entry) => entry["@type"] === "BreadcrumbList");
    assert.deepEqual(
      crumbs.itemListElement.map(({ item }) => new URL(item).pathname),
      [prefix || "/", prefix + "/catalog", path],
    );
    assert.match(html, /hreflang="ja" href="[^"]+\/ja\/hobbies\/linocut"/i);
  }
  const sitemap = await request.get(origin + "/sitemap.xml");
  const xml = await sitemap.text();
  assert.match(xml, /<loc>[^<]+\/ja\/hobbies\/linocut<\/loc>/);
  assert.doesNotMatch(xml, /\/en\/hobbies\/linocut/);
  const removedPreview = await request.get(origin + "/ru/error");
  assert.equal(removedPreview.status(), 404);
  assert.match(await removedPreview.text(), /Страница не найдена/);
  console.log(
    "Language routing · negotiation, shareable URLs, canonical language alternates and sitemap",
  );
}

async function checkLanguageSwitch(page, origin) {
  const path = "/catalog?category=craft&category=art#catalog";
  await page.goto(`${origin}/ru${path}`);
  for (const [locale, prefix] of [
    ["de", "/de"],
    ["en", ""],
  ]) {
    await selectLanguage(page, locale);
    await page.waitForURL(`${origin}${prefix}${path}`);
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang,
      locale,
    );
  }
  console.log(
    "Language switching · localized URLs preserve repeated filters and the fragment",
  );
}

async function checkSwipePreview(browser, origin) {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    locale: "ru-RU",
    reducedMotion: "no-preference",
  });
  try {
    await page.goto(origin + "/ru/discover");
    const card = page.locator('[data-id="linocut"][data-leaving]');
    const hand = card.getByTestId("swipe-preview");
    await hand.waitFor();
    const positions = await card.evaluate((element) => {
      const animation = element
        .getAnimations()
        .find((item) =>
          item.effect.getKeyframes().some((key) => key.translate),
        );
      const { delay, duration, iterations } = animation.effect.getTiming();
      animation.pause();
      const left = [0, 0.24, 0.52].map((progress) => {
        animation.currentTime = delay + duration * progress;
        return element.getBoundingClientRect().left;
      });
      return { iterations, left };
    });
    assert.equal(positions.iterations, Infinity);
    assert.ok(positions.left[1] < positions.left[0]);
    assert.ok(positions.left[2] > positions.left[0]);
    assert.equal(
      await card.getByRole("button", { name: /^(Назад|Пропустить)$/ }).count(),
      1,
    );
    assert.doesNotMatch(await card.innerText(), /свайп влево/i);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await hand.waitFor({ state: "hidden" });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await hand.waitFor();

    const box = await card.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.4);
    await hand.waitFor({ state: "detached" });
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    await page.goBack();
    await dialog.waitFor({ state: "hidden" });
    await page.reload();
    await card.locator("[data-testid=bookmark]:enabled").waitFor();
    assert.equal(await hand.count(), 0);

    const skip = page.getByRole("button", { name: "Пропустить", exact: true });
    const button = await skip.boundingBox();
    const image = await card.getByTestId("swipe-image").boundingBox();
    const x = image.x + image.width / 2;
    const y = image.y + image.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + 70, y }],
    });
    await page.waitForFunction(
      (left) =>
        document
          .querySelector('[data-dragging="right"] [data-feed-action="skip"]')
          ?.getBoundingClientRect().left > left,
      button.x,
    );
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    console.log(
      "Discovery · swipe preview stops after the first touch and overlay controls move with the card",
    );
  } finally {
    await page.close();
  }
}

async function getDiscoveryDeck(request, origin) {
  const url = origin + "/api/hobbies?order=discovery&pageSize=100";
  const first = await (await request.get(url)).json();
  const deck = [...first.items];
  for (let i = 2; i <= first.totalPages; i++)
    deck.push(...(await (await request.get(url + "&page=" + i)).json()).items);
  return deck;
}

async function checkDiscoveryPersonalization(browser, origin) {
  const page = await browser.newPage({
    locale: "ru-RU",
    reducedMotion: "reduce",
  });
  const card = (id) =>
    page.locator(`[data-leaving="false"][data-id="${id}"]:not([inert])`);
  const skip = page.getByRole("button", { name: "Пропустить", exact: true });

  async function load(cursor, ratings = {}, saved = {}) {
    await page.evaluate(
      (preferences) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify(preferences),
        ),
      {
        cursor,
        ratings: Object.fromEntries(
          Object.entries(ratings).map(([id, value]) => [
            id,
            { value, at: 1000 },
          ]),
        ),
        savedAt: saved,
      },
    );
    await page.reload();
    await card(cursor).waitFor();
  }

  try {
    await page.goto(origin + "/ru/discover");
    await load("creative-coding", { "wheel-pottery": 0 });
    await skip.click();
    await card("rock-collecting").waitFor();

    await load("creative-coding", {}, { "wheel-pottery": 1000 });
    await skip.click();
    await card("clay-modelling").waitFor();
    await page.reload();
    await card("clay-modelling").waitFor();
    await skip.click();
    await card("rock-collecting").waitFor();
    await page.getByRole("button", { name: "Назад", exact: true }).click();
    await card("clay-modelling").waitFor();
    await skip.click();
    await card("rock-collecting").waitFor();

    const deck = await getDiscoveryDeck(page.request, origin);
    const clayIndex = deck.findIndex(({ id }) => id === "clay-modelling");
    assert.ok(clayIndex > 0);
    const predecessor = deck[clayIndex - 1].id;
    await load(predecessor, { "wheel-pottery": -1 });
    async function cardsUntilClay(start, firstAction, limit) {
      const activeCard = page.locator(
        '[data-leaving="false"][data-id]:not([inert])',
      );
      const viewed = [start];
      while (viewed.at(-1) !== "clay-modelling" && viewed.length <= limit) {
        await (viewed.length === 1 ? firstAction : skip).click();
        await page.waitForFunction((ids) => {
          const active = document.querySelector(
            '[data-leaving="false"][data-id]:not([inert])',
          );
          return active && !ids.includes(active.getAttribute("data-id"));
        }, viewed);
        viewed.push(await activeCard.getAttribute("data-id"));
      }
      assert.equal(
        viewed.at(-1),
        "clay-modelling",
        "The related card appears within the rotation",
      );
      return viewed.slice(1);
    }
    const afterDislike = await cardsUntilClay(predecessor, skip, 16);
    assert.notEqual(
      afterDislike[0],
      "clay-modelling",
      "Negative feedback defers the closely related card",
    );

    await load("wheel-pottery");
    const interest = page.getByRole("button", {
      name: "Интересно",
      exact: true,
    });
    const potteryIndex = deck.findIndex(({ id }) => id === "wheel-pottery");
    const unrankedDistance =
      (clayIndex - potteryIndex + deck.length) % deck.length;
    const afterLike = await cardsUntilClay(
      "wheel-pottery",
      interest,
      unrankedDistance,
    );
    assert.ok(
      afterLike.length < unrankedDistance,
      "Liking pottery moves clay modelling ahead of its public deck position",
    );

    console.log(
      "Discovery · ratings and bookmarks steer the feed, with neutral feedback, reload and undo covered",
    );
  } finally {
    await page.close();
  }
}

async function checkDiscoveryFamilies(browser, origin) {
  const page = await browser.newPage({
    locale: "ru-RU",
    reducedMotion: "reduce",
  });
  try {
    const deck = await getDiscoveryDeck(page.request, origin);
    const dances = deck.filter((a) => a.family === "dance");
    assert.ok(dances.length > 1);
    const seed = dances[0].id;
    const second = deck.findIndex((a) => a.id === dances[1].id);
    const predecessor = deck[second - 1].id;
    const eligible = deck.filter((a) => a.family !== "dance" || a.id === seed);
    const after =
      eligible[eligible.findIndex((a) => a.id === predecessor) + 1].id;
    const card = (id) =>
      page.locator(`[data-leaving="false"][data-id="${id}"]:not([inert])`);
    await page.goto(origin + "/ru/discover");
    await page.evaluate(
      (cursor) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify({ cursor }),
        ),
      seed,
    );
    await page.reload();
    await card(seed).waitFor();
    await page
      .getByRole("button", { name: "Неинтересно", exact: true })
      .click();
    await card(deck[deck.findIndex((a) => a.id === seed) + 1].id).waitFor();
    assert.equal(
      await page.evaluate(
        (id) =>
          JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings[
            id
          ]?.value,
        seed,
      ),
      -1,
    );
    await page.getByRole("button", { name: "Назад", exact: true }).click();
    await card(seed).waitFor();
    assert.equal(
      await page.evaluate((id) => {
        const { ratings } = JSON.parse(
          localStorage.getItem("hobby-maxxing.preferences"),
        );
        return ratings[id];
      }, seed),
      undefined,
    );
    for (const [rating, expected] of [
      [-1, after],
      [0, dances[1].id],
    ]) {
      await page.evaluate(
        ({ cursor, seed, rating }) =>
          localStorage.setItem(
            "hobby-maxxing.preferences",
            JSON.stringify({
              cursor,
              ratings: { [seed]: { value: rating, at: 1000 } },
            }),
          ),
        { cursor: predecessor, seed, rating },
      );
      await page.reload();
      await card(predecessor).waitFor();
      await page.keyboard.press("ArrowDown");
      await card(expected).waitFor();
      await page.reload();
      await card(expected).waitFor();
    }
    console.log(
      "Discovery · related styles, negative and neutral feedback, skip and reload",
    );

    const [rated, other, last] = deck;
    const completed = page.getByRole("heading", {
      name: "Пока больше нечего оценивать",
    });
    await page.evaluate(
      ({ cursor, ratings }) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify({ cursor, ratings }),
        ),
      {
        cursor: rated.id,
        ratings: Object.fromEntries(
          deck
            .filter(({ id }) => id !== last.id)
            .map(({ id }) => [
              id,
              {
                value: id === rated.id ? 1 : id === other.id ? -1 : 0,
                at: 1000,
              },
            ]),
        ),
      },
    );
    await page.reload();
    await card(last.id).waitFor();
    await page
      .getByRole("button", { name: "Пропустить", exact: true })
      .press("Enter");
    await page.waitForFunction(() =>
      document.activeElement?.matches(
        '[data-leaving="false"] [data-feed-action="skip"]',
      ),
    );
    await page
      .getByRole("button", { name: "Пока не знаю", exact: true })
      .click();
    await completed.waitFor();
    await page.reload();
    await completed.waitFor();
    await page.getByRole("button", { name: "Назад", exact: true }).click();
    await card(last.id).waitFor();
    await card(last.id).getByRole("link").click();
    const details = page.getByRole("dialog");
    await details
      .getByRole("button", { name: "Пока не знаю", exact: true })
      .click();
    await page.keyboard.press("Escape");
    await details.waitFor({ state: "hidden" });
    await completed.waitFor();
    await page.waitForFunction(
      () => !!document.activeElement?.closest("main[data-dialog-return]"),
    );
    console.log(
      "Discovery · saved ratings stay out of the rotation across reloads, with undo after the last rating and ratings from details",
    );
  } finally {
    await page.close();
  }
}

async function checkTagLinks(page, origin, records) {
  const detail = origin + "/ru/hobbies/linocut";
  const catalog = origin + "/ru/catalog";
  const tagged = catalog + "?tag=carving";
  const carvingLink = page.getByRole("link", { name: "Резьба", exact: true });
  const clearTag = page.getByRole("button", {
    name: "Сбросить фильтр «Резьба»",
  });
  const cards = page.locator("article[data-id]:visible");
  async function checkResults(params) {
    const response = await page.request.get(origin + "/api/hobbies", {
      params,
    });
    const { total, items } = await response.json();
    const resultLine = page.getByTestId("catalog-results");
    if (Object.keys(params).length) {
      await resultLine.getByText(String(total), { exact: true }).waitFor();
    } else {
      await resultLine.waitFor({ state: "hidden" });
    }
    assert.deepEqual(
      await cards.evaluateAll((elements) =>
        elements.map((card) => card.dataset.id),
      ),
      items.map((item) => item.id),
    );
  }
  const expected = records
    .filter((a) => a.tags.includes("carving"))
    .map((a) => a.id)
    .sort();

  await page.goto(catalog + "?category=craft");
  await page.locator('article[data-id="linocut"] a').first().click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Резьба", exact: true })
    .click();
  await page.waitForURL(tagged);
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await clearTag.waitFor();
  await page.locator("article[data-id]").first().waitFor();
  assert.deepEqual(
    await page
      .locator("article[data-id]")
      .evaluateAll((cards) => cards.map((card) => card.dataset.id).sort()),
    expected,
  );
  await clearTag.click();
  await page.waitForURL(catalog);
  await checkResults({});

  await page.goto(detail);
  await carvingLink.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(tagged);
  await clearTag.waitFor();
  await page.goBack();
  await page.waitForURL(detail);
  await carvingLink.waitFor();

  await page.goto(tagged + "&place=home");
  await page.reload();
  const gate = Promise.withResolvers();
  const pending = [];
  const intercept = (route) => {
    const response = gate.promise.then(() => route.continue());
    pending.push(response);
    return response;
  };
  await page.route("**/catalog?**", intercept);
  try {
    await clearTag.click();
    await page.locator("main [data-skeleton]:visible").waitFor();
    assert.equal(await cards.count(), 0);
    assert.equal(await page.getByTestId("catalog-results").count(), 0);
  } finally {
    gate.resolve();
    await Promise.all(pending);
    await page.unroute("**/catalog?**", intercept);
  }
  await page.waitForURL(catalog + "?place=home");
  await clearTag.waitFor({ state: "hidden" });
  await checkResults({ place: "home" });
  console.log(
    "Tags · modal, standalone page, exact matches and independent filter reset",
  );
}

export async function verifyRegressions(browser, origin, records) {
  const context = await browser.newContext({
    locale: "ru-RU",
    viewport: { width: 1280, height: 800 },
  });
  try {
    const page = await context.newPage();

    await checkLanguages(context.request, origin);
    await checkLanguageSwitch(page, origin);
    await checkCategorySelection(page, origin, records);
    await checkTouchCategories(browser, origin);
    await checkCatalog(page, context, origin, records);
    await checkInterruptedSearch(page, origin);
    await checkTagLinks(page, origin, records);
    await checkKeyboardControls(page, origin);
    await checkActivityLinks(page, origin);
    await checkDialogMotion(page, origin);
    await checkPendingCatalogLink(page, origin);
    await checkProfile(page, origin);
    await checkLibraryOrder(browser, origin);
    await checkProfileScroll(browser, origin, records);
    await checkSharedInterests(browser, origin, records);
    await checkSwipePreview(browser, origin);
    await checkDiscoveryPersonalization(browser, origin);
    await checkDiscoveryFamilies(browser, origin);
    await checkHome(page, origin);
    await checkFonts(page, origin);
    await checkLocalizedSearch(page, origin);
    await checkStoredPreferences(page, origin);
    await checkStorageFallback(browser, origin);
    await checkNavigation(browser, origin, false);
    await checkNavigation(browser, origin, true);
  } finally {
    await context.close();
  }
}
