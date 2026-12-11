import { Dialog } from "@base-ui/react/dialog";
import { IconClock, IconCoins } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { Faq } from "@/components/Faq/Faq";
import { Category } from "@/components/HobbyCard";
import { Link } from "@/i18n/navigation";
import { formatMoney, type Hobby } from "@/lib/catalog";

import styles from "./styles.module.css";

interface GettingStartedProps {
  a: Hobby;
  modal: boolean;
}

export const GettingStarted = ({ a, modal }: GettingStartedProps) => {
  const t = useTranslations("ui");
  const tagLabel = useTranslations("tags");

  const Title = modal ? Dialog.Title : "h1";
  const time = t("minutes", { count: a.usual });
  const budget = formatMoney(a.budget, t);

  return (
    <>
      <Category a={a} linked />
      <Title>{a.name}</Title>
      <p>{a.description}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {a.tags.map((tag) => (
          <li key={tag}>
            <Link
              href={{ pathname: "/catalog", query: { tag } }}
              prefetch={false}
              className="inline-flex min-h-6 items-center rounded-full bg-soft px-2 text-xs text-forest transition-colors hover:bg-leaf-hover focus-visible:underline"
            >
              {tagLabel(tag)}
            </Link>
          </li>
        ))}
      </ul>

      <div className={styles.detailMetrics} data-testid="detail-metrics">
        <span>
          <IconClock aria-hidden="true" />
          {t("time")}
          <strong>{time}</strong>
        </span>
        <span>
          <IconCoins />
          {t("budget")}
          <strong>
            {a.budget > 0 ? "≈ " : ""}
            {budget}
          </strong>
        </span>
      </div>

      <div className={styles.stepBox} data-testid="first-step">
        {modal ? (
          <>
            <h3>{t("first")}</h3>
            <p>{a.step}</p>
            <h4>{t("kit")}</h4>
            <p>{a.kit}</p>
          </>
        ) : (
          <Faq
            title={t("faqTitle")}
            questions={[
              { question: t("faqStart"), answer: a.step },
              { question: t("faqKit"), answer: a.kit },
              {
                question: t("faqBudget"),
                answer:
                  a.budget === 0
                    ? t("faqNoCost")
                    : t("faqBudgetAnswer", { budget }),
              },
            ]}
          />
        )}
      </div>
    </>
  );
};
