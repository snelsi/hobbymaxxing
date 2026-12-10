"use client";

import type { ReactNode } from "react";

import styles from "./styles.module.css";

interface GalleryGroupProps {
  name: string;
  children: ReactNode;
}

export const GalleryGroup = ({ name, children }: GalleryGroupProps) => (
  <fieldset
    className={styles.group}
    onChange={(event) => {
      // Hidden slides stay mounted so a paused video keeps its playback position.
      event.currentTarget
        .querySelectorAll("video")
        .forEach((video) => video.pause());
    }}
  >
    <legend className="sr-only">{name}</legend>
    {children}
  </fieldset>
);
