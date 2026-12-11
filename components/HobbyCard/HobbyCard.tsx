import { ActivityLink } from "@/components/ActivityLink";
import type { HobbyCardData } from "@/lib/catalog";

import { CardImage } from "./CardImage";
import type { CardAction } from "./CardMark";
import { Category } from "./Category";
import { Meta } from "./Meta";

import styles from "./styles.module.css";

interface HobbyCardProps {
  a: HobbyCardData;
  action?: CardAction;
  imageSizes?: string;
  note?: string;
}

export const HobbyCard = ({ a, action, imageSizes, note }: HobbyCardProps) => {
  return (
    <article
      className={styles.hobbyCard}
      data-bookmark-card
      data-id={a.id}
      tabIndex={-1}
    >
      <CardImage a={a} action={action} sizes={imageSizes} />
      <div className="mt-2 leading-snug">
        <Category a={a} linked />
      </div>
      <ActivityLink className={styles.cardTitle} activityId={a.id}>
        {a.name}
      </ActivityLink>
      <div className={styles.cardBody}>
        <p className={styles.description}>{a.description}</p>
        <Meta a={a} settingFirst />
        {note && (
          <p className={styles.reason} data-testid="recommendation-reason">
            {note}
          </p>
        )}
      </div>
    </article>
  );
};
