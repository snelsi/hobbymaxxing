import type { Metadata } from "next";

import { getPathname } from "@/i18n/navigation";
import { languageTag, routing } from "@/i18n/routing";
import type { Locale } from "@/lib/catalog";

export const siteName = "Hobby Maxxing";
export const siteUrl = new URL(
  process.env.SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
).origin;

export const previewSize = { width: 1200, height: 630 };

export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(
      routing.locales.map((locale) => [
        languageTag(locale),
        siteUrl + getPathname({ href: path, locale }),
      ]),
    ),
    "x-default": siteUrl + path,
  };
}

const openGraphLocales: Record<Locale, string> = {
  en: "en_US",
  ru: "ru_RU",
  zh: "zh_CN",
  ja: "ja_JP",
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
};

interface PageMetadata {
  path: string;
  title: string;
  description: string;
  locale: Locale;
  preview: { alt: string } & ({ id: string } | { src: string });
  type?: "website" | "article";
}

export function pageMetadata({
  path,
  title,
  description,
  locale,
  preview,
  type = "website",
}: PageMetadata): Metadata {
  const image = {
    url: "src" in preview ? preview.src : `/og/${preview.id}`,
    alt: preview.alt,
    type: "image/jpeg",
    ...previewSize,
  };
  const socialTitle = `${title} | ${siteName}`;
  const canonical = getPathname({ href: path, locale });

  return {
    title,
    description,
    alternates: { canonical, languages: languageAlternates(path) },
    openGraph: {
      type,
      url: canonical,
      siteName,
      locale: openGraphLocales[locale],
      title: socialTitle,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [image],
    },
  };
}
