import type { Metadata } from "next";

import messages from "@/data/ui.json";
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

interface SocialImage {
  url: string;
  alt: string;
}

export function socialPreview(
  locale: Locale,
  image: SocialImage = {
    url: `/social/home-${locale}.jpg`,
    alt: messages[locale].seoSocialImage,
  },
) {
  const images = [{ ...image, type: "image/jpeg", ...previewSize }];

  return {
    openGraph: { siteName, locale: openGraphLocales[locale], images },
    twitter: { card: "summary_large_image", images },
  } satisfies Metadata;
}

interface PageMetadata {
  path: string;
  title: string;
  description: string;
  locale: Locale;
  preview?: SocialImage;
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
  const { openGraph, twitter } = socialPreview(locale, preview);
  const socialTitle = `${title} | ${siteName}`;
  const canonical = getPathname({ href: path, locale });

  return {
    title,
    description,
    alternates: { canonical, languages: languageAlternates(path) },
    openGraph: {
      ...openGraph,
      type,
      url: canonical,
      title: socialTitle,
      description,
    },
    twitter: {
      ...twitter,
      title: socialTitle,
      description,
    },
  };
}
