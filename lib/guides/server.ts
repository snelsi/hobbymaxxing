import "server-only";

import { cache } from "react";

import type english from "@/generated/guides/locales/en.json";
import type { Locale } from "@/lib/catalog";

export type Guide = (typeof english)[number];

export const getGuides = cache(async (lang: Locale): Promise<Guide[]> => {
  return (await import(`../../generated/guides/locales/${lang}.json`)).default;
});

export function guideHref(slug: string) {
  return `/guides/${slug}` as const;
}
