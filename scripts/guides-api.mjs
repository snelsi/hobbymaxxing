import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const guides = (lang) =>
  JSON.parse(
    readFileSync(
      new URL(`../generated/guides/locales/${lang}.json`, import.meta.url),
      "utf8",
    ),
  );

export async function verifyGuidesApi(browser, origin) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    for (const lang of ["en", "ru", "zh", "ja", "es", "fr", "de"]) {
      const response = await context.request.get(origin + "/api/guides", {
        params: lang === "en" ? {} : { lang },
      });
      assert.equal(response.status(), 200);
      assert.equal(response.headers()["content-language"], lang);
      assert.equal(response.headers()["access-control-allow-origin"], "*");
      assert.deepEqual(await response.json(), { lang, items: guides(lang) });
    }

    const invalid = await context.request.get(origin + "/api/guides?lang=xx");
    assert.equal(invalid.status(), 400);
    assert.equal(invalid.headers()["access-control-allow-origin"], "*");

    const page = await context.newPage();
    const russian = guides("ru");
    await page.goto(origin + "/ru/guides");
    assert.deepEqual(
      await page.locator("main h2").allTextContents(),
      russian.map(({ title }) => title),
    );
    const [{ slug, cover, related, title, practice }] = russian;
    await page.getByRole("link", { name: title, exact: true }).click();
    assert.equal(new URL(page.url()).pathname, `/ru/guides/${slug}`);
    assert.equal(await page.locator("main h1").textContent(), title);
    assert.equal(
      await page.locator("#practice-title").textContent(),
      practice.title,
    );
    assert.deepEqual(
      await page
        .locator("article[data-id]")
        .evaluateAll((cards) => cards.map((card) => card.dataset.id)),
      related,
    );
    assert.ok((await context.request.get(origin + cover)).ok());
    console.log(
      "Guide API and pages · seven locales, cover, reading exercise and related hobbies",
    );
  } finally {
    await context.close();
  }
}
