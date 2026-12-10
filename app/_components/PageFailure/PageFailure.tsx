import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/lib/catalog";

import copy from "./copy.json";
import { JellyArt } from "./JellyArt";
import styles from "./styles.module.css";

interface PageFailureProps {
  locale: Locale;
  retry?: () => void;
}

export const PageFailure = ({ locale, retry }: PageFailureProps) => {
  const text = copy[locale];

  return (
    <main className={`page-wrap ${styles.page}`}>
      <div
        className={`${styles.layout} ${retry ? styles.error : styles.missing}`}
      >
        <div className={styles.copy}>
          <header className="page-heading">
            <span className={styles.code}>{retry ? "500" : "404"}</span>
            <h1>{retry ? text.errorTitle : text.notFoundTitle}</h1>
            {retry ? (
              <p>{text.errorDescription}</p>
            ) : (
              <p>
                {text.notFoundDescription}
                <br />
                {text.notFoundSuggestion}
              </p>
            )}
          </header>
          <div className={styles.actions}>
            {retry && (
              <button
                type="button"
                className="action-button"
                data-variant="dark"
                onClick={retry}
              >
                {text.retry}
              </button>
            )}
            <Link
              href={getPathname({ href: "/catalog", locale })}
              className="action-button"
              data-variant={retry ? "light" : "dark"}
            >
              {text.catalog}
              <IconArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>

        <JellyArt
          src={
            retry ? "/error-media/repair-cat.webp" : "/error-media/map-cat.webp"
          }
          description={retry ? text.errorArt : text.notFoundArt}
          label={text.jellyAction}
          gentle={Boolean(retry)}
        />
      </div>
    </main>
  );
};
