import { Skeleton, SkeletonBlock } from "@/components/Skeleton";

import styles from "./styles.module.css";

export const DetailsSkeleton = () => (
  <Skeleton>
    <div className={styles.detailImage}>
      <div className="absolute end-3 top-3 size-11 rounded-full bg-white" />
    </div>
    <div className={styles.detailCopy}>
      <SkeletonBlock className="h-3 w-20" />
      <SkeletonBlock className="mt-3 h-9 w-2/3" />
      <SkeletonBlock className="mt-4 h-4 w-full" />
      <SkeletonBlock className="mt-2 h-4 w-4/5" />
      <div className={styles.detailMetrics}>
        <SkeletonBlock className="h-10 w-24" />
        <SkeletonBlock className="h-10 w-24" />
      </div>
      <SkeletonBlock className="h-36 w-full" />
    </div>
  </Skeleton>
);
