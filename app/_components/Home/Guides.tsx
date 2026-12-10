import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { IconArrowNarrowRight } from "@tabler/icons-react";

import { Link } from "@/i18n/navigation";
import { getGuides, guideHref } from "@/lib/guides/server";

import styles from "./styles.module.css";

export const Guides = async () => {
  const [guides, t] = await Promise.all([
    getLocale().then(getGuides),
    getTranslations("ui"),
  ]);
  const cover =
    guides.find(({ slug }) => slug === "make-time-for-a-hobby") ?? guides[0];

  return (
    <section aria-labelledby="home-guides-heading" className={styles.guides}>
      <Link
        aria-labelledby="home-guides-heading"
        className={styles.guidePhoto}
        href="/guides"
      >
        <Image
          src={cover.cover}
          alt=""
          fill
          sizes="(width < 47.5rem) calc(100vw - 2rem), min(40vw, 38.4rem)"
        />
      </Link>
      <div className={styles.guideContents}>
        <h2 id="home-guides-heading">
          <Link href="/guides">{t("articlesNav")}</Link>
        </h2>
        <p>{t("guidesDescription")}</p>
        <ul className={styles.guideList} role="list">
          {guides.slice(0, 3).map(({ slug, title }) => (
            <li key={slug}>
              <Link className={styles.guideLink} href={guideHref(slug)}>
                <span>{title}</span>
                <IconArrowNarrowRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
