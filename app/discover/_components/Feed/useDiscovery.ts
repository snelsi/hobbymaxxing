import { useState, useRef, useEffect, useCallback, useMemo } from "react";

import { useLocalStorage } from "@mantine/hooks";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname } from "@/i18n/navigation";
import { featuredIds, type DiscoveryCard, type Hobby } from "@/lib/catalog";
import { hobbyByIdQueryOptions, hobbyQueryOptions } from "@/lib/hobbies/client";
import type { HobbyPage } from "@/lib/hobbies/query";
import {
  advance,
  discoveryChoices,
  nextDiscoveryChoice,
  rewind,
} from "@/lib/preferences";
import { usePreferences } from "@/lib/usePreferences";
import type { Rating } from "@/lib/stored-preferences";

const exitDuration = 260;

/** Saves the next cursor immediately and keeps the outgoing card visible through its exit animation. */
export const useDiscovery = (deck: DiscoveryCard[], initialPage: HobbyPage) => {
  // An intercepted hobby route keeps this feed mounted behind the modal.
  const active = usePathname() === "/discover";
  const { state, update, ready } = usePreferences();
  const [outgoing, setOutgoing] = useState<Hobby | null>(null);
  const [swipePreviewDismissed, setSwipePreviewDismissed] =
    useLocalStorage<boolean>({ key: "hobby-maxxing.swipe-preview" });
  const showSwipePreview = active && ready && !swipePreviewDismissed;
  const dismissSwipePreview = useCallback(() => {
    if (showSwipePreview) setSwipePreviewDismissed(true);
  }, [showSwipePreview, setSwipePreviewDismissed]);

  const choices = useMemo(
    () => discoveryChoices(deck, state.ratings),
    [deck, state.ratings],
  );
  const current = choices.find(({ id }) => id === state.cursor) ?? choices[0];
  const id = current?.id;
  const exhausted = ready && !current;
  // API pages follow the public deck, regardless of which cards are eligible here.
  const sourceIndex = current ? deck.indexOf(current) : 0;
  const { lang, pageSize } = initialPage;
  const page = Math.floor(sourceIndex / pageSize) + 1;
  const next = useMemo(
    () => (id ? nextDiscoveryChoice(state, deck, choices, id).next : undefined),
    [state, deck, choices, id],
  );
  const nextPage = next ? Math.floor(deck.indexOf(next) / pageSize) + 1 : page;
  const queryClient = useQueryClient();
  const query = useQuery({
    ...hobbyQueryOptions({ lang, page, pageSize, order: "discovery" }),
    initialData: page === 1 ? initialPage : undefined,
    enabled: Boolean(id),
  });
  const pageActivity = query.data?.items.find((item) => item.id === id);
  // A cached page can come from a different catalog revision.
  const byId = useQuery({
    ...hobbyByIdQueryOptions(lang, id ?? featuredIds[0]),
    enabled: Boolean(id) && query.isSuccess && !pageActivity,
  });
  const activity = id ? (pageActivity ?? byId.data) : undefined;
  const retry = !id
    ? undefined
    : byId.isError
      ? byId.refetch
      : byId.data === null
        ? () => window.location.reload()
        : query.isError
          ? query.refetch
          : undefined;

  useEffect(() => {
    if (!active || !ready || !activity || nextPage === page || nextPage === 1)
      return;
    void queryClient.prefetchQuery(
      hobbyQueryOptions({ lang, page: nextPage, pageSize, order: "discovery" }),
    );
  }, [active, activity, lang, nextPage, page, pageSize, queryClient, ready]);

  const panel = useRef<HTMLDivElement>(null);
  const leaving =
    outgoing !== null && (exhausted || Boolean(activity || retry));

  const busy = useRef(false);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(
      () => {
        setOutgoing(null);
        busy.current = false;
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : exitDuration,
    );
    return () => clearTimeout(timer);
  }, [leaving]);

  const go = useCallback(
    (value?: Rating | null) => {
      if (value === null || !activity || !ready || !active || busy.current)
        return false;

      busy.current = true;
      dismissSwipePreview();
      setOutgoing(activity);
      update((s) => advance(s, activity.id, deck, value));
      const el = panel.current;
      const direction = Math.sign(value ?? 0);

      el?.style.setProperty("--exit-duration", `${exitDuration}ms`);
      el?.style.setProperty("--exit-x", `${direction * 100}%`);
      el?.style.setProperty("--exit-y", direction === 0 ? "-45%" : "0px");
      el?.style.setProperty("--exit-spin", `${direction * 7}deg`);
      return true;
    },
    [activity, deck, ready, active, update, dismissSwipePreview],
  );

  const canGoBack = useMemo(() => rewind(state, deck) !== state, [state, deck]);
  const back = () => {
    if (
      (!activity && !exhausted) ||
      !ready ||
      !active ||
      busy.current ||
      !canGoBack
    )
      return;
    dismissSwipePreview();
    update((s) => rewind(s, deck));
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !active ||
        e.defaultPrevented ||
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !["ArrowLeft", "ArrowRight", "ArrowDown"].includes(e.key)
      )
        return;
      if (!(e.target instanceof Element)) return;
      if (
        e.target.closest(
          'input, textarea, [role="combobox"], [role="listbox"], [role="dialog"]',
        )
      )
        return;
      if (
        go(e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : undefined)
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", key);

    return () => window.removeEventListener("keydown", key);
  }, [active, go]);

  return {
    nextCover: ready ? next?.cover : undefined,
    activity,
    outgoing,
    exhausted,
    retry,
    panel,
    leaving,
    go,
    back,
    canGoBack,
    ready,
    rating: outgoing ? state.ratings[outgoing.id]?.value : undefined,
    showSwipePreview,
    dismissSwipePreview,
  };
};
