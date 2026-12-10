import { useLocale, useTranslations } from "next-intl";
import { BreadcrumbJsonLd } from "next-seo";

import { getPathname } from "@/i18n/navigation";
import { hobbyHref, type Hobby } from "@/lib/catalog";
import { siteUrl } from "@/lib/seo";

import { ActivityFacts } from "./ActivityFacts";
import { GettingStarted } from "./GettingStarted";
import { RateHobby } from "./PersonalControls";

import styles from "./styles.module.css";

interface ActivityContentProps {
  a: Hobby;
  modal: boolean;
}

export const ActivityContent = ({ a, modal }: ActivityContentProps) => {
  const t = useTranslations("ui");
  const locale = useLocale();
  const url = (href: string) => siteUrl + getPathname({ href, locale });

  return (
    <div className={styles.detailCopy}>
      <GettingStarted a={a} modal={modal} />
      {!modal && (
        <BreadcrumbJsonLd
          items={[
            { name: t("homeNav"), item: url("/") },
            { name: t("catalogNav"), item: url("/catalog") },
            { name: a.name, item: url(hobbyHref(a.id)) },
          ]}
        />
      )}
      <ActivityFacts a={a} />
      <RateHobby id={a.id} />
    </div>
  );
};
