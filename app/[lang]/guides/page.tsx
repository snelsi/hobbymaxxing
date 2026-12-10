import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getGuides, guideHref } from "@/lib/guides/server";
import { pageMetadata } from "@/lib/seo";

import { getReadingMinutes, GuideMeta } from "@/app/guides/_bodies";

import styles from "@/app/guides/styles.module.css";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);
  const [{ cover, imageAlt }] = await getGuides(locale);

  return pageMetadata({
    path: "/guides",
    title: t("articlesNav"),
    description: t("guidesDescription"),
    locale,
    preview: { src: cover, alt: imageAlt },
  });
}

const Page = async () => {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);
  const guides = await getGuides(locale);

  return (
    <main className="page-wrap page-inner max-w-5xl">
      <header className={styles.masthead}>
        <h1>{t("articlesNav")}</h1>
        <p>{t("guidesDescription")}</p>
      </header>

      <ul className={styles.guideList}>
        {guides.map((article, index) => {
          const { slug, cover } = article;
          const minutes = getReadingMinutes(article, locale);
          return (
            <li key={slug}>
              <Link
                href={guideHref(slug)}
                className={styles.guideCard}
                aria-labelledby={slug}
              >
                <div className={styles.cover}>
                  <Image
                    src={cover}
                    alt=""
                    fill
                    sizes="(width < 35rem) 5rem, (width < 47.5rem) 8rem, 18rem"
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                </div>
                <div className={styles.cardCopy}>
                  <GuideMeta
                    category={article.category}
                    minutes={minutes}
                    readingTime={t("guideReadTime", { count: minutes })}
                  />
                  <h2 id={slug}>{article.title}</h2>
                  <p>{article.description}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
};

export default Page;
