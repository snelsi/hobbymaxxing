import { Skeleton, SkeletonBlock } from "@/components/Skeleton";

import styles from "./styles.module.css";

interface CardGridSkeletonProps {
  count?: number;
}

export const CardGridSkeleton = ({ count = 4 }: CardGridSkeletonProps) => (
  <Skeleton className="activity-grid">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className={styles.hobbyCard}>
        <div className={styles.cardImg} />
        <SkeletonBlock className="mt-2 h-3 w-1/4" />
        <SkeletonBlock className="mt-0.5 h-6 w-3/4" />
        <div>
          <div className="mt-1 grid gap-1">
            <SkeletonBlock className="h-3.5 w-full" />
            <SkeletonBlock className="h-3.5 w-4/5" />
            <SkeletonBlock className="h-3.5 w-3/5 md:hidden" />
          </div>
          <div className={styles.meta}>
            <div className={styles.metaSetting}>
              <SkeletonBlock className="h-3 w-14" />
              <SkeletonBlock className="h-3 w-10" />
            </div>
            <div className={styles.metaNumbers}>
              <SkeletonBlock className="h-3 w-24" />
            </div>
          </div>
        </div>
      </div>
    ))}
  </Skeleton>
);
