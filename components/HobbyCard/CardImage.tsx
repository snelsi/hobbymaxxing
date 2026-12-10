import Image from "next/image";

import { ActivityLink } from "@/components/ActivityLink";
import { featuredIds, type HobbyCardData } from "@/lib/catalog";

import { CardMark, type CardAction } from "./CardMark";
import { RatingBadge } from "./RatingBadge";

import styles from "./styles.module.css";

interface CardImageProps {
  a: Pick<HobbyCardData, "id" | "cover" | "name">;
  action?: CardAction;
  sizes?: string;
}

export const CardImage = ({
  a,
  action,
  sizes = "(width < 47.5rem) calc(50vw - 1.375rem), (width < 61.25rem) calc((100vw - 5.5rem) / 3), calc((min(100vw - 3rem, 96rem) - 3.75rem) / 4)",
}: CardImageProps) => {
  return (
    <div className={styles.cardImg}>
      <ActivityLink
        className={styles.picture}
        activityId={a.id}
        aria-label={a.name}
      >
        <Image
          className="object-cover"
          src={a.cover}
          alt=""
          fill
          sizes={sizes}
          loading={featuredIds.includes(a.id) ? "eager" : "lazy"}
        />
      </ActivityLink>
      <CardMark id={a.id} action={action} />
      <RatingBadge id={a.id} />
    </div>
  );
};
