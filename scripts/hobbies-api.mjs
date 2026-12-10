import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ids = (items) => items.map(({ id }) => id);
const dictionary = (lang) =>
  JSON.parse(
    readFileSync(
      new URL(`../generated/hobbies/locales/${lang}.json`, import.meta.url),
      "utf8",
    ),
  );

async function checkPublicApi(request, origin, records) {
  async function get(params = {}) {
    const response = await request.get(origin + "/api/hobbies", { params });
    assert.equal(response.status(), 200);
    assert.equal(response.headers()["access-control-allow-origin"], "*");
    assert.equal(response.headers()["content-language"], params.lang ?? "en");
    return response.json();
  }

  const first = await get();
  const carved = records.filter((a) => a.tags.includes("carving"));
  for (const lang of ["en", "ru"]) {
    const result = await get({ tag: "carving", lang, pageSize: 100 });
    assert.deepEqual(ids(result.items).sort(), ids(carved).sort());
  }
  const craft = await get({ tag: "carving", category: "craft", pageSize: 1 });
  assert.equal(
    craft.total,
    carved.filter((a) => a.categories.includes("craft")).length,
  );
  assert.equal(craft.items.length, 1);
  for (const category of ["collect", "nature"]) {
    const stones = await get({ ids: "rock-collecting", category, lang: "ru" });
    assert.deepEqual(ids(stones.items), ["rock-collecting"]);
    assert.deepEqual(stones.items[0].categories, ["collect", "nature"]);
  }
  assert.deepEqual(
    ids(
      (await get({ ids: "rock-collecting", q: "природа", lang: "ru" })).items,
    ),
    ["rock-collecting"],
  );
  const linocut = first.items.find((item) => item.id === "linocut");
  assert.equal(
    linocut.cover,
    records.find((item) => item.id === "linocut").cover,
  );
  assert.equal(Object.hasOwn(linocut, "media"), false);
  assert.equal(Object.hasOwn(linocut, "minutes"), false);
  assert.equal(first.pageSize, 24);
  assert.equal(first.page, 1);
  assert.equal(first.total, records.length);
  assert.equal(first.totalPages, Math.ceil(records.length / 24));

  const allIds = [...ids(first.items)];
  for (let page = 2; page <= first.totalPages; page++) {
    allIds.push(...ids((await get({ page })).items));
  }
  assert.deepEqual(allIds.toSorted(), ids(records).toSorted());
  assert.deepEqual((await get({ page: first.totalPages + 1 })).items, []);

  const danceResults = ids((await get({ lang: "ru", q: "танцы" })).items);
  assert.ok(
    records
      .filter((a) => a.family === "dance")
      .every((a) => danceResults.includes(a.id)),
  );
  const free = await get({ budget: 0, pageSize: 1 });
  assert.equal(free.total, records.filter((a) => a.budget === 0).length);
  assert.equal(free.items[0].budget, 0);

  for (const format of ["solo", "group"])
    assert.deepEqual(
      ids((await get({ ids: "chess", format, place: "home" })).items),
      ["chess"],
    );
  assert.deepEqual(
    (await get({ ids: "birdwatching", place: "home" })).items,
    [],
  );
  assert.deepEqual(
    ids((await get({ ids: "birdwatching", place: "outdoors" })).items),
    ["birdwatching"],
  );
  assert.deepEqual(
    ids(
      (await get({ ids: "life-drawing", format: "solo", place: "home" })).items,
    ),
    ["life-drawing"],
  );
  const pottery = { ids: "wheel-pottery", format: "guided" };
  assert.deepEqual((await get({ ...pottery, duration: 90 })).items, []);
  assert.deepEqual(ids((await get({ ...pottery, duration: 120 })).items), [
    "wheel-pottery",
  ]);
  assert.deepEqual(
    ids(
      (
        await get({
          ids: "chess,table-football,litter-picking",
          kind: "oneOff",
        })
      ).items,
    ).sort(),
    ["litter-picking", "table-football"],
  );

  const filters = {
    category: "craft",
    place: "home",
    format: "solo",
    budget: 25,
    duration: 60,
  };
  const expected = records.filter(
    (a) =>
      a.categories.includes("craft") &&
      a.places.includes("home") &&
      a.formats.includes("solo") &&
      a.budget <= 25 &&
      a.usual <= 60,
  );
  assert.deepEqual(
    ids((await get({ ...filters, pageSize: 100 })).items).sort(),
    ids(expected).sort(),
  );
  assert.deepEqual((await get({ q: "no-such-hobby-8584" })).items, []);
  const fieldNotes = await get({ lang: "ru", q: "полевые заметки" });
  assert.ok(
    fieldNotes.items.some(
      (a) => a.id === "birdwatching" && a.tags.includes("fieldNotes"),
    ),
  );
  assert.deepEqual(ids((await get({ ids: " linocut,linocut, , " })).items), [
    "linocut",
  ]);
  assert.deepEqual((await get({ ids: "" })).items, []);
  assert.deepEqual((await get({ ids: "missing-hobby" })).items, []);
  assert.equal((await get({ budget: "" })).total, records.length);

  for (const lang of ["en", "ru", "es", "fr", "de", "ja", "zh"]) {
    const { items } = await get({ lang, ids: "bookbinding" });
    const copy = dictionary(lang).bookbinding;
    assert.equal(items.length, 1);
    for (const [field, value] of Object.entries(copy))
      assert.equal(items[0][field], value);
    assert.ok(
      ids(
        (await get({ lang, q: copy.name, ids: "bookbinding" })).items,
      ).includes("bookbinding"),
    );
  }
  for (const params of [
    { tag: "unknown-tag" },
    { page: 0 },
    { pageSize: 101 },
    { duration: -5 },
    { budget: "NaN" },
    { page: "1.5" },
    { page: "1e2" },
    { page: "9007199254740992" },
    { category: "unknown-category" },
    { place: "unknown-place" },
    { format: "unknown-format" },
    { kind: "unknown-type" },
    { ids: "linocut,bad id" },
    { lang: "xx" },
    { order: "shuffle" },
  ]) {
    const response = await request.get(origin + "/api/hobbies", { params });
    assert.equal(response.status(), 400);
    assert.equal(response.headers()["access-control-allow-origin"], "*");
    assert.ok((await response.json()).error.includes(Object.keys(params)[0]));
  }
  console.log(
    "Public API · pagination across the catalog, compound filters, seven locales and invalid requests",
  );
}

