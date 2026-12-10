import { IconArrowLeft } from "@tabler/icons-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArticleJsonLd } from "next-seo";

import { HobbyCard } from "@/components/HobbyCard";
import { getPathname, Link } from "@/i18n/navigation";
import { getGuides, guideHref } from "@/lib/guides/server";
import { getHobby } from "@/lib/hobbies/server";
import { pageMetadata, siteName, siteUrl } from "@/lib/seo";

import { getReadingMinutes, GuideBody, GuideMeta } from "@/app/guides/_bodies";

import styles from "@/app/guides/styles.module.css";

async function getGuide(params: PageProps<"/[lang]/guides/[slug]">["params"]) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const article = (await getGuides(locale)).find(
    (entry) => entry.slug === slug,
  );
  if (!article) notFound();

  return { locale, article };
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/guides/[slug]">) {
  const { locale, article } = await getGuide(params);

  return pageMetadata({
    path: guideHref(article.slug),
    title: article.title,
    description: article.description,
    locale,
    preview: { src: article.cover, alt: article.imageAlt },
    type: "article",
  });
}

const Page = async ({ params }: PageProps<"/[lang]/guides/[slug]">) => {
  const [{ locale, article }, t] = await Promise.all([
    getGuide(params),
    getTranslations("ui"),
  ]);
  const hobbies = await Promise.all(
    article.related.map((id) => getHobby(id, locale)),
  );
  const minutes = getReadingMinutes(article, locale);
  const { cover } = article;
  const url = siteUrl + getPathname({ href: guideHref(article.slug), locale });

  return (
    <main className="page-wrap page-inner max-w-5xl">
      <div className={styles.readingWidth}>
        <Link href="/guides" className={styles.backLink}>
          <IconArrowLeft aria-hidden="true" size={18} />
          {t("articlesNav")}
        </Link>
      </div>
      <article className={styles.article}>
        <header className={styles.articleHero}>
          <div className={styles.readingWidth}>
            <h1>{article.title}</h1>
            <p className={styles.articleIntro}>{article.description}</p>
          </div>
          <div className={styles.guidePhoto}>
            <Image
              src={cover}
              alt={article.imageAlt}
              fill
              sizes="(width < 47.5rem) calc(100vw - 2rem), min(calc(100vw - 3rem), 64rem)"
              loading="eager"
            />
          </div>
          <div className={styles.readingWidth}>
            <ul className={styles.articleTags}>
              {article.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <GuideMeta
              category={article.category}
              minutes={minutes}
              readingTime={t("guideReadTime", { count: minutes })}
            />
          </div>
        </header>

        <div className={`${styles.readingWidth} ${styles.articleBody}`}>
          <GuideBody article={article} />

          <section aria-labelledby="related-title">
            <h2 id="related-title" className={styles.sectionTitle}>
              {t("guideRelatedTitle")}
            </h2>
            <div className={styles.relatedGrid}>
              {hobbies.map(
                (hobby) => hobby && <HobbyCard key={hobby.id} a={hobby} />,
              )}
            </div>
          </section>
        </div>
        <ArticleJsonLd
          type="BlogPosting"
          headline={article.title}
          description={article.description}
          url={url}
          mainEntityOfPage={url}
          image={`${siteUrl}${cover}`}
          publisher={{
            "@type": "Organization",
            name: siteName,
            url: siteUrl,
          }}
        />
      </article>
    </main>
  );
};

export default Page;
