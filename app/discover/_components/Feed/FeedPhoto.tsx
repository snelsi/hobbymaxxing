import { useEffect } from "react";
import { preload } from "react-dom";

import Image from "next/image";

import styles from "./styles.module.css";

interface FeedPhotoProps {
  cover: string;
  nextCover?: string;
}

export const FeedPhoto = ({ cover, nextCover }: FeedPhotoProps) => {
  useEffect(() => {
    if (!nextCover) return;
    preload(nextCover, {
      as: "image",
      fetchPriority: "low",
    });
  }, [nextCover]);

  return (
    <div className={styles.feedImage} data-testid="feed-photo">
      <Image
        className={styles.cover}
        src={cover}
        alt=""
        fill
        unoptimized
        loading="eager"
        draggable={false}
      />
    </div>
  );
};
