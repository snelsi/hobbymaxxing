import {
  startTransition,
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
} from "react";

import { useDebouncedCallback } from "@mantine/hooks";
import { useSearchParams } from "next/navigation";

import { usePathname, useRouter } from "@/i18n/navigation";
import { hobbyHref, type ActivityId } from "@/lib/catalog";

import { catalogFilters } from "@/lib/hobbies/params";

import { filterNames } from "./filterOptions";

const catalogHref = (params: URLSearchParams) =>
  params.size ? `/catalog?${params}` : "/catalog";

/**
 * Applies filters immediately while the router replaces the catalog URL.
 * A detail link clicked during that transition waits so Back returns to the filtered list.
 */
export function useCatalogNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const urlQuery = useSearchParams().toString();

  // An intercepted detail route changes the URL while this catalog stays mounted behind it.
  const [query, setQuery] = useState(urlQuery);
  if (pathname === "/catalog" && urlQuery !== query) setQuery(urlQuery);

  const searchParams = useMemo(() => {
    const params = new URLSearchParams(query);
    const filters = catalogFilters(params);
    for (const [key, value] of Object.entries(filters)) {
      if (value === undefined) params.delete(key);
    }
    if (
      filters.category &&
      params.getAll("category").length !== filters.category.length
    ) {
      params.delete("category");
      for (const category of filters.category)
        params.append("category", category);
    }
    return params;
  }, [query]);

  const [params, setParams] = useOptimistic<URLSearchParams>(searchParams);
  const [draft, setDraft] = useState<string>();
  const pendingParams = useRef<URLSearchParams | null>(null);

  const queuedLink = useRef<{
    id: ActivityId;
    baseHref: string;
  } | null>(null);

  const baseHref = catalogHref(params);

  const committedHref = catalogHref(searchParams);

  useEffect(() => {
    if (
      pendingParams.current &&
      catalogHref(pendingParams.current) === committedHref
    ) {
      pendingParams.current = null;
    }
    const queued = queuedLink.current;
    if (!queued || baseHref !== committedHref) return;

    queuedLink.current = null;
    // The queued click belongs to the filter selection visible at the time of the click.
    if (queued.baseHref === committedHref) {
      router.push(hobbyHref(queued.id), { scroll: false });
    }
  }, [baseHref, committedHref, router]);

  function replaceFilters(next: URLSearchParams) {
    const href = catalogHref(next);
    pendingParams.current = href === committedHref ? null : next;
    queuedLink.current = null;
    startTransition(() => {
      setDraft(undefined);
      setParams(next);
      router.replace(href, { scroll: false });
    });
  }

  function nextSearch(value: string | undefined) {
    const next = new URLSearchParams(pendingParams.current ?? params);
    if (value !== undefined && value !== (next.get("q") ?? "")) {
      next.delete("page");
      if (value) next.set("q", value);
      else next.delete("q");
    }
    return next;
  }

  const submitSearch = useDebouncedCallback((value: string) => {
    replaceFilters(nextSearch(value));
  }, 200);

  function setSearch(value: string, mode?: "immediate" | "composing") {
    setDraft(value);
    if (mode === "composing") submitSearch.cancel();
    else if (!value || mode === "immediate") {
      submitSearch.cancel();
      replaceFilters(nextSearch(value));
    } else submitSearch(value);
  }

  function setFilter(
    key: string,
    value?: string,
    ...additionalValues: string[]
  ) {
    submitSearch.cancel();
    const next = nextSearch(draft);
    if (key !== "page") next.delete("page");
    if (value) {
      next.set(key, value);
      for (const additionalValue of additionalValues) {
        next.append(key, additionalValue);
      }
    } else next.delete(key);

    replaceFilters(next);
  }

  function selectCategory(category: string, multiple: boolean) {
    const selected = (pendingParams.current ?? params).getAll("category");
    if (!multiple) {
      const alreadySelected = selected.length === 1 && selected[0] === category;
      setFilter("category", alreadySelected ? undefined : category);
      return;
    }
    setFilter(
      "category",
      ...(selected.includes(category)
        ? selected.filter((item) => item !== category)
        : [...selected, category]),
    );
  }

  const clear = () => {
    submitSearch.cancel();
    replaceFilters(new URLSearchParams());
  };

  const searchValue = draft ?? params.get("q") ?? "";
  const draftPending = draft !== undefined && draft !== (params.get("q") ?? "");
  const deferNavigation =
    baseHref !== committedHref || draftPending
      ? (id: ActivityId) => {
          if (draftPending) {
            const next = nextSearch(draft);
            submitSearch.cancel();
            replaceFilters(next);
            queuedLink.current = { id, baseHref: catalogHref(next) };
          } else {
            queuedLink.current = { id, baseHref };
          }
        }
      : undefined;

  const filterCount = ["category", ...filterNames, "tag"].filter((key) =>
    params.get(key),
  ).length;
  return {
    params,
    searchValue,
    setSearch,
    setFilter,
    selectCategory,
    clear,
    deferNavigation,
    filterCount,
    pending: baseHref !== committedHref,
  };
}
