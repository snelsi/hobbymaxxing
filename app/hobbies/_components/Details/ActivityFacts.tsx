import { IconTrophy } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { activityOptionIcons, budgetIcons } from "@/lib/activity-icons";
import {
  categoryLabel,
  formatMoney,
  type Hobby,
  type TranslateUI,
} from "@/lib/catalog";

import styles from "./styles.module.css";

interface ActivityFactsProps {
  a: Hobby;
}

const factSeparator = (
  <span className={styles.factSeparator} aria-hidden="true">
    ·
  </span>
);

function factOptions(values: string[], t: TranslateUI) {
  return (
    <ul className={styles.factOptions} role="list">
      {values.map((value, index) => {
        const Icon =
          activityOptionIcons[value as keyof typeof activityOptionIcons];

        return (
          <li key={value}>
            {index > 0 && factSeparator}
            {Icon && <Icon aria-hidden="true" />}
            {categoryLabel(t, value)}
          </li>
        );
      })}
    </ul>
  );
}

export const ActivityFacts = ({ a }: ActivityFactsProps) => {
  const t = useTranslations("ui");
  const BudgetIcon = a.ongoing === 0 ? budgetIcons.free : budgetIcons.paid;
  const difficultyMatchesFormat =
    a.difficulty === "guided" &&
    a.formats.length === 1 &&
    a.formats[0] === a.difficulty;

  return (
    <>
      <h3>{t("fit")}</h3>
      <p>{categoryLabel(t, a.fit)}</p>

      <section aria-label={t("facts")}>
        <h3>{t("facts")}</h3>
        <div className={styles.factsGrid}>
          <div className={styles.factsSummary}>
            {a.kind === "hobby" && (
              <div className={styles.factBlock}>
                <h4>{t("sessionCost")}</h4>
                <dl>
                  <dt className="sr-only">{t("ongoing")}</dt>
                  <dd>
                    <span className={styles.factWithIcon}>
                      <BudgetIcon aria-hidden="true" />
                      <span>
                        {a.ongoing > 0 && <span aria-hidden="true">≈ </span>}
                        {formatMoney(a.ongoing, t)}
                      </span>
                    </span>
                    {a.sessionCostNote && (
                      <span className="mt-1 block">{a.sessionCostNote}</span>
                    )}
                  </dd>
                </dl>
              </div>
            )}
            <div className={styles.factBlock}>
              <h4>{t(difficultyMatchesFormat ? "energy" : "paceFacts")}</h4>
              <dl className={styles.paceFacts}>
                <div>
                  <dt className="sr-only">{t("energy")}</dt>
                  <dd>{categoryLabel(t, a.energy)}</dd>
                </div>
                {!difficultyMatchesFormat && (
                  <div>
                    <dt className="sr-only">{t("difficulty")}</dt>
                    <dd>
                      {factSeparator}
                      <span>{categoryLabel(t, a.difficulty)}</span>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
          <div className={styles.factBlock}>
            <h4>{t("settingFacts")}</h4>
            <dl className={styles.settingFacts}>
              <div>
                <dt className="sr-only">{t("place")}</dt>
                <dd>{factOptions(a.places, t)}</dd>
              </div>
              <div>
                <dt className="sr-only">{t("format")}</dt>
                <dd>{factOptions(a.formats, t)}</dd>
              </div>
              {a.competition && (
                <div>
                  <dt className="sr-only">{t("compete")}</dt>
                  <dd className={styles.factWithIcon}>
                    <IconTrophy aria-hidden="true" />
                    {t("canCompete")}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
};
