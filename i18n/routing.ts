import { defineRouting } from "next-intl/routing";

import { languages, type Locale } from "@/lib/catalog";

export const localeCookie = {
  name: "hm-language",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
} as const;

export const routing = defineRouting({
  locales: Object.keys(languages) as Locale[],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeCookie,
  // Metadata and the sitemap share the site's language alternates.
  alternateLinks: false,
});

export const languageTag = (locale: Locale) =>
  locale === "zh" ? "zh-Hans" : locale;
