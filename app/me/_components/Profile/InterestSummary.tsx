import { useId, useState } from "react";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { HobbyTag } from "@/lib/catalog";

import styles from "./styles.module.css";

interface InterestSummaryProps {
  liked: HobbyTag[];
  disliked: HobbyTag[];
}

const previewCount = 4;

const InterestGroup = ({
  tone,
  tags,
}: {
  tone: "liked" | "disliked";
  tags: HobbyTag[];
}) => {
  const t = useTranslations("ui");
  const tagLabel = useTranslations("tags");
  const titleId = useId();
  const [expanded, setExpanded] = useState(false);
  const hasMore = tags.length > previewCount + 1;
  const preview = hasMore ? tags.slice(0, previewCount) : tags;

  const renderTag = (tag: HobbyTag) => (
    <li key={tag}>
      <Link
        href={{ pathname: "/catalog", query: { tag } }}
        prefetch={false}
        className={styles.interestTag}
      >
        {tagLabel(tag)}
      </Link>
    </li>
  );

  return (
    <section aria-labelledby={titleId} data-tone={tone}>
      <h2 id={titleId} className={styles.interestSubtitle}>
        {t(
          tone === "liked"
            ? "profileInterestsLiked"
            : "profileInterestsDisliked",
        )}
      </h2>
      <ul role="list" className="flex flex-wrap gap-2">
        {preview.map(renderTag)}
        {hasMore && expanded ? tags.slice(previewCount).map(renderTag) : null}
        {hasMore ? (
          <li>
            <button
              type="button"
              className={styles.interestToggle}
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded
                ? t("profileInterestsLess")
                : t("profileInterestsMore", {
                    count: tags.length - previewCount,
                  })}
            </button>
          </li>
        ) : null}
      </ul>
    </section>
  );
};

export const InterestSummary = ({ liked, disliked }: InterestSummaryProps) => {
  if (!liked.length && !disliked.length) return null;

  return (
    <div className={styles.interestGroups}>
      {liked.length ? <InterestGroup tone="liked" tags={liked} /> : null}
      {disliked.length ? (
        <InterestGroup tone="disliked" tags={disliked} />
      ) : null}
    </div>
  );
};
