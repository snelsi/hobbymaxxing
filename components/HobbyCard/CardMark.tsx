"use client";

import { Toggle } from "@base-ui/react/toggle";
import {
  IconBookmark,
  IconBookmarkFilled,
  IconHeart,
  IconHeartFilled,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { rate } from "@/lib/preferences";
import { usePreferenceMark } from "@/lib/usePreferences";

import styles from "./styles.module.css";

export type CardAction = "bookmark" | "like";

const icons = {
  bookmark: { filled: IconBookmarkFilled, outline: IconBookmark },
  like: { filled: IconHeartFilled, outline: IconHeart },
};

interface CardMarkProps {
  id: string;
  action?: CardAction;
  className?: string;
}

export const CardMark = ({
  id,
  action = "bookmark",
  className = styles.mark,
}: CardMarkProps) => {
  const t = useTranslations("ui");
  const isLike = action === "like";
  const { on, bookmark, ready, update } = usePreferenceMark(id, isLike);
  const Icon = icons[action][on ? "filled" : "outline"];
  const label = t(isLike ? "likeIdea" : on ? "unsave" : "save");

  return (
    <Toggle
      // Start with the restored state on a fresh element to skip the initial transition.
      key={ready ? id : undefined}
      type="button"
      className={className}
      data-testid={action}
      data-mark={action}
      aria-label={label}
      title={isLike && on ? t("unlikeIdea") : label}
      pressed={on}
      disabled={!ready}
      onPressedChange={() => {
        if (isLike) {
          update((current) =>
            rate(current, id, current.ratings[id]?.value === 1 ? null : 1),
          );
        } else {
          bookmark(id);
        }
      }}
    >
      <Icon size={18} />
    </Toggle>
  );
};
