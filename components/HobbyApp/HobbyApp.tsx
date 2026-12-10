"use client";

import { useEffect, type ReactNode } from "react";

import { useSelectedLayoutSegment } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { usePreferences } from "@/lib/usePreferences";

import { Header } from "./Header";

interface HobbyAppProps {
  children: ReactNode;
}

export const HobbyApp = ({ children }: HobbyAppProps) => {
  const lang = useLocale();

  const t = useTranslations("ui");

  const segment = useSelectedLayoutSegment();
  const pathname = segment ? `/${segment}` : "/";
  const { storageError } = usePreferences();

  useEffect(() => {
    if (lang === "ja") void import("@fontsource-variable/noto-sans-jp");
    if (lang === "zh") void import("@fontsource-variable/noto-sans-sc");
  }, [lang]);

  return (
    <>
      <Header pathname={pathname} />

      {storageError && (
        <div
          className="bg-soft px-4 py-2 text-center"
          data-testid="app-notice"
          role="status"
        >
          {t("storageError")}
        </div>
      )}

      {children}
    </>
  );
};
