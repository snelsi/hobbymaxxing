import { CardGridSkeleton } from "@/components/HobbyCard";
import { SkeletonBlock } from "@/components/Skeleton";

import styles from "./styles.module.css";

export const CatalogSkeleton = () => (
  <>
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <div className={styles.resultLine}>
        <SkeletonBlock className="h-4 w-28" />
      </div>
    </div>
    <CardGridSkeleton count={8} />
  </>
);
