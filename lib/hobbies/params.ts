import { z } from "zod";

import tagKeys from "@/generated/hobbies/tags.json";
import {
  activityKinds,
  categories,
  formats,
  places,
  type HobbyTag,
} from "@/lib/catalog";
import { hobbyIdSchema, localeSchema } from "@/lib/catalog-schemas";

import { maxPageSize } from "./query";

function integer(min: number, max = Number.MAX_SAFE_INTEGER) {
  return z
    .string()
    .regex(/^\d+$/)
    .pipe(z.coerce.number<string>().int().min(min).max(max));
}

function optionalParam<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );
}

export const hobbyTagSchema = z.enum(tagKeys as HobbyTag[]);
const categorySchema = z.enum(categories);

const filters = {
  page: optionalParam(integer(1)),
  budget: optionalParam(integer(0)),
  duration: optionalParam(integer(0)),
  q: z.string().trim().optional(),
  category: optionalParam(categorySchema),
  tag: optionalParam(hobbyTagSchema),
  place: optionalParam(z.enum(places)),
  format: optionalParam(z.enum(formats)),
  kind: optionalParam(z.enum(activityKinds)),
};

const hobbyQuery = z.object({
  ...filters,
  lang: localeSchema.default("en"),
  order: z.enum(["catalog", "discovery"]).optional(),
  pageSize: optionalParam(integer(1, maxPageSize)),
  ids: z
    .string()
    .transform((csv) =>
      csv
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    )
    .pipe(z.array(hobbyIdSchema))
    .transform((ids) => [...new Set(ids)])
    .optional(),
});

export type HobbyQuery = z.output<typeof hobbyQuery>;

/** Bookmark URLs recover each usable filter. Public API requests report invalid fields. */
const catalogQuery = z.object({
  page: filters.page.catch(undefined),
  budget: filters.budget.catch(undefined),
  duration: filters.duration.catch(undefined),
  q: filters.q,
  tag: filters.tag.catch(undefined),
  place: filters.place.catch(undefined),
  format: filters.format.catch(undefined),
  kind: filters.kind.catch(undefined),
});

function readParams(params: URLSearchParams, shape: z.ZodRawShape) {
  // URLSearchParams.get preserves the first value when a parameter is repeated.
  return Object.fromEntries(
    Object.keys(shape).map((key) => [key, params.get(key) ?? undefined]),
  );
}

export function catalogFilters(params: URLSearchParams) {
  const category = [...new Set(params.getAll("category"))].flatMap((value) => {
    const { data } = categorySchema.safeParse(value);
    return data ? [data] : [];
  });
  return {
    ...catalogQuery.parse(readParams(params, catalogQuery.shape)),
    category: category.length ? category : undefined,
  };
}

export function parseHobbyQuery(params: URLSearchParams) {
  return hobbyQuery.safeParse(readParams(params, hobbyQuery.shape));
}
