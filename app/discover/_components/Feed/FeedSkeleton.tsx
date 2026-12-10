import { Skeleton, SkeletonBlock } from "@/components/Skeleton";

import styles from "./styles.module.css";

export const FeedSkeleton = () => (
  <Skeleton className={styles.feedStack}>
    <div
      className={`${styles.feedCard} ${styles.feedFrame} ${styles.feedPlaceholder}`}
    >
      <div className={styles.feedActions}>
        <div className={styles.feedActionsEnd}>
          <SkeletonBlock className="size-11 rounded-full" />
          <SkeletonBlock className="size-11 rounded-full md:w-20" />
        </div>
      </div>
      <div className={styles.feedPlaceholderBody}>
        <SkeletonBlock className="h-4 w-1/4" />
        <SkeletonBlock className="mt-2 h-9 w-3/4" />
        <SkeletonBlock className="mt-4 h-4 w-56 max-w-full" />
        <SkeletonBlock className="mt-3 h-12 w-full" />
      </div>
      <div className={styles.feedBottom}>
        <SkeletonBlock className="h-4 w-28" />
        <div className="flex h-12.5 items-center gap-1.5 px-0.75">
          <SkeletonBlock className="size-11 rounded-full" />
          <SkeletonBlock className="size-11 rounded-full" />
          <SkeletonBlock className="size-11 rounded-full" />
        </div>
      </div>
    </div>
  </Skeleton>
);