async function checkServerHtml(browser, origin) {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    locale: "en-US",
  });
  try {
    const page = await context.newPage();
    await page.goto(origin);
    assert.equal(await page.locator("article[data-id]").count(), 4);
    assert.ok(await page.locator("main article[data-id]").first().isVisible());
    // The catalog keeps the valid category when other filters in a bookmark are malformed.
    await page.goto(
      origin + "/catalog?category=craft&budget=bad&place=unknown",
    );
    assert.ok(await page.locator("main article[data-id]").first().isVisible());
    const result = await (
      await context.request.get(origin + "/api/hobbies?category=craft&lang=en")
    ).json();
    assert.deepEqual(
      await page
        .locator("article[data-id]")
        .evaluateAll((els) => els.map((el) => el.dataset.id)),
      ids(result.items),
    );
    await page.goto(origin + "/hobbies/bookbinding");
    const copy = dictionary("en").bookbinding;
    assert.ok(await page.locator("main h1").isVisible());
    assert.equal(await page.locator("main h1").innerText(), copy.name);
    assert.equal(
      await page.locator("[data-testid=first-step] p").first().innerText(),
      copy.step,
    );
    assert.equal(await page.getByRole("radio").count(), 0);
    await page.goto(origin + "/hobbies/linocut");
    const gallery = page.getByRole("group", { name: "Linocut", exact: true });
    await gallery
      .getByTitle("Previous slide")
      .filter({ visible: true })
      .click();
    assert.ok(
      await gallery.getByRole("radio", { name: "Slide 2 of 2" }).isChecked(),
    );
    assert.ok(
      await gallery
        .getByAltText(
          "Two black leaves printed on paper beside the carved block.",
        )
        .isVisible(),
    );
    await page.goto(origin + "/discover");
    assert.ok(await page.locator("main [data-leaving]").isVisible());
    assert.equal(
      await page.locator("[data-leaving]").getAttribute("data-id"),
      "linocut",
    );
    await page.goto(origin + "/me");
    assert.ok(
      await page.getByRole("heading", { name: "My Space" }).isVisible(),
    );
    console.log(
      "Server HTML · home, filtered catalog, detail instructions, first discovery card and library with JavaScript disabled",
    );
  } finally {
    await context.close();
  }
}

