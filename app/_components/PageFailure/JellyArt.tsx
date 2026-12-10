"use client";

import { useId, useRef, type PointerEvent } from "react";
import Image from "next/image";

import styles from "./styles.module.css";

interface JellyArtProps {
  src: string;
  description: string;
  label: string;
  gentle: boolean;
}

function followPointer(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType === "touch") return;

  const { currentTarget, clientX, clientY } = event;
  const bounds = currentTarget.getBoundingClientRect();
  const x = (2 * (clientX - bounds.left)) / bounds.width - 1;
  const y = (2 * (clientY - bounds.top)) / bounds.height - 1;

  currentTarget.dataset.tracking = "";
  currentTarget.style.setProperty("--pointer-x", String(x));
  currentTarget.style.setProperty("--pointer-y", String(y));
}

function releasePointer({ currentTarget }: PointerEvent<HTMLButtonElement>) {
  delete currentTarget.dataset.tracking;
  currentTarget.style.removeProperty("--pointer-x");
  currentTarget.style.removeProperty("--pointer-y");
}

export const JellyArt = ({
  src,
  description,
  label,
  gentle,
}: JellyArtProps) => {
  const descriptionId = useId();
  const art = useRef<HTMLImageElement>(null);
  const animation = useRef<Animation>(null);

  const bounce = () => {
    const image = art.current;
    if (!image) return;

    animation.current?.cancel();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.current = image.animate(
        [{ filter: "brightness(1.18)" }, { filter: "none" }],
        180,
      );
      return;
    }

    const stretch = gentle ? 0.075 : 0.16;
    animation.current = image.animate(
      [
        { scale: "1" },
        { scale: `${1 + stretch} ${1 - stretch}`, offset: 0.2 },
        { scale: `${1 - stretch / 2} ${1 + stretch / 2}`, offset: 0.45 },
        { scale: `${1 + stretch / 4} ${1 - stretch / 4}`, offset: 0.7 },
        { scale: "1" },
      ],
      { duration: 620, easing: "ease-out" },
    );
  };

  return (
    <figure className={styles.illustration}>
      <button
        type="button"
        className={styles.artButton}
        aria-label={label}
        aria-describedby={descriptionId}
        onPointerMove={followPointer}
        onPointerLeave={releasePointer}
        onPointerCancel={releasePointer}
        onClick={bounce}
      >
        <Image
          ref={art}
          className={styles.art}
          src={src}
          alt=""
          width={960}
          height={960}
          loading="eager"
          draggable={false}
          unoptimized
        />
      </button>
      <figcaption className="sr-only" id={descriptionId}>
        {description}
      </figcaption>
    </figure>
  );
};
