"use client";

import { createContext, use } from "react";

import { IconHeart, IconQuestionMark, IconX } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { ratingLabels } from "@/lib/catalog";
import type { Preferences } from "@/lib/stored-preferences";

import styles from "./styles.module.css";

export const CardRatingsContext = createContext<Preferences["ratings"] | null>(
  null,
);

const ratingIcons = {
  [-1]: IconX,
  0: IconQuestionMark,
  1: IconHeart,
};

interface RatingBadgeProps {
  id: string;
}

export const RatingBadge = ({ id }: RatingBadgeProps) => {
  const t = useTranslations("ui");
  const value = use(CardRatingsContext)?.[id]?.value;
  if (value === undefined) return null;

  const Icon = ratingIcons[value];
  return (
    <span
      className={styles.ratingTag}
      data-testid="rating-tag"
      data-rating={value}
    >
      <Icon aria-hidden="true" size={12} />
      {t(ratingLabels[value])}
    </span>
  );
};
