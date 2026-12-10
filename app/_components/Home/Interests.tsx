import { useTranslations } from "next-intl";
import { IconGridDots } from "@tabler/icons-react";

import { categoryChips } from "@/components/CategoryChip/categoryChips";
import chipStyles from "@/components/CategoryChip/styles.module.css";
import { Link } from "@/i18n/navigation";

import styles from "./styles.module.css";

const homeCategoryChips = categoryChips.filter(([key]) => key !== "photo");

export const Interests = () => {
  const t = useTranslations("ui");

  return (
    <section
      aria-labelledby="home-interests-heading"
      className={styles.interests}
    >
      <header className="section-heading">
        <h2 id="home-interests-heading">{t("mood")}</h2>
      </header>
      <div className={styles.chips}>
        {homeCategoryChips.map(([key, Icon]) => (
          <Link
            key={key}
            href={"/catalog?category=" + key}
            className={chipStyles.chip}
            data-interest={key}
          >
            <Icon aria-hidden="true" />
            {t(key)}
          </Link>
        ))}
        <Link href="/catalog" className={chipStyles.chip}>
          <IconGridDots aria-hidden="true" />
          {t("allCats")}
        </Link>
      </div>
    </section>
  );
};
