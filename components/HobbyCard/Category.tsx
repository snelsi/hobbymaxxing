import { Fragment } from "react";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { categoryLabel, type Activity } from "@/lib/catalog";

import styles from "./styles.module.css";

interface CategoryProps {
  a: Pick<Activity, "categories" | "kind">;
  linked?: boolean;
}

const separator = <span data-category-separator>{" · "}</span>;

export const Category = ({ a, linked = false }: CategoryProps) => {
  const t = useTranslations("ui");

  return (
    <span className={styles.category}>
      {a.categories.map((category, index) => {
        const label = categoryLabel(t, category);
        return (
          <Fragment key={category}>
            {index > 0 && separator}
            {linked ? (
              <Link
                href={{ pathname: "/catalog", query: { category } }}
                prefetch={false}
                className={styles.categoryLink}
              >
                {label}
              </Link>
            ) : (
              label
            )}
          </Fragment>
        );
      })}
      {a.kind === "oneOff" && (
        <>
          {separator}
          {t("oneOff")}
        </>
      )}
    </span>
  );
};
