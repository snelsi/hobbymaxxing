import "server-only";

import { cache } from "react";

import records from "@/generated/hobbies/catalog.json";
import tagLabels from "@/content/tags.json";
import ui from "@/data/ui.json";
import {
  categories,
  featuredIds,
  type Activity,
  type ActivityId,
  type Label,
  type Locale,
  type LibraryCard,
} from "@/lib/catalog";
import { readDictionary } from "@/lib/server-content";

import { catalogPageSize, type HobbyPage, type HobbyQuery } from "./query";

const activities = records as Activity[];
const byId = new Map<string, Activity>(activities.map((a) => [a.id, a]));

export const hasHobby = (id: string): id is ActivityId => byId.has(id);
const featured = featuredIds.map((id) => byId.get(id)!);
const catalog = [
  ...featured,
  ...activities.filter((a) => !featuredIds.includes(a.id)),
];

// Interleave categories so the first visit and later sessions both cover different interests.
const groups = categories.map((category) =>
  activities.filter((a) => a.categories[0] === category),
);

const initial = [...featured, byId.get("wheel-pottery")!, byId.get("ukulele")!];

const interleaved = Array.from(
  new Map(
    [
      ...initial,
      ...Array.from(
        { length: Math.max(...groups.map((g) => g.length)) },
        (_, i) => groups.flatMap((g) => (g[i] ? [g[i]] : [])),
      ).flat(),
    ].map((a) => [a.id, a]),
  ).values(),
);

// Show one example from each family before returning to variations on the same practice.
const seenFamilies = new Set<string>();
const firstPass: Activity[] = [];
const variants: Activity[] = [];
for (const activity of interleaved) {
  if (activity.family && seenFamilies.has(activity.family))
    variants.push(activity);
  else firstPass.push(activity);
  if (activity.family) seenFamilies.add(activity.family);
}
const deck = [...firstPass, ...variants];

export const discoveryDeck = deck.map(
  ({ id, cover, family, tags, categories }) => ({
    id,
    cover,
    family,
    tags,
    categories,
  }),
);

export const getHobbyCover = (id: ActivityId) => byId.get(id)!.cover;

export const getHobby = cache(async (id: string, lang: Locale) => {
  const record = byId.get(id);
  if (!record) return undefined;
  const dictionary = await readDictionary(lang);
  return { ...record, ...dictionary[record.id] };
});

export async function getLibraryCards(lang: Locale): Promise<LibraryCard[]> {
  const copy = await readDictionary(lang);
  return activities.map(
    ({
      id,
      tags,
      family,
      categories,
      kind,
      usual,
      budget,
      places,
      formats,
      cover,
    }) => {
      const { name, description } = copy[id];
      return {
        id,
        tags,
        family,
        categories,
        kind,
        usual,
        budget,
        places,
        formats,
        cover,
        name,
        description,
      };
    },
  );
}

function normalizeSearch(text: string) {
  // Latin accents are optional in search. Japanese voicing marks change the word.
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/ё/g, "е");
}

/** Public requests return one page. The catalog's “show more” URL includes earlier pages as well. */
export async function getHobbies(
  query: Omit<HobbyQuery, "category"> & {
    category?: HobbyQuery["category"] | (typeof categories)[number][];
  },
  includeEarlierPages = false,
): Promise<HobbyPage> {
  const { category, lang, page = 1, pageSize = catalogPageSize } = query;
  const copy = await readDictionary(lang);
  const words = normalizeSearch(query.q ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const ids = query.ids && new Set(query.ids);
  const selectedCategories =
    typeof category === "string" ? [category] : category;
  const ordered = query.order === "discovery" ? deck : catalog;

  const matches = ordered.filter((a) => {
    if (
      (ids && !ids.has(a.id)) ||
      (selectedCategories?.length &&
        !selectedCategories.some((category) =>
          a.categories.includes(category),
        )) ||
      (query.tag && !a.tags.includes(query.tag)) ||
      (query.format && !a.formats.includes(query.format)) ||
      (query.kind && query.kind !== a.kind) ||
      (query.place && !a.places.includes(query.place)) ||
      (query.budget !== undefined && a.budget > query.budget) ||
      (query.duration !== undefined && a.usual > query.duration)
    )
      return false;

    if (!words.length) return true;
    const { name, description, step, kit } = copy[a.id];
    const searchable = normalizeSearch(
      [
        name,
        description,
        step,
        kit,
        ...a.categories.map((category) => ui[lang][category as Label]),
        ...a.tags.map((tag) => tagLabels[lang][tag]),
      ].join(" "),
    );
    return words.every((word) => searchable.includes(word));
  });

  const totalPages = Math.ceil(matches.length / pageSize);
  const currentPage = includeEarlierPages
    ? Math.min(page, Math.max(1, totalPages))
    : page;
  const start = includeEarlierPages ? 0 : (currentPage - 1) * pageSize;
  const items = matches
    .slice(start, currentPage * pageSize)
    .map((a) => ({ ...a, ...copy[a.id] }));

  return {
    items,
    lang,
    page: currentPage,
    pageSize,
    total: matches.length,
    totalPages,
  };
}
