import { useTransition } from "react";

import { IconWorld } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { Select } from "@/components/Select";
import { getPathname, usePathname } from "@/i18n/navigation";
import { localeCookie } from "@/i18n/routing";
import { languages, type Locale } from "@/lib/catalog";

import styles from "./styles.module.css";

const codes: Record<Locale, string> = {
  en: "EN",
  es: "ES",
  fr: "FR",
  de: "DE",
  ru: "RU",
  zh: "中文",
  ja: "日本語",
};

const languageItems = (Object.keys(codes) as Locale[]).map((value) => ({
  value,
  label: languages[value],
}));

export const LanguageSelect = () => {
  const t = useTranslations("ui");

  const lang = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [changingLanguage, startLanguageChange] = useTransition();

  function change(next: Locale) {
    const { search, hash } = window.location;
    const { name, path, maxAge, sameSite } = localeCookie;
    document.cookie = `${name}=${next}; Path=${path}; Max-Age=${maxAge}; SameSite=${sameSite}`;
    const href = getPathname({ href: pathname, locale: next });
    startLanguageChange(() => {
      router.replace(href + search + hash, { scroll: false });
    });
  }

  return (
    <Select
      triggerClassName={styles.lang}
      label={t("language")}
      hideLabel
      items={languageItems}
      value={lang}
      disabled={changingLanguage}
      onValueChange={change}
    >
      <IconWorld size={18} />
      <span>{codes[lang]}</span>
    </Select>
  );
};
