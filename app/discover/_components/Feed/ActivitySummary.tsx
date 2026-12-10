import { Category, Meta } from "@/components/HobbyCard";
import type { Hobby } from "@/lib/catalog";

import styles from "./styles.module.css";

interface ActivitySummaryProps {
  activity: Hobby;
}

export const ActivitySummary = ({ activity }: ActivitySummaryProps) => {
  return (
    <div className={styles.feedContent}>
      <div className={styles.feedCategory}>
        <Category a={activity} />
      </div>
      <h2>{activity.name}</h2>
      <div className={styles.feedMeta}>
        <Meta a={activity} />
      </div>
      <p className={styles.description}>{activity.description}</p>
    </div>
  );
};
