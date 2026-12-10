import { Button } from "@base-ui/react/button";
import { Collapsible } from "@base-ui/react/collapsible";
import {
  IconAdjustmentsHorizontal,
  IconFilterOff,
  IconX,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { categoryChips } from "@/components/CategoryChip/categoryChips";
import chipStyles from "@/components/CategoryChip/styles.module.css";
import { Select } from "@/components/Select";
import { hobbyTagSchema } from "@/lib/hobbies/params";

import { filterNames, options } from "./filterOptions";
import { SearchBox } from "./SearchBox";

import styles from "./styles.module.css";

interface FilterPanelProps {
  params: URLSearchParams;
  searchValue: string;
  setSearch: (value: string, mode?: "immediate" | "composing") => void;
  setFilter: (key: string, ...values: string[]) => void;
  selectCategory: (key: string, multiple: boolean) => void;
  filterCount: number;
}

export const FilterPanel = ({
  params,
  searchValue,
  setSearch,
  setFilter,
  selectCategory,
  filterCount,
}: FilterPanelProps) => {
  const t = useTranslations("ui");
  const tagLabel = useTranslations("tags");
  const tag = hobbyTagSchema.safeParse(params.get("tag")).data;
  const selectedCategories = params.getAll("category");
  const moreFilterCount = filterCount - Number(selectedCategories.length > 0);

  return (
    <Collapsible.Root render={<section />} className={styles.filterPanel}>
      <div className={styles.searchRow}>
        <SearchBox value={searchValue} onChange={setSearch} />
        <Collapsible.Trigger className={styles.filterToggle}>
          <IconAdjustmentsHorizontal size={18} />
          {t("filters")}
          {moreFilterCount > 0 && <strong>{moreFilterCount}</strong>}
        </Collapsible.Trigger>
      </div>
      <Collapsible.Panel
        id="catalog-filters"
        keepMounted
        hidden={false}
        className={styles.filters}
      >
        {filterNames.map((k) => (
          <div key={k} className="min-w-0">
            <Select
              label={t(k)}
              triggerClassName={styles.filterSelect}
              items={[
                { value: "", label: t("all"), icon: IconFilterOff },
                ...options(k, t),
              ]}
              value={params.get(k) || ""}
              clear={{
                label: t("clearFilter", { name: t(k) }),
                onClear: () => setFilter(k, ""),
              }}
              onValueChange={(value) => setFilter(k, value)}
            />
          </div>
        ))}
      </Collapsible.Panel>
      <div
        role="group"
        aria-label={t("category")}
        className="col-span-full flex min-w-0 gap-2 overflow-x-auto whitespace-nowrap max-md:mt-3"
      >
        {categoryChips.map(([key, Icon]) => {
          const selected = selectedCategories.includes(key);

          return (
            <Button
              key={key}
              type="button"
              className={`${chipStyles.chip} touch-manipulation focus-visible:-outline-offset-3`}
              data-interest={key}
              aria-pressed={selected}
              onClick={(event) =>
                selectCategory(key, event.ctrlKey || event.shiftKey)
              }
            >
              <Icon aria-hidden="true" />
              <span className={styles.categoryLabel}>
                {t(key)}
                <span className={styles.categoryRemove} aria-hidden="true">
                  <IconX />
                </span>
              </span>
            </Button>
          );
        })}
      </div>
      {tag && (
        <Button
          type="button"
          className="col-span-full inline-flex min-h-8 w-fit items-center gap-1.5 rounded-full bg-soft px-3 text-sm text-forest transition-colors hover:bg-leaf-hover max-md:mt-3"
          aria-label={t("clearFilter", { name: tagLabel(tag) })}
          onClick={() => setFilter("tag", "")}
        >
          {tagLabel(tag)}
          <IconX size={14} aria-hidden="true" />
        </Button>
      )}
    </Collapsible.Root>
  );
};
