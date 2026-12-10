import { useTranslations } from "next-intl";

import { FeedSkeleton } from "./FeedSkeleton";
import styles from "./styles.module.css";

export const FeedPageSkeleton = () => {
  const t = useTranslations("ui");
  return (
    <main className={styles.feedPage}>
      <h1 className="sr-only">{t("feedNav")}</h1>
      <div className={styles.feedShell}>
        <FeedSkeleton />
      </div>
    </main>
  );
};
