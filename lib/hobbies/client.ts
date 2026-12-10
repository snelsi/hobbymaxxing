"use client";

import { queryOptions } from "@tanstack/react-query";

import type { ActivityId, Locale } from "@/lib/catalog";

import type { HobbyPage, HobbyQuery } from "./query";

const hobbyStaleTime = 5 * 60 * 1000;

async function fetchHobbies(
  query: HobbyQuery,
  signal: AbortSignal,
): Promise<HobbyPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }

  const response = await fetch(`/api/hobbies?${params}`, { signal });
  if (!response.ok)
    throw new Error(`Hobby request failed (${response.status})`);
  return response.json();
}

export function hobbyQueryOptions(query: HobbyQuery) {
  return queryOptions({
    queryKey: ["hobbies", query] as const,
    staleTime: hobbyStaleTime,
    queryFn: ({ signal }) => fetchHobbies(query, signal),
  });
}

export function hobbyByIdQueryOptions(lang: Locale, id: ActivityId) {
  return queryOptions({
    queryKey: ["hobbies", "detail", lang, id] as const,
    staleTime: hobbyStaleTime,
    queryFn: async ({ signal }) => {
      const { items } = await fetchHobbies({ lang, ids: [id] }, signal);
      return items.find((item) => item.id === id) ?? null;
    },
  });
}
