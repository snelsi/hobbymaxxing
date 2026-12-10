import { Fragment } from "react";

import { useTranslations } from "next-intl";

import { categoryLabel, type Activity } from "@/lib/catalog";

import styles from "./styles.module.css";

interface CategoryProps {
  a: Pick<Activity, "categories" | "kind">;
}

const separator = <span data-category-separator>{" · "}</span>;

export const Category = ({ a }: CategoryProps) => {
  const t = useTranslations("ui");

  return (
    <span className={styles.category}>
      {a.categories.map((category, index) => (
        <Fragment key={category}>
          {index > 0 && separator}
          {categoryLabel(t, category)}
        </Fragment>
      ))}
      {a.kind === "oneOff" && (
        <>
          {separator}
          {t("oneOff")}
        </>
      )}
    </span>
  );
};
