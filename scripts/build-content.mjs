import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

import { z } from "zod";

const root = fileURLToPath(new URL("../", import.meta.url));
const hobbyRoot = path.join(root, "content/hobbies");
const guideRoot = path.join(root, "content/guides");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const ui = json(path.join(root, "data/ui.json"));
const tags = json(path.join(root, "content/tags.json"));
const languages = Object.keys(ui);
const locale = z.enum(languages);
const text = z.string().trim().min(1);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((id) => !Object.hasOwn(Object.prototype, id));
const filename = z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*\.[a-z0-9]+$/);
const photo = filename.regex(/\.(?:webp|avif|png|jpe?g)$/);
const mediaItem = z.discriminatedUnion("type", [
  z.strictObject({
    id: slug,
    type: z.literal("image"),
    file: photo,
    origin: z.literal("generated"),
  }),
  z.strictObject({
    id: slug,
    type: z.literal("video"),
    file: filename.regex(/\.(?:mp4|webm)$/).optional(),
    url: z.url({ protocol: /^https$/ }).optional(),
    poster: photo.optional(),
    captions: z.partialRecord(locale, filename.regex(/\.vtt$/)).optional(),
  }),
]);

const positive = z.int().positive();
const cost = z.int().nonnegative();
const mediaText = z.strictObject({
  alt: text.optional(),
});
const translation = z.strictObject({
  name: text,
  description: text,
  step: text,
  kit: text,
  sessionCostNote: text.optional(),
  media: z.record(slug, mediaText).optional(),
});
const manifest = z.strictObject({
  order: positive,
  kind: z.enum(["hobby", "oneOff"]),
  family: slug.optional(),
  cover: slug,
  media: z.array(mediaItem).nonempty(),
  tags: z.array(z.enum(Object.keys(tags.en))).min(2),
  categories: z
    .array(
      z.enum([
        "art",
        "collect",
        "craft",
        "food",
        "games",
        "move",
        "music",
        "nature",
        "photo",
        "social",
        "sports",
        "tech",
      ]),
    )
    .nonempty(),
  places: z
    .array(z.enum(["home", "studio", "outdoors", "community"]))
    .nonempty(),
  formats: z.array(z.enum(["solo", "group", "guided"])).nonempty(),
  fit: z.enum([
    "colour",
    "flavour",
    "movement",
    "observe",
    "people",
    "puzzle",
    "rhythm",
    "texture",
  ]),
  difficulty: z.enum(["careful", "easy", "guided"]),
  energy: z.enum(["activePace", "focused", "gentle"]),
  competition: z.boolean(),
  budget: cost,
  ongoing: cost,
  usual: positive,
  locales: z.record(locale, translation),
});

const catalog = new Map();
const galleries = {};
const dictionaries = Object.fromEntries(languages.map((lang) => [lang, {}]));
const files = new Map();

function publishMedia(folder, file, publicPath) {
  const source = path.join(folder, "media", file);
  assert(statSync(source).isFile(), "Missing media file " + file);
  files.set(path.join(root, "public", publicPath), source);
  return publicPath;
}

function readHobby(id) {
  slug.parse(id);
  const folder = path.join(hobbyRoot, id);
  const { order, cover, media, locales, ...facts } = manifest.parse(
    json(path.join(folder, "hobby.json")),
  );
  const mediaIds = new Set(media.map((item) => item.id));
  assert.equal(mediaIds.size, media.length, "Duplicate media ID");
  assert.equal(new Set(facts.tags).size, facts.tags.length, "Duplicate tag");
  assert.equal(
    new Set(facts.categories).size,
    facts.categories.length,
    "Duplicate category",
  );
  assert.equal(
    new Set(facts.formats).size,
    facts.formats.length,
    "Duplicate participation format",
  );
  assert(!catalog.has(order), "Duplicate catalog order " + order);
  if (facts.kind === "oneOff")
    assert.equal(facts.ongoing, 0, "One-off activities have only a start cost");

  // Only declared media assets become public.
  const publish = (file) =>
    publishMedia(folder, file, `/hobby-media/${id}/${file}`);

  const gallery = media.map((item) => {
    if (item.type === "image")
      return {
        id: item.id,
        type: item.type,
        src: publish(item.file),
        labels: {},
      };
    assert(
      Boolean(item.file) !== Boolean(item.url),
      "A video needs exactly one file or HTTPS URL",
    );
    return {
      id: item.id,
      type: item.type,
      src: item.file ? publish(item.file) : item.url,
      poster: item.poster && publish(item.poster),
      captions: Object.fromEntries(
        Object.entries(item.captions ?? {}).map(([lang, file]) => [
          lang,
          publish(file),
        ]),
      ),
      labels: {},
    };
  });

  const coverImage = gallery.find(
    (item) => item.id === cover && item.type === "image",
  );
  assert(coverImage, "Cover must reference a gallery image");
  for (const lang of languages) {
    const { media: labels = {}, ...copy } = locales[lang];
    assert.equal(
      Boolean(copy.sessionCostNote),
      facts.ongoing > 0,
      lang + " must have a cost note exactly when there is a session cost",
    );
    for (const key of Object.keys(labels))
      assert(mediaIds.has(key), lang + " references unknown media " + key);
    for (const item of gallery)
      if (labels[item.id]) item.labels[lang] = labels[item.id];
    dictionaries[lang][id] = copy;
  }
  galleries[id] = gallery;
  catalog.set(order, { id, ...facts, cover: coverImage.src });
}

