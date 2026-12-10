"use client";

import { use, type ReactNode } from "react";
import { Button } from "@base-ui/react/button";
import {
  IconX,
  IconAdjustmentsHorizontal,
  IconChevronDown,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { CardGridSkeleton, CardRatingsContext } from "@/components/HobbyCard";
import type { HobbyTag } from "@/lib/catalog";
import { usePreferences } from "@/lib/usePreferences";

import { CatalogNavigation } from "./Catalog";
import { CatalogSkeleton } from "./CatalogSkeleton";

import styles from "./styles.module.css";

interface ResultsProps {
  tag?: HobbyTag;
  page: number;
  total: number;
  totalPages: number;
  children: ReactNode;
}

export const Results = ({
  tag,
  page,
  total,
  totalPages,
  children,
}: ResultsProps) => {
  const t = useTranslations("ui");
  const { state } = usePreferences();
  const navigation = use(CatalogNavigation);
  if (!navigation) throw new Error("Results must be rendered inside Catalog");

  const { params, pending, filterCount, clear, setFilter } = navigation;
  const hasMore = page < totalPages;
  const loadingMore = pending && Number(params.get("page")) > page;
  const filtered = filterCount > 0 || !!params.get("q")?.trim();

  // The tag chip updates immediately. Only show cards that match its current value.
  if ((params.get("tag") ?? undefined) !== tag) return <CatalogSkeleton />;

  return (
    <>
      {filtered && (
        <div
          className={styles.resultLine}
          data-testid="catalog-results"
          aria-busy={pending}
        >
          <span role="status">
            {!pending && (
              <>
                {t("results")} <strong>{total}</strong>
              </>
            )}
          </span>
          <Button onClick={clear}>
            <IconX size={15} />
            {t("clear")}
          </Button>
        </div>
      )}

      {total ? (
        <div
          className={`activity-grid aria-busy:opacity-60${filtered ? "" : " mt-4"}`}
          aria-busy={pending}
        >
          <CardRatingsContext value={state.ratings}>
            {children}
          </CardRatingsContext>
        </div>
      ) : pending ? (
        <CardGridSkeleton />
      ) : (
        <div className="empty-state">
          <IconAdjustmentsHorizontal />
          <h2>{t("emptySearch")}</h2>
          <p>{t("emptyHint")}</p>
          <Button className="action-button" data-variant="dark" onClick={clear}>
            {t("clear")}
          </Button>
        </div>
      )}

      {hasMore && loadingMore && <CardGridSkeleton />}

      {hasMore && (
        <div className="text-center">
          <Button
            className="action-button"
            data-variant="light"
            onClick={() => setFilter("page", String(page + 1))}
          >
            {t("more")}
            <IconChevronDown size={16} />
          </Button>
        </div>
      )}
    </>
  );
};