async function checkPendingCards(page, navigate) {
  const { promise: held, resolve: release } = Promise.withResolvers();
  const pending = [];
  const intercept = (route) => {
    const response = held.then(() => route.continue());
    pending.push(response);
    return response;
  };
  await page.route("**/api/hobbies?**", intercept);
  try {
    const request = page.waitForRequest(
      (req) => new URL(req.url()).pathname === "/api/hobbies",
    );
    await navigate();
    await request;
    const skeleton = page.locator("main [data-skeleton]:visible");
    await skeleton.waitFor();
    assert.equal(await skeleton.getAttribute("role"), "status");
    assert.ok((await skeleton.innerText()).includes("Loading"));
    assert.equal(
      await skeleton.locator("button, a, input, [tabindex]").count(),
      0,
    );
    assert.equal(
      await skeleton
        .locator(':scope > [aria-hidden="true"]')
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
  } finally {
    release();
    await Promise.all(pending);
    await page.unroute("**/api/hobbies?**", intercept);
  }
  await page
    .locator("main [data-skeleton]:visible")
    .waitFor({ state: "hidden" });
}

async function checkBrowserApi(browser, origin, records) {
  const context = await browser.newContext({
    locale: "en-US",
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    const requests = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.pathname === "/api/hobbies") requests.push(url.searchParams);
    });

    await page.goto(origin + "/discover");
    await page.locator("[data-testid=bookmark]:enabled").waitFor();
    assert.equal(
      requests.length,
      0,
      "the initial discovery page is already hydrated",
    );
    const second = await (
      await context.request.get(
        origin + "/api/hobbies?lang=en&order=discovery&pageSize=12&page=2",
      )
    ).json();
    await page.evaluate(
      (cursor) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify({ cursor }),
        ),
      second.items[0].id,
    );
    await checkPendingCards(page, () => page.reload());
    await page
      .locator(`[data-leaving][data-id="${second.items[0].id}"]`)
      .waitFor();
    assert.deepEqual(
      requests.map((params) => [params.get("lang"), params.get("page")]),
      [["en", "2"]],
    );

    const cursor = second.items[0].id;
    await page.route("**/api/hobbies?**", async (route) => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get("order") !== "discovery" || params.get("page") !== "2") {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      const result = await response.json();
      await route.fulfill({
        response,
        json: {
          ...result,
          items: result.items.filter((item) => item.id !== cursor),
        },
      });
    });
    await page.reload();
    await page.locator(`[data-leaving][data-id="${cursor}"]`).waitFor();
    assert.ok(requests.some((params) => params.get("ids") === cursor));
    await page.unroute("**/api/hobbies?**");

    const savedIds = ids(records.slice(0, 105));
    await page.evaluate(
      (ids) =>
        localStorage.setItem(
          "hobby-maxxing.preferences",
          JSON.stringify({
            savedAt: Object.fromEntries(ids.map((id) => [id, 1000])),
          }),
        ),
      savedIds,
    );
    requests.length = 0;
    await page.goto(origin + "/me");
    const savedCards = page
      .getByRole("tabpanel")
      .getByTestId("library-ideas")
      .locator("article");
    await savedCards.nth(savedIds.length - 1).waitFor();
    const loadedIds = await savedCards.evaluateAll((nodes) =>
      nodes.map((node) => node.dataset.id),
    );
    assert.deepEqual(loadedIds.toSorted(), savedIds.toSorted());
    assert.equal(requests.length, 0, "library preferences stay in the browser");
    console.log(
      "Client API · restored discovery cursor, recovered a stale page by ID, and kept library preferences local",
    );
  } finally {
    await context.close();
  }
}

export async function verifyHobbiesApi(browser, origin, records) {
  const context = await browser.newContext();
  try {
    await checkPublicApi(context.request, origin, records);
  } finally {
    await context.close();
  }
  await checkServerHtml(browser, origin);
  await checkBrowserApi(browser, origin, records);
}
