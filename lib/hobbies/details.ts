import "server-only";

import galleryIndex from "@/generated/hobbies/media.json";
import { type ActivityId, type Locale } from "@/lib/catalog";

import { getHobby } from "./server";

interface MediaLabel {
  alt?: string;
}

interface GalleryEntry {
  id: string;
  type: "image" | "video";
  src: string;
  poster?: string;
  captions?: Partial<Record<Locale, string>>;
  labels: Partial<Record<Locale, MediaLabel>>;
}

export type HobbyMedia = Omit<GalleryEntry, "labels"> & MediaLabel;

const galleries = galleryIndex as Record<ActivityId, GalleryEntry[]>;

/** Detail routes load the ordered gallery. List and discovery queries only need the cover. */
export async function getHobbyDetails(id: string, lang: Locale) {
  const hobby = await getHobby(id, lang);
  if (!hobby) return undefined;

  const media: HobbyMedia[] = galleries[hobby.id].map(
    ({ labels, ...item }) => ({
      ...item,
      ...labels[lang],
    }),
  );

  return { hobby, media };
}
