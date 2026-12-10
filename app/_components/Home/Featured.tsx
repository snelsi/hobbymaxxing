import { getLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { IconArrowNarrowRight } from "@tabler/icons-react";

import { HobbyCard, CardGridSkeleton } from "@/components/HobbyCard";
import { Link } from "@/i18n/navigation";
import { NavigationSuspense } from "@/components/Skeleton/NavigationSuspense";
import { featuredIds } from "@/lib/catalog";
import { getHobbies } from "@/lib/hobbies/server";

import styles from "./styles.module.css";

const featuredImageSizes =
  "(width < 47.5rem) calc(50vw - 1.375rem), (width < 61.25rem) calc(50vw - 2.125rem), calc((min(100vw - 3rem, 96rem) - 3.75rem) / 4)";

const FeaturedCards = async () => {
  const { items } = await getHobbies({
    lang: await getLocale(),
    pageSize: featuredIds.length,
  });
  return (
    <div className="activity-grid">
      {items.map((a) => (
        <HobbyCard key={a.id} a={a} imageSizes={featuredImageSizes} />
      ))}
    </div>
  );
};

export const Featured = () => {
  const t = useTranslations("ui");

  return (
    <section
      aria-labelledby="home-featured-heading"
      className={styles.featured}
    >
      <div className={`section-heading ${styles.featuredHeading}`}>
        <h2 id="home-featured-heading">{t("featured")}</h2>
        <Link className={styles.textLink} href="/catalog">
          {t("seeAll")}
          <IconArrowNarrowRight aria-hidden="true" />
        </Link>
      </div>
      <NavigationSuspense
        fallback={<CardGridSkeleton count={featuredIds.length} />}
      >
        <FeaturedCards />
      </NavigationSuspense>
    </section>
  );
};
