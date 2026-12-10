"use client";

import { createContext, type ReactNode } from "react";

import { ActivityNavigation } from "@/components/ActivityLink";

import { FilterPanel } from "./FilterPanel";
import { useCatalogNavigation } from "./useCatalogNavigation";

export const CatalogNavigation = createContext<ReturnType<
  typeof useCatalogNavigation
> | null>(null);

interface CatalogProps {
  children: ReactNode;
}

export const Catalog = ({ children }: CatalogProps) => {
  const navigation = useCatalogNavigation();

  return (
    <ActivityNavigation value={navigation.deferNavigation}>
      <FilterPanel
        params={navigation.params}
        searchValue={navigation.searchValue}
        setSearch={navigation.setSearch}
        setFilter={navigation.setFilter}
        selectCategory={navigation.selectCategory}
        filterCount={navigation.filterCount}
      />
      <CatalogNavigation value={navigation}>{children}</CatalogNavigation>
    </ActivityNavigation>
  );
};
