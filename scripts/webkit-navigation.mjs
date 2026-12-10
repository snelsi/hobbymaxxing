import assert from "node:assert/strict";
import { webkit } from "playwright";

const origin = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await webkit.launch();

try {
  for (const width of [390, 844]) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 390 },
        hasTouch: true,
        locale: "en-US",
        reducedMotion,
      });
      try {
        const scripts = Promise.withResolvers();
        await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
          await scripts.promise;
          await route.continue();
        });
        const search = page.getByRole("textbox");
        try {
          await page.goto(origin + "/catalog", { waitUntil: "commit" });
          await search.fill("linocut");
        } finally {
          scripts.resolve();
        }
        await page.waitForURL((url) => url.searchParams.get("q") === "linocut");
        const card = page.locator('article[data-id="linocut"]');
        await card.getByTestId("bookmark").tap();
        await card.getByRole("button", { pressed: true }).waitFor();
        await card
          .getByRole("link", { name: "Linocut", exact: true })
          .last()
          .tap();
        const dialog = page.getByRole("dialog");
        await dialog
          .getByRole("button", { name: "Interested", exact: true })
          .tap();
        await dialog.getByRole("button", { name: "Close", exact: true }).tap();
        await dialog.waitFor({ state: "hidden" });
        await page.waitForURL((url) => url.pathname === "/catalog");
        if (width === 844) {
          await search.focus();
          await page.setViewportSize({ width: 390, height: 844 });
          assert.ok(
            await search.evaluate((el) => el === document.activeElement),
          );
        }
        await page.locator('nav a[href="/me"]').tap();
        await page
          .getByRole("tabpanel")
          .locator('[data-id="linocut"]')
          .waitFor();
      } finally {
        await page.close();
      }
    }
  }
  console.log(
    "WebKit · catalog search, detail ratings, rotation and navigation to a saved idea passed",
  );
} finally {
  await browser.close();
}
