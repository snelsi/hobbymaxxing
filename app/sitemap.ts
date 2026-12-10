import type { MetadataRoute } from "next";

import guideSlugs from "@/generated/guides/slugs.json";
import catalog from "@/generated/hobbies/catalog.json";
import { languageTag, routing } from "@/i18n/routing";
import { guideHref } from "@/lib/guides/server";
import { languageAlternates } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/catalog",
    "/discover",
    "/faq",
    "/guides",
    ...guideSlugs.map(guideHref),
    ...catalog.map(({ id }) => `/hobbies/${id}`),
  ];

  return paths.flatMap((path) => {
    const alternates = languageAlternates(path);
    return routing.locales.map((locale) => ({
      url: alternates[languageTag(locale)],
      alternates: { languages: alternates },
    }));
  });
}
