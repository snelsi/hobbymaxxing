import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";

import { chromium, devices } from "playwright";

import { verifyGuidesApi } from "./guides-api.mjs";
import { verifyHobbiesApi } from "./hobbies-api.mjs";
import { selectLanguage } from "./select-language.mjs";
import { verifyRegressions } from "./regressions.mjs";

const origin = process.env.BASE_URL || "http://127.0.0.1:3000";

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.BROWSER_PATH || undefined,
});

const records = JSON.parse(
  readFileSync(new URL("../generated/hobbies/catalog.json", import.meta.url)),
);
const linocut = JSON.parse(
  readFileSync(
    new URL("../content/hobbies/linocut/hobby.json", import.meta.url),
  ),
).locales.ru;

const errors = [];

const waitForCard = (page, id) =>
  page.locator(`[data-leaving][data-id="${id}"]:not([inert])`).waitFor();

async function visit(mobile) {
  const context = await browser.newContext({
    ...(mobile
      ? devices["iPhone 13"]
      : { viewport: { width: 1440, height: 950 } }),
    locale: "ru-RU",
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.url().startsWith(origin) && r.status() >= 400)
      errors.push(r.status() + " " + r.url());
  });
  await page.goto(origin);
  await page
    .getByRole("heading", { name: "Хочется чего-то кроме ленты?" })
    .waitFor();
  const hero = page
    .locator("main section")
    .filter({ has: page.getByRole("heading", { level: 1 }) });
  assert.ok(await hero.locator("img").isVisible());
  assert.deepEqual(
    await hero
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
    ["/ru/discover", "/ru/catalog"],
  );
  const descriptionGaps = await page
    .locator("article[data-id] [data-testid=card-meta]")
    .evaluateAll((metadata) =>
      metadata.slice(0, 2).map((meta) => {
        const description = meta.previousElementSibling;
        return description?.tagName === "P"
          ? meta.getBoundingClientRect().top -
              description.getBoundingClientRect().bottom
          : null;
      }),
    );

  assert.equal(descriptionGaps.length, 2);
  assert.ok(descriptionGaps.every((gap) => gap !== null && Math.abs(gap) < 1));
  await page.getByRole("link", { name: "Найти хобби" }).click();
  await waitForCard(page, "linocut");
  const back = page.getByRole("button", { name: "Назад", exact: true });
  const skip = page.getByRole("button", { name: "Пропустить", exact: true });
  assert.equal(await back.count(), 0);
  await skip.click();
  await waitForCard(page, "birdwatching");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings
          .linocut?.value,
    ),
    undefined,
  );
  await back.click();
  await waitForCard(page, "linocut");
  assert.equal(await back.count(), 0);
  const feedCard = page.locator('[data-leaving][data-id="linocut"]');
  const firstStep = feedCard.getByRole("heading", { name: "Первый шаг" });
  const kit = feedCard.getByRole("heading", { name: "Что понадобится" });
  const instructions = feedCard.getByRole("button", {
    name: "С чего начать",
  });
  await feedCard.getByText(linocut.description, { exact: true }).waitFor();
  assert.equal(await feedCard.getByRole("link").count(), 1);
  assert.equal(await firstStep.count(), 0);
  assert.equal(await kit.count(), 0);

  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, height: 500 });
  await page.waitForFunction(() => document.body.offsetHeight === 500);
  await feedCard.evaluate((card) =>
    Promise.allSettled(
      card
        .getAnimations()
        .filter((animation) =>
          Number.isFinite(animation.effect?.getComputedTiming().endTime),
        )
        .map((animation) => animation.finished),
    ),
  );
  const feedRatings = page.getByRole("group", {
    name: "Насколько тебе интересно это хобби?",
  });
  const feedPhoto = feedCard.getByTestId("swipe-image");
  assert.deepEqual(await feedRatings.getByRole("button").allTextContents(), [
    "Неинтересно",
    "Пока не знаю",
    "Интересно",
  ]);
  const feedPhotoBox = await feedCard.getByTestId("feed-photo").boundingBox();
  const cardBox = await feedCard.boundingBox();
  assert.deepEqual(feedPhotoBox, cardBox);
  for (const control of [skip, feedRatings]) {
    const box = await control.boundingBox();
    assert.ok(box.y >= feedPhotoBox.y);
    assert.ok(box.y + box.height <= feedPhotoBox.y + feedPhotoBox.height);
    assert.ok(box.y + box.height <= 500);
  }
  const instructionsBox = await instructions.boundingBox();
  const ratingsBox = await feedRatings.boundingBox();
  assert.ok(
    instructionsBox.y + instructionsBox.height <=
      cardBox.y + cardBox.height + 1,
  );
  await instructions.click();
  await firstStep.waitFor();
  await page.waitForFunction(() => {
    const viewport = document.querySelector("[data-feed-scroll]");
    const step = viewport.querySelector("h3").getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    return step.top >= bounds.top && step.bottom <= bounds.bottom;
  });
  await feedCard.getByText(linocut.step, { exact: true }).waitFor();
  const kitText = feedCard.getByText(linocut.kit, { exact: true });
  const scroll = feedCard.locator("[data-feed-scroll]");
  await kitText.waitFor();
  if (!mobile) {
    await instructions.focus();
    await scroll.evaluate((element) => {
      element.scrollTop = 0;
    });
    await page.waitForFunction(() => {
      const viewport = document.querySelector("[data-feed-scroll]");
      return (
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 1
      );
    });
    const scrollBefore = await scroll.evaluate((element) => element.scrollTop);
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(
      (before) =>
        document.querySelector("[data-feed-scroll]").scrollTop > before,
      scrollBefore,
    );
    assert.equal(await feedCard.getAttribute("data-id"), "linocut");
  }
  await kitText.scrollIntoViewIfNeeded();
  assert.ok(await kitText.isVisible());
  assert.deepEqual(await instructions.boundingBox(), instructionsBox);
  assert.deepEqual(await feedRatings.boundingBox(), ratingsBox);
  await instructions.click();
  await kit.waitFor({ state: "hidden" });
  assert.deepEqual(await instructions.boundingBox(), instructionsBox);
  assert.deepEqual(await feedRatings.boundingBox(), ratingsBox);
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.setViewportSize(viewport);

  if (mobile) await feedPhoto.tap();
  else await feedPhoto.click();
  const modal = page.getByRole("dialog");
  const dismissModal = async () => {
    if (mobile) await page.goBack();
    else await page.keyboard.press("Escape");
    await modal.waitFor({ state: "hidden" });
  };

  await modal.getByRole("heading", { name: "Первый шаг" }).waitFor();
  await modal.getByText(linocut.step, { exact: true }).waitFor();
  await modal
    .getByRole("heading", { name: "Насколько тебе интересно это хобби?" })
    .waitFor();
  const bookmark = modal.getByRole("button", {
    name: "Сохранить идею",
    exact: true,
  });
  assert.equal(await bookmark.count(), 1);
  const cover = modal.locator("img").first();
  await cover.evaluate((img) => img.decode());
  await modal.evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished)),
  );
  const photoBox = await cover.boundingBox();
  assert.ok(photoBox.width > 0 && photoBox.height > 0);
  const bookmarkBox = await bookmark.boundingBox();
  assert.ok(
    bookmarkBox.x >= photoBox.x &&
      bookmarkBox.y >= photoBox.y &&
      bookmarkBox.x + bookmarkBox.width <= photoBox.x + photoBox.width &&
      bookmarkBox.y + bookmarkBox.height <= photoBox.y + photoBox.height,
    "The bookmark stays inside the cover",
  );
  await bookmark.click();
  const firstFrame = modal.getByRole("radio", { name: "Кадр 1 из 2" });
  const secondFrame = modal.getByRole("radio", { name: "Кадр 2 из 2" });
  const secondDot = modal.getByTitle("Кадр 2 из 2");
  const dotBox = await secondDot.boundingBox();
  assert.ok(
    dotBox.y >= photoBox.y + photoBox.height / 2 &&
      dotBox.y + dotBox.height <= photoBox.y + photoBox.height + 1,
    "Gallery indicators overlay the bottom of the photo",
  );
  assert.ok(await firstFrame.isChecked());
  const nextEdge = modal.getByTitle("Следующий кадр").filter({ visible: true });
  if (mobile) await nextEdge.tap();
  else await nextEdge.click();
  assert.ok(await secondFrame.isChecked());
  const print = modal.getByAltText(
    "Оттиск двух чёрных листьев рядом с вырезанной формой.",
  );
  await print.evaluate((img) => img.decode());
  assert.ok(await print.isVisible());
  assert.equal(await modal.locator("fieldset :is(figcaption, p)").count(), 0);
  await modal.getByTitle("Предыдущий кадр").filter({ visible: true }).click();
  assert.equal(await print.isVisible(), false);
  if (mobile) await secondDot.tap();
  else await secondDot.click();
  assert.ok(await secondFrame.isChecked());
  await secondFrame.focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await firstFrame.isChecked());
  await modal
    .getByRole("button", { name: "Интересно", exact: true })
    .scrollIntoViewIfNeeded();
  const bookmarkInView = await modal
    .getByRole("button", { name: "Убрать из сохранённых", pressed: true })
    .evaluate((el) => {
      const box = el.getBoundingClientRect();

      return el.contains(
        document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        ),
      );
    });

  assert.ok(
    bookmarkInView,
    "The bookmark stays reachable while scrolling the instructions",
  );
  if (mobile) {
    await modal.getByRole("button", { name: "Закрыть" }).tap();
    await modal.waitFor({ state: "hidden" });
  } else {
    await dismissModal();
  }

  const detailsPage = await context.newPage();
  await detailsPage.goto(origin + "/ru/hobbies/linocut");
  assert.equal(await detailsPage.getByRole("dialog").count(), 0);
  const article = detailsPage.locator("main article");
  const pageBookmark = article.getByTestId("bookmark");
  await pageBookmark
    .and(detailsPage.getByRole("button", { pressed: true }))
    .waitFor();
  const pageCoverBox = await article.locator("img").first().boundingBox();
  const pageBookmarkBox = await pageBookmark.boundingBox();
  const placement = (button, image) =>
    [
      button.width,
      button.height,
      button.y - image.y,
      image.x + image.width - button.x - button.width,
    ].map(Math.round);
  assert.deepEqual(
    placement(pageBookmarkBox, pageCoverBox),
    placement(bookmarkBox, photoBox),
    "The standalone page and modal position the same bookmark on the cover",
  );
  await pageBookmark.click();
  await pageBookmark
    .and(detailsPage.getByRole("button", { pressed: false }))
    .waitFor();
  await pageBookmark.click();
  await pageBookmark
    .and(detailsPage.getByRole("button", { pressed: true }))
    .waitFor();
  await detailsPage.close();

  await feedRatings
    .getByRole("button", { name: "Интересно", exact: true })
    .click();
  await waitForCard(page, "birdwatching");
  await page.reload();
  await waitForCard(page, "birdwatching");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings
          .linocut?.value,
    ),
    1,
  );
  if (mobile) {
    const cdp = await context.newCDPSession(page);

    async function swipe(
      dx,
      dy,
      {
        steps = [0.15, 0.4, 0.75, 1],
        target = page
          .locator("[data-leaving]:not([inert])")
          .getByTestId("swipe-image"),
      } = {},
    ) {
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();

      const x = box.x + box.width * (dx > 0 ? 0.26 : dx < 0 ? 0.74 : 0.5);

      const y = box.y + box.height * 0.55;

      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (const step of steps)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + dx * step, y: y + dy * step }],
        });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }

    await swipe(120, 0, { steps: [0.4, 0.75, 1, 0.55] });
    assert.equal(
      await page
        .locator('[data-leaving="false"][data-id]')
        .getAttribute("data-id"),
      "birdwatching",
      "Releasing near the center after dragging past the swipe threshold keeps the card",
    );
    await swipe(105, 0);
    await waitForCard(page, "sourdough");
    await swipe(-105, 0);
    await waitForCard(page, "watercolor");
    assert.equal(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings
            .sourdough?.value,
      ),
      -1,
    );
    await swipe(0, -105);
  } else {
    await page.keyboard.press("ArrowRight");
    await waitForCard(page, "sourdough");
    await page.keyboard.press("ArrowDown");
    await waitForCard(page, "watercolor");
  }
  const previousId = mobile ? "watercolor" : "sourdough";
  await page
    .locator(`[data-leaving="false"][data-id]:not([data-id="${previousId}"])`)
    .waitFor();
  assert.equal(
    await page.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings[
          id
        ]?.value,
      previousId,
    ),
    mobile ? 0 : undefined,
  );
  await page.locator("nav").getByRole("link", { name: "Моё" }).click();
  const saved = page.getByRole("tabpanel", { name: /Сохранённые идеи/ });
  const savedLinocut = saved.locator('article[data-id="linocut"]');
  await savedLinocut.getByTestId("bookmark").waitFor();
  if (mobile) {
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth ===
          document.documentElement.clientWidth,
      ),
      "The recommendations carousel keeps its overflow within the profile",
    );
  }
  assert.equal(await savedLinocut.getByTestId("rating-tag").count(), 0);
  assert.equal(
    await saved.locator('article[data-id="birdwatching"]').count(),
    0,
  );
  const likedTab = page.getByRole("tab", { name: /Понравившиеся идеи/ });
  const liked = page.getByRole("tabpanel", { name: /Понравившиеся идеи/ });
  const likedIds = () =>
    liked
      .getByTestId("library-ideas")
      .locator("article[data-id]")
      .evaluateAll((cards) => cards.map((card) => card.dataset.id).sort());
  await likedTab.click();
  await liked.locator('article[data-id="birdwatching"]').waitFor();
  assert.deepEqual(await likedIds(), ["birdwatching", "linocut"]);
  await page.getByRole("tab", { name: /Сохранённые идеи/ }).click();
  await saved.locator('[data-id="linocut"] a:not([aria-label])').click();
  await modal.getByRole("button", { name: "Неинтересно", exact: true }).click();
  await modal
    .getByRole("button", { name: "Убрать из сохранённых", pressed: true })
    .waitFor();
  await dismissModal();
  await savedLinocut.getByTestId("bookmark").waitFor();
  assert.equal(await savedLinocut.getByTestId("rating-tag").count(), 0);
  await likedTab.click();
  await liked
    .locator('article[data-id="birdwatching"]')
    .getByRole("button", { name: "Понравилось", pressed: true })
    .waitFor();
  assert.deepEqual(await likedIds(), ["birdwatching"]);
  await page.locator("nav").getByRole("link", { name: "Каталог" }).click();
  const categoryChips = page.getByRole("group", { name: "Категория" });
  const craft = categoryChips.getByRole("button", { name: "Рукоделие" });
  const nature = categoryChips.getByRole("button", { name: "Природа" });
  await craft.waitFor();
  assert.equal(
    await categoryChips.getByRole("button", { pressed: false }).count(),
    new Set(records.flatMap((record) => record.categories)).size,
  );
  await craft.click();
  await nature.click({ modifiers: ["Control"] });
  await page.waitForURL(
    (url) => url.searchParams.getAll("category").join(",") === "craft,nature",
  );
  assert.equal(await craft.getAttribute("aria-pressed"), "true");
  assert.equal(await nature.getAttribute("aria-pressed"), "true");
  await craft.click();
  await page.waitForURL(
    (url) => url.searchParams.getAll("category").join(",") === "craft",
  );
  if (mobile) {
    const toggle = page.getByRole("button", { name: "Фильтры", exact: true });

    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    await toggle.click();
  }
  for (const [label, value] of [
    ["Место", "Дома"],
    ["На старте", /25/],
    ["Сколько времени", /60/],
    ["Формат", "Самостоятельно"],
  ]) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  }
  const eligible = records.filter(
    (a) =>
      a.categories.includes("craft") &&
      a.places.includes("home") &&
      a.budget <= 25 &&
      a.usual <= 60 &&
      a.formats.includes("solo"),
  );

  if (mobile) {
    const toggle = page.locator("button[aria-controls=catalog-filters]");

    assert.equal(await toggle.locator("strong").innerText(), "4");
    await toggle.click();
    assert.equal(await page.locator("#catalog-filters").isVisible(), false);
  }
  await page.waitForURL((url) => url.searchParams.get("format") === "solo");
  assert.equal(
    Number(
      await page.locator("[data-testid=catalog-results] strong").innerText(),
    ),
    eligible.length,
  );
  await page.getByRole("textbox").fill("оригами");
  await page.waitForURL((url) => url.searchParams.get("q") === "оригами");
  await page.locator('article[data-id][data-id="origami"]').waitFor();
  assert.equal(await page.locator("article[data-id]").count(), 1);
  await page.getByRole("textbox").fill("zzzz12345");
  await page.getByRole("heading", { name: "Ничего не нашлось" }).waitFor();
  await page.locator("main .empty-state button").click();
  await page.getByRole("button", { name: "Показать ещё" }).click();
  await page.locator("article[data-id]").nth(47).waitFor();
  assert.equal(await page.locator("article[data-id]").count(), 48);
  const deep = page.locator("article[data-id]").nth(36);

  await deep.locator("a:not([aria-label])").scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);

  await deep.locator("a:not([aria-label])").click();
  await modal.waitFor();
  await page.goBack();
  await modal.waitFor({ state: "hidden" });
  assert.equal(await page.locator("article[data-id]").count(), 48);
  assert.ok(
    Math.abs((await page.evaluate(() => scrollY)) - y) < 8,
    "Scroll position restored",
  );
  await page.locator("nav").getByRole("link", { name: "Главная" }).click();

  const watercolorLink = page.locator(
    'article[data-id="watercolor"] a:not([aria-label])',
  );
  await page.waitForURL(origin + "/ru");
  for (const lang of ["en", "zh", "ja", "es", "fr", "de", "ru"]) {
    const prefix = lang === "en" ? "" : `/${lang}`;
    await selectLanguage(page, lang);
    await page.waitForURL(origin + (prefix || "/"));
    await page.waitForFunction(
      (l) => document.documentElement.lang === l,
      lang === "zh" ? "zh-Hans" : lang,
    );
    assert.equal(
      await watercolorLink.getAttribute("href"),
      `${prefix}/hobbies/watercolor`,
    );
    await watercolorLink.click();
    await modal.waitFor();
    const watercolor = JSON.parse(
      readFileSync(
        new URL(
          "../generated/hobbies/locales/" + lang + ".json",
          import.meta.url,
        ),
      ),
    ).watercolor;

    assert.equal(await modal.locator("h2").innerText(), watercolor.name);
    assert.equal(
      await modal.locator("[data-testid=first-step] p").first().innerText(),
      watercolor.step,
    );
    if (lang === "ru") {
      const duration = modal.getByText("60 мин", { exact: true });
      assert.equal(await duration.count(), 1);
      assert.equal(await modal.getByText("25 мин", { exact: true }).count(), 0);
    }
    const price = new Intl.NumberFormat(lang, {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(records.find((activity) => activity.id === "watercolor").budget);

    assert.equal(
      (
        await modal
          .locator("[data-testid=detail-metrics] strong")
          .last()
          .innerText()
      ).replace(/\s/g, " "),
      ("≈ " + price).replace(/\s/g, " "),
    );
    await dismissModal();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
      "No horizontal overflow in " + lang,
    );
  }
  await page.reload();
  await page.waitForFunction(() => document.documentElement.lang === "ru");
  // An unprefixed entry uses the saved language over the browser default.
  await selectLanguage(page, "de");
  await page.waitForURL(origin + "/de");
  await page.goto(origin);
  assert.equal(new URL(page.url()).pathname, "/de");
  await page.getByRole("link", { name: "Ideen entdecken" }).waitFor();
  await selectLanguage(page, "ru");
  await page.waitForFunction(() => document.documentElement.lang === "ru");
  // Exercise every button and verify the same button can clear the stored rating.
  await watercolorLink.click();
  const waitForRating = (value) =>
    page.waitForFunction(
      (expected) =>
        JSON.parse(localStorage.getItem("hobby-maxxing.preferences")).ratings
          .watercolor?.value === expected,
      value,
    );
  for (const [label, rating] of [
    ["Неинтересно", -1],
    ["Пока не знаю", 0],
    ["Интересно", 1],
  ]) {
    const button = modal.getByRole("button", { name: label, exact: true });
    await button.click();
    await waitForRating(rating);
    await modal
      .getByRole("button", { name: label, exact: true, pressed: true })
      .waitFor();
    await button.click();
    await waitForRating(undefined);
    await modal
      .getByRole("button", { name: label, exact: true, pressed: false })
      .waitFor();
  }
  await dismissModal();
  if (process.env.SCREENSHOTS === "1") {
    const dir = "output/playwright";

    await mkdir(dir, { recursive: true });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((img) => img.decode().catch(() => {})),
      );
    });
    await page.screenshot({
      path: dir + "/" + (mobile ? "mobile" : "desktop") + ".png",
      fullPage: true,
    });
  }
  console.log(
    (mobile ? "Mobile touch" : "Desktop keyboard") +
      " · first step, save, interest and detail ratings, swipe or keyboard navigation, resume, profile tabs, compound search, catalog return and 7 locales passed.",
  );
  await context.close();
}

try {
  await verifyGuidesApi(browser, origin);
  await verifyHobbiesApi(browser, origin, records);
  await visit(false);
  await visit(true);
  await verifyRegressions(browser, origin, records);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
