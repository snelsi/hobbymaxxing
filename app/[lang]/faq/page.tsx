import { IconChevronDown } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";
import { FAQJsonLd } from "next-seo";

import { pageMetadata } from "@/lib/seo";

import content from "@/app/faq/_content.json";
import sources from "@/app/faq/_sources.json";

import styles from "@/app/faq/styles.module.css";

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ui")]);
  const copy = content[locale];

  return pageMetadata({
    path: "/faq",
    title: copy.title,
    description: copy.description,
    locale,
    preview: { id: "wheel-pottery", alt: t("seoHomeImage") },
  });
}

const Page = async () => {
  const locale = await getLocale();
  const copy = content[locale];
  const groups = [
    { id: "choose", ...copy.choose },
    { id: "start", ...copy.start },
    { id: "routine", ...copy.routine },
    { id: "return", ...copy.return },
  ];
  const questions = groups.flatMap(({ questions }) =>
    questions.map(({ question, answer }) => ({ question, answer })),
  );

  return (
    <main className="page-wrap page-inner max-w-5xl">
      <header className="page-heading">
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
      </header>

      <nav className={styles.topics} aria-label={copy.topicsLabel}>
        <ul>
          {groups.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
          <li>
            <a href="#tips">{copy.tips.title}</a>
          </li>
        </ul>
      </nav>

      <div className={styles.layout}>
        <div className="grid gap-8">
          {groups.map(({ id, title, questions }) => (
            <section key={id} id={id} aria-labelledby={`${id}-heading`}>
              <h2 id={`${id}-heading`}>{title}</h2>
              <div className={styles.accordion}>
                {questions.map(({ question, answer, references }) => (
                  <details key={question} name={`faq-${id}`}>
                    <summary>
                      <span>{question}</span>
                      <IconChevronDown aria-hidden="true" size={18} />
                    </summary>
                    <div className={styles.answer}>
                      <p>{answer}</p>
                      <ul aria-label={copy.sourcesLabel}>
                        {references.map((id) => {
                          const source = sources[id as keyof typeof sources];

                          return (
                            <li key={id}>
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener"
                              >
                                {source.name}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside id="tips" className={styles.tips} aria-labelledby="tips-heading">
          <h2 id="tips-heading">{copy.tips.title}</h2>
          <ul>
            {copy.tips.items.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <FAQJsonLd questions={questions} />
    </main>
  );
};

export default Page;
