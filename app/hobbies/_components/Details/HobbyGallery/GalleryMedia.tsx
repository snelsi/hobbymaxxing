import Image from "next/image";

import { languages, type Locale } from "@/lib/catalog";
import type { HobbyMedia } from "@/lib/hobbies/details";

interface GalleryMediaProps {
  item: HobbyMedia;
  lang: Locale;
  name: string;
  sizes: string;
  first: boolean;
}

export const GalleryMedia = ({
  item,
  lang,
  name,
  sizes,
  first,
}: GalleryMediaProps) => {
  if (item.type === "image") {
    return (
      <Image
        src={item.src}
        alt={item.alt ?? ""}
        fill
        sizes={sizes}
        className="object-cover"
        loading={first ? "eager" : "lazy"}
      />
    );
  }

  return (
    <video
      controls
      playsInline
      preload="none"
      className="block size-full object-contain"
      src={item.src}
      poster={item.poster}
      aria-label={item.alt ?? name}
    >
      {Object.entries(item.captions ?? {}).map(([locale, src]) => (
        <track
          key={locale}
          kind="captions"
          src={src}
          srcLang={locale}
          label={languages[locale as Locale]}
          default={locale === lang}
        />
      ))}
    </video>
  );
};
