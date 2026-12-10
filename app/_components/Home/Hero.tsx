import { useTranslations } from "next-intl";
import Image from "next/image";
import { IconCards, IconGridDots } from "@tabler/icons-react";

import { Link } from "@/i18n/navigation";

import heroImage from "./hero.webp";
import styles from "./styles.module.css";

export const Hero = () => {
  const t = useTranslations("ui");

  return (
    <section className={styles.hero}>
      <Image
        className={styles.heroPhoto}
        src={heroImage}
        alt=""
        sizes="(width < 47.5rem) calc(100vw - 2rem), min(calc(100vw - 3rem), 96rem)"
        preload
      />
      <div className={styles.heroShade} />
      <div className={styles.heroContent}>
        <h1>{t("heroTitle")}</h1>
        <p>{t("heroCopy")}</p>
        <div className={styles.heroActions}>
          <Link
            href="/discover"
            className="action-button"
            data-variant="primary"
          >
            <IconCards aria-hidden="true" />
            {t("start")}
          </Link>
          <Link
            href="/catalog"
            className="action-button"
            data-variant="outline"
          >
            <IconGridDots aria-hidden="true" />
            {t("browse")}
          </Link>
        </div>
      </div>
    </section>
  );
};
