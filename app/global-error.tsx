"use client";

import { useSyncExternalStore } from "react";

import { languageTag } from "@/i18n/routing";
import { languages, type Locale } from "@/lib/catalog";
import { PageFailure } from "./_components/PageFailure/PageFailure";
import copy from "./_components/PageFailure/copy.json";

import "@fontsource-variable/manrope";
import "./styles.css";

// The root error boundary sits outside the translation provider.
const subscribe = () => () => {};
function locationLocale(): Locale {
  const prefix = window.location.pathname.split("/")[1];
  return Object.hasOwn(languages, prefix) ? (prefix as Locale) : "en";
}

export default function GlobalError({ retry }: { retry: () => void }) {
  const locale = useSyncExternalStore(
    subscribe,
    locationLocale,
    () => "en" as const,
  );
  return (
    <html lang={languageTag(locale)}>
      <body>
        <title>{copy[locale].errorTitle}</title>
        <PageFailure locale={locale} retry={retry} />
      </body>
    </html>
  );
}
