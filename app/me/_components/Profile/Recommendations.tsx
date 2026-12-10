import { useTranslations } from "next-intl";

import { HobbyCard } from "@/components/HobbyCard";
import type { CardAction } from "@/components/HobbyCard/CardMark";
import type { HobbyCardData, HobbyTag } from "@/lib/catalog";

import styles from "./styles.module.css";

const recommendationImageSizes =
  "(width < 47.5rem) min(72vw, 16rem), (width < 61.25rem) calc((100vw - 5.5rem) / 3), calc((min(100vw - 3rem, 96rem) - 3.75rem) / 4)";

interface RecommendationsProps {
  picks: { a: HobbyCardData; sourceName: string; shared: HobbyTag[] }[];
  action?: CardAction;
}

export const Recommendations = ({ picks, action }: RecommendationsProps) => {
  const t = useTranslations("ui");

  const tagLabel = useTranslations("tags");

  if (!picks.length) return null;

  return (
    <section
      className="mt-2 border-t border-line pt-6"
      data-testid="recommendations"
    >
      <div className="section-heading">
        <h2>{t("recommend")}</h2>
      </div>
      <div className={`activity-grid ${styles.recommendations}`}>
        {picks.map(({ a, sourceName, shared }) => {
          const note = [
            t("because", { name: sourceName }),
            ...shared.slice(0, 2).map((tag) => tagLabel(tag)),
          ].join(" · ");
          return (
            <HobbyCard
              key={a.id}
              a={a}
              action={action}
              imageSizes={recommendationImageSizes}
              note={note}
            />
          );
        })}
      </div>
    </section>
  );
};
