import { getLocale, getTranslations } from "next-intl/server";

import { getLibraryCards } from "@/lib/hobbies/server";

import { PersonalLibrary } from "./PersonalLibrary";

export const Profile = async () => {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);
  const activities = await getLibraryCards(locale);

  return (
    <main className="page-wrap page-inner">
      <div className="page-heading">
        <h1>{t("meTitle")}</h1>
        <p>{t("profileCopy")}</p>
      </div>

      <PersonalLibrary activities={activities} />
    </main>
  );
};
