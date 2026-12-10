import { useEffect } from "react";
import { preload } from "react-dom";

import Image, { getImageProps } from "next/image";

import styles from "./styles.module.css";

// Landscape covers scale to the portrait card's height before being cropped.
const feedImageSizes =
  "(width < 47.5rem) max(100vw, 140svh), clamp(44rem, 140svh, 78rem)";

interface FeedPhotoProps {
  cover: string;
  nextCover?: string;
}

export const FeedPhoto = ({ cover, nextCover }: FeedPhotoProps) => {
  useEffect(() => {
    if (!nextCover) return;
    const { props } = getImageProps({
      src: nextCover,
      alt: "",
      fill: true,
      sizes: feedImageSizes,
    });

    preload(props.src, {
      as: "image",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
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
        sizes={feedImageSizes}
        loading="eager"
        draggable={false}
      />
    </div>
  );
};
