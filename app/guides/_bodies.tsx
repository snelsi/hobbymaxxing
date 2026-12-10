import { IconArrowRight } from "@tabler/icons-react";

import type { Guide } from "@/lib/guides/server";

import styles from "./styles.module.css";

export function getReadingMinutes(article: Guide, locale: string) {
  const { title, description, explanation, situations, practice } = article;
  const text = [
    title,
    description,
    explanation.title,
    ...explanation.paragraphs,
    situations.title,
    ...situations.items.flatMap(({ title, example, action }) => [
      title,
      example,
      action,
    ]),
    practice.title,
    practice.intro,
    ...practice.steps.flatMap(({ title, text }) => [title, text]),
  ].join(" ");
  const segmenter = new Intl.Segmenter(locale, { granularity: "word" });
  let words = 0;
  for (const segment of segmenter.segment(text)) {
    if (segment.isWordLike) words += 1;
  }
  return Math.max(1, Math.ceil(words / 200));
}

export const GuideMeta = ({
  category,
  minutes,
  readingTime,
}: {
  category: string;
  minutes: number;
  readingTime: string;
}) => (
  <div className={styles.guideMeta}>
    <span>{category}</span>
    <time dateTime={`PT${minutes}M`}>{readingTime}</time>
  </div>
);

export const GuideBody = ({ article }: { article: Guide }) => (
  <>
    <section className={styles.explanation} aria-labelledby="explanation-title">
      <h2 id="explanation-title" className={styles.sectionTitle}>
        {article.explanation.title}
      </h2>
      <div>
        {article.explanation.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>

    <section aria-labelledby="situations-title">
      <h2 id="situations-title" className={styles.sectionTitle}>
        {article.situations.title}
      </h2>
      <ul className={styles.situations}>
        {article.situations.items.map(({ title, example, action }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{example}</p>
            <p className={styles.situationAction}>
              <IconArrowRight aria-hidden="true" size={18} />
              {action}
            </p>
          </li>
        ))}
      </ul>
    </section>

    <section className={styles.workbench} aria-labelledby="practice-title">
      <div>
        <h2 id="practice-title">{article.practice.title}</h2>
        <p>{article.practice.intro}</p>
      </div>
      <ol className={styles.steps}>
        {article.practice.steps.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  </>
);
