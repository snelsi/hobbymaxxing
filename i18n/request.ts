import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { lang } from "next/root-params";

import messages from "../data/ui.json";
import tags from "../content/tags.json";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: override }) => {
  const locale = override ?? (await lang());
  if (!hasLocale(routing.locales, locale)) notFound();

  return { locale, messages: { ui: messages[locale], tags: tags[locale] } };
});
