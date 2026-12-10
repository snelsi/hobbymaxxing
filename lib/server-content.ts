import { cache } from "react";

import { languages, type Dictionary, type Locale } from "./catalog";

export const readDictionary = cache(
  async (lang: Locale): Promise<Dictionary> => {
    if (!Object.hasOwn(languages, lang))
      throw Error("Unknown catalog language");
    return (await import(`../generated/hobbies/locales/${lang}.json`)).default;
  },
);
