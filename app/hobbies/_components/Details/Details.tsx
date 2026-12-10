import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { CardMark } from "@/components/HobbyCard/CardMark";
import { getHobbyDetails } from "@/lib/hobbies/details";

import { ActivityContent } from "./ActivityContent";
import { DetailsModalContent } from "./DetailsModal";
import { HobbyGallery } from "./HobbyGallery";
import styles from "./styles.module.css";

interface DetailsProps {
  id: string;
  modal?: boolean;
}

export const Details = async ({ id, modal = false }: DetailsProps) => {
  const lang = await getLocale();
  const details = await getHobbyDetails(id, lang);
  if (!details) notFound();

  const { hobby: activity, media } = details;

  const content = (
    <>
      <div className={styles.bookmarkAnchor}>
        <CardMark
          id={activity.id}
          className={`${styles.coverButton} ${styles.bookmark}`}
        />
      </div>
      <HobbyGallery
        key={activity.id}
        media={media}
        lang={lang}
        name={activity.name}
        modal={modal}
      />

      <ActivityContent a={activity} modal={modal} />
    </>
  );

  return modal ? <DetailsModalContent>{content}</DetailsModalContent> : content;
};
