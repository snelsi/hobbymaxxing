import { z } from "zod";

import { languages, type Locale } from "./catalog";

export const localeSchema = z.enum(Object.keys(languages) as Locale[]);

// IDs also serve as keys in the browser's saved and rated hobby maps.
export const hobbyIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((id) => !Object.hasOwn(Object.prototype, id));
