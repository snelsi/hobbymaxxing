import { z } from "zod";

import { featuredIds } from "./catalog";
import { hobbyIdSchema } from "./catalog-schemas";

export const storageKey = "hobby-maxxing.preferences";
export const historyLimit = 60;

const rating = z.literal([-1, 0, 1]);
const timestamp = z.int().nonnegative();
const rated = z.object({ value: rating, at: timestamp });
const undoEntry = z.object({
  id: hobbyIdSchema,
  discoveryAnchor: hobbyIdSchema.optional(),
  rating: z.object({ before: rated.optional(), applied: rated }).optional(),
});

/** Recover valid entries independently so one broken rating or bookmark cannot erase the rest. */
function preferenceMap<T extends z.ZodType>(valueSchema: T) {
  return z
    .record(z.string(), z.unknown())
    .transform((entries) => {
      const clean: Record<string, z.output<T>> = {};
      for (const [id, value] of Object.entries(entries)) {
        const parsed = valueSchema.safeParse(value);
        if (parsed.success && hobbyIdSchema.safeParse(id).success)
          clean[id] = parsed.data;
      }
      return clean;
    })
    .catch({});
}

const storedPreferences = z.object({
  cursor: hobbyIdSchema.catch(featuredIds[0]),
  discoveryAnchor: hobbyIdSchema.optional().catch(undefined),
  ratings: preferenceMap(rated),
  savedAt: preferenceMap(timestamp),
  history: z
    .array(undoEntry.optional().catch(undefined))
    .catch([])
    .transform((entries) =>
      entries.filter((entry) => entry !== undefined).slice(-historyLimit),
    ),
});

export type Rating = z.infer<typeof rating>;
export type Preferences = z.infer<typeof storedPreferences>;

export const empty = storedPreferences.parse({});

export function restore(raw: string | null | undefined): Preferences {
  if (!raw) return empty;
  try {
    return storedPreferences.parse(JSON.parse(raw));
  } catch {
    return empty;
  }
}
