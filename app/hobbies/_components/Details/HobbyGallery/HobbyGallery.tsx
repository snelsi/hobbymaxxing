import { Fragment, useId } from "react";

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import type { Locale } from "@/lib/catalog";
import type { HobbyMedia } from "@/lib/hobbies/details";

import { GalleryMedia } from "./GalleryMedia";
import { GalleryGroup } from "./GalleryGroup";

import detailsStyles from "../styles.module.css";
import styles from "./styles.module.css";

interface HobbyGalleryProps {
  media: HobbyMedia[];
  lang: Locale;
  name: string;
  modal: boolean;
}

export const HobbyGallery = ({
  media,
  lang,
  name,
  modal,
}: HobbyGalleryProps) => {
  const group = useId();
  const t = useTranslations("ui");
  const count = media.length;
  const sizes = modal
    ? "(width < 35rem) calc(100vw - 1rem), min(calc(100vw - 2rem), 37.5rem)"
    : "(width < 47.5rem) calc(100vw - 2rem), min(calc(100vw - 3rem), 48rem)";

  if (count === 1) {
    const [item] = media;
    return (
      <div className={detailsStyles.detailImage}>
        <GalleryMedia item={item} lang={lang} name={name} sizes={sizes} first />
      </div>
    );
  }

  // Both the edge labels and dots select the same native radio, even before hydration.
  const slideId = (index: number) =>
    group + "-" + media[(index + count) % count].id;

  return (
    <GalleryGroup name={name}>
      {media.map((item, index) => (
        <Fragment key={item.id}>
          <input
            className={styles.choice}
            type="radio"
            id={slideId(index)}
            name={group}
            defaultChecked={index === 0}
            aria-label={t("galleryPosition", { value: index + 1, count })}
          />
          <div className={styles.slide}>
            <div className={detailsStyles.detailImage}>
              <GalleryMedia
                item={item}
                lang={lang}
                name={name}
                sizes={sizes}
                first={index === 0}
              />
              <label
                className={styles.edge}
                data-direction="previous"
                htmlFor={slideId(index - 1)}
                title={t("galleryPrevious")}
              >
                <IconChevronLeft aria-hidden="true" />
              </label>
              <label
                className={styles.edge}
                data-direction="next"
                htmlFor={slideId(index + 1)}
                title={t("galleryNext")}
              >
                <IconChevronRight aria-hidden="true" />
              </label>
            </div>
          </div>
          <label
            className={styles.dot}
            htmlFor={slideId(index)}
            title={t("galleryPosition", { value: index + 1, count })}
          />
        </Fragment>
      ))}
    </GalleryGroup>
  );
};
