import { IconMapPin, IconUsers } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";

import {
  activityOptionIcons,
  budgetIcons,
  DurationIcon,
} from "@/lib/activity-icons";
import { categoryLabel, formatMoney, type Activity } from "@/lib/catalog";

import styles from "./styles.module.css";

interface MetaProps {
  a: Pick<Activity, "usual" | "budget" | "places" | "formats">;
  settingFirst?: boolean;
}

export const Meta = ({ a, settingFirst }: MetaProps) => {
  const t = useTranslations("ui");
  const format = useFormatter();
  const places = format.list(
    a.places.map((place) => categoryLabel(t, place)),
    {
      type: "unit",
    },
  );
  const formats = format.list(
    a.formats.map((option) => categoryLabel(t, option)),
    { type: "unit" },
  );
  const place = a.places[0] as keyof typeof activityOptionIcons;
  const participation = a.formats[0] as keyof typeof activityOptionIcons;
  const PlaceIcon =
    a.places.length === 1 ? activityOptionIcons[place] : IconMapPin;
  const FormatIcon =
    a.formats.length === 1 ? activityOptionIcons[participation] : IconUsers;
  const BudgetIcon = a.budget === 0 ? budgetIcons.free : budgetIcons.paid;

  const numbers = (
    <div className={styles.metaNumbers}>
      <span className={styles.metaItem}>
        <DurationIcon aria-hidden="true" />
        <span className="sr-only">{t("time")} </span>
        {t("minutes", { count: a.usual })}
      </span>
      <span className={styles.metaSeparator} aria-hidden="true">
        ·
      </span>
      <span className={styles.metaItem}>
        <BudgetIcon className={styles.budgetIcon} aria-hidden="true" />
        <span className="sr-only">{t("budget")} </span>
        {formatMoney(a.budget, t)}
      </span>
    </div>
  );
  const setting = (
    <div className={styles.metaSetting}>
      <span className={styles.metaItem}>
        <PlaceIcon aria-hidden="true" />
        <span className="sr-only">{t("place")} </span>
        {places}
      </span>
      <span className={styles.metaSeparator} aria-hidden="true">
        ·
      </span>
      <span className={styles.metaItem}>
        <FormatIcon aria-hidden="true" />
        <span className="sr-only">{t("format")} </span>
        {formats}
      </span>
    </div>
  );

  return (
    <div className={styles.meta} data-testid="card-meta">
      {settingFirst ? (
        <>
          {setting}
          {numbers}
        </>
      ) : (
        <>
          {numbers}
          {setting}
        </>
      )}
    </div>
  );
};
