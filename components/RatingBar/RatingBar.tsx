import { Fragment, useId, useState } from "react";

import { Button } from "@base-ui/react/button";
import {
  IconHeart,
  IconHeartFilled,
  IconQuestionMark,
  IconX,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { ratingLabels } from "@/lib/catalog";
import type { Rating } from "@/lib/stored-preferences";

import styles from "./styles.module.css";

const ratings = [
  { rating: -1, Icon: IconX },
  { rating: 0, Icon: IconQuestionMark },
  { rating: 1, Icon: IconHeart },
] as const;

interface RatingBarProps {
  className?: string;
  questionAs?: "p" | "h3";
  value?: Rating;
  onRate: (rating: Rating | null) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const RatingBar = ({
  className = "",
  questionAs: Question = "p",
  value,
  onRate,
  disabled = false,
  compact = false,
}: RatingBarProps) => {
  const t = useTranslations("ui");
  const questionId = useId();
  const [feedback, setFeedback] = useState<{ rating: Rating; count: number }>();

  return (
    <div
      className={`${styles.ratingBar} ${compact ? styles.compact : ""} ${className}`}
      role="group"
      aria-labelledby={questionId}
    >
      <Question
        className={compact ? "sr-only" : styles.question}
        id={questionId}
      >
        {t("rateInterest")}
      </Question>
      {ratings.map(({ rating, Icon }) => {
        const pressed = value === rating;
        const RatingIcon = pressed && rating === 1 ? IconHeartFilled : Icon;
        const feedbackKey = feedback?.rating === rating ? feedback.count : 0;

        return (
          <Button
            key={rating}
            disabled={disabled}
            data-rating={rating}
            title={compact ? t(ratingLabels[rating]) : undefined}
            onClick={() => {
              if (pressed) {
                setFeedback(undefined);
              } else {
                setFeedback((previous) => ({
                  rating,
                  count: (previous?.count ?? 0) + 1,
                }));
              }
              onRate(pressed ? null : rating);
            }}
            aria-pressed={pressed}
          >
            <Fragment key={feedbackKey}>
              <span
                data-rating-icon=""
                className={feedbackKey ? styles.iconFeedback : undefined}
                aria-hidden="true"
              >
                <RatingIcon size={21} />
              </span>
              {feedbackKey ? (
                <span className={styles.waves} aria-hidden="true" />
              ) : null}
            </Fragment>
            <span className={compact ? "sr-only" : undefined}>
              {t(ratingLabels[rating])}
            </span>
          </Button>
        );
      })}
    </div>
  );
};