for (const id of readdirSync(hobbyRoot).sort()) {
  try {
    readHobby(id);
  } catch (error) {
    throw new Error("Invalid hobby " + id + ": " + error.message, {
      cause: error,
    });
  }
}

const guideTranslation = z.strictObject({
  title: text,
  description: text,
  category: text,
  tags: z.array(text).nonempty(),
  imageAlt: text,
  explanation: z.strictObject({
    title: text,
    paragraphs: z.array(text).nonempty(),
  }),
  situations: z.strictObject({
    title: text,
    items: z
      .array(z.strictObject({ title: text, example: text, action: text }))
      .nonempty(),
  }),
  practice: z.strictObject({
    title: text,
    intro: text,
    steps: z.array(z.strictObject({ title: text, text })).nonempty(),
  }),
});
const guideManifest = z.strictObject({
  order: positive,
  related: z.tuple([slug, slug]),
  cover: filename.regex(/\.jpg$/),
  locales: z.record(locale, guideTranslation),
});

const hobbyIds = new Set(Array.from(catalog.values(), ({ id }) => id));
const guideEntries = new Map();
for (const id of readdirSync(guideRoot).sort()) {
  try {
    slug.parse(id);
    const folder = path.join(guideRoot, id);
    const { order, related, cover, locales } = guideManifest.parse(
      json(path.join(folder, "guide.json")),
    );
    assert(!guideEntries.has(order), "Duplicate guide order " + order);
    for (const hobby of related)
      assert(hobbyIds.has(hobby), "Unknown related hobby " + hobby);
    const src = publishMedia(folder, cover, `/guide-media/${id}.jpg`);
    guideEntries.set(order, { slug: id, related, cover: src, locales });
  } catch (error) {
    throw new Error("Invalid guide " + id + ": " + error.message, {
      cause: error,
    });
  }
}

const guides = [...guideEntries.entries()]
  .sort(([a], [b]) => a - b)
  .map(([, guide]) => guide);
assert(guides.length, "At least one guide is required for the guide index");

// Each output is replaced atomically so a live reader never sees a partial file.
function writeChanged(destination, data) {
  if (existsSync(destination) && data.equals(readFileSync(destination))) return;
  mkdirSync(path.dirname(destination), { recursive: true });
  const temp = destination + "." + randomUUID() + ".tmp";
  writeFileSync(temp, data);
  renameSync(temp, destination);
}
function writeIndex(name, value) {
  writeChanged(
    path.join(root, "generated", name + ".json"),
    Buffer.from(JSON.stringify(value) + "\n"),
  );
}

for (const [destination, source] of files)
  writeChanged(destination, readFileSync(source));
for (const media of ["hobby-media", "guide-media"]) {
  const folder = path.join(root, "public", media);
  if (!existsSync(folder)) continue;
  for (const entry of readdirSync(folder, {
    recursive: true,
    withFileTypes: true,
  })) {
    const file = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && !files.has(file) && !file.endsWith(".tmp"))
      rmSync(file);
  }
}

writeIndex(
  "hobbies/catalog",
  Array.from(catalog.keys())
    .sort((a, b) => a - b)
    .map((order) => catalog.get(order)),
);
writeIndex("hobbies/media", galleries);
writeIndex("hobbies/tags", Object.keys(tags.en));
for (const [lang, dictionary] of Object.entries(dictionaries))
  writeIndex("hobbies/locales/" + lang, dictionary);
writeIndex(
  "guides/slugs",
  guides.map(({ slug }) => slug),
);
for (const lang of languages) {
  writeIndex(
    "guides/locales/" + lang,
    guides.map(({ locales, ...guide }) => ({ ...guide, ...locales[lang] })),
  );
}
console.log(
  "Built " +
    catalog.size +
    " hobbies, " +
    guides.length +
    " guides, " +
    files.size +
    " media files and " +
    languages.length +
    " locales.",
);
