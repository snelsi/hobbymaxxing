import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createTranslator } from "next-intl";

const root = new URL("../", import.meta.url);

const json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));

const rows = json("generated/hobbies/catalog.json");

const ui = json("data/ui.json");
const tags = json("content/tags.json");
const faq = json("app/faq/_content.json");
const sources = json("app/faq/_sources.json");

const ids = rows.map((a) => a.id).sort();

assert.ok(rows.length >= 200);

assert.equal(new Set(ids).size, rows.length);

const locales = ["de", "en", "es", "fr", "ja", "ru", "zh"];

const english = json("generated/hobbies/locales/en.json");

assert.deepEqual(Object.keys(ui).sort(), locales);
assert.deepEqual(Object.keys(tags).sort(), locales);
assert.deepEqual(Object.keys(faq).sort(), locales);
assert.deepEqual(
  [...new Set(rows.flatMap((a) => a.tags))].sort(),
  Object.keys(tags.en).sort(),
);

for (const lang of locales) {
  for (const section of ["choose", "start", "routine", "return"]) {
    const questions = faq[lang][section].questions;
    assert.deepEqual(
      questions.map(({ references }) => references),
      faq.en[section].questions.map(({ references }) => references),
      lang + " FAQ references for " + section,
    );
    for (const { question, answer, references } of questions) {
      assert.ok(question.trim() && answer.trim());
      assert.ok(references.every((id) => Object.hasOwn(sources, id)));
    }
  }
  const local = json("generated/hobbies/locales/" + lang + ".json");
  assert.deepEqual(Object.keys(tags[lang]).sort(), Object.keys(tags.en).sort());
  assert.ok(
    Object.values(tags[lang]).every(
      (label) => typeof label === "string" && label.trim(),
    ),
  );

  const translate = createTranslator({
    locale: lang,
    messages: { ui: ui[lang], tags: tags[lang] },
    onError(error) {
      throw error;
    },
  });
  for (const tag of Object.keys(tags[lang])) {
    assert.ok(translate("tags." + tag).trim());
  }

  assert.deepEqual(Object.keys(local).sort(), ids, lang + " catalog IDs");
  assert.deepEqual(
    Object.keys(ui[lang]).sort(),
    Object.keys(ui.en).sort(),
    lang + " UI keys",
  );
  for (const [k, str] of Object.entries(ui[lang])) {
    assert.ok(typeof str === "string" && str.trim(), lang + " " + k);
    assert.ok(
      translate("ui." + k, {
        name: "Linocut",
        value: "25",
        count: 15,
        amount: 25,
        time: "15 min",
        budget: "€25",
      }).trim(),
    );
  }

  for (const id of ids)
    for (const key of ["name", "description", "step", "kit"]) {
      const value = local[id][key];

      assert.ok(
        typeof value === "string" && value.trim(),
        lang + " " + id + " " + key,
      );
      if (lang !== "en" && key !== "name") {
        assert.notEqual(
          value,
          english[id][key],
          lang + " untranslated " + id + " " + key,
        );
        for (const sentence of english[id][key].split(/[.!?]/)) {
          const words = sentence.trim();
          if (words.split(/\s+/).length >= 5)
            assert.ok(
              !value.includes(words),
              lang + " English sentence in " + id + " " + key,
            );
        }
      }
      if (["ru", "zh", "ja"].includes(lang))
        assert.ok(
          (lang === "ru" ? /[А-яЁё]/ : /[ぁ-ヿ一-龯]/).test(value),
          lang + " script " + id + " " + key,
        );
    }
}

for (const a of rows) {
  assert.ok(
    a.tags.length >= 2 && new Set(a.tags).size === a.tags.length,
    a.id + " interest tags",
  );
  assert.ok(
    a.places.length &&
      a.places.every((place) =>
        ["home", "studio", "outdoors", "community"].includes(place),
      ),
    a.id + " places",
  );
  assert.match(a.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(
    a.formats.length &&
      a.formats.every((format) => Object.hasOwn(ui.en, format)),
  );
  assert.ok(
    a.categories.length &&
      a.categories.every((category) => Object.hasOwn(ui.en, category)),
  );
  for (const key of ["kind", "fit", "difficulty", "energy"])
    assert.ok(a[key] in ui.en, a.id + " " + key);
  for (const key of ["budget", "ongoing", "usual"])
    assert.ok(Number.isInteger(a[key]) && a[key] >= 0, a.id + " " + key);
  assert.ok(a.usual > 0);
  assert.equal(typeof a.competition, "boolean");
  assert.ok(a.cover.startsWith("/hobby-media/" + a.id + "/"));
  assert.ok(readFileSync(new URL("public" + a.cover, root)).length);
}

console.log(
  rows.length +
    " stable IDs, " +
    new Set(rows.flatMap((a) => a.categories)).size +
    " categories, " +
    locales.length +
    " complete catalogs and UI dictionaries.",
);
