import type { Hobby, Locale } from "@/lib/catalog";

export const catalogPageSize = 24;
export const discoveryPageSize = 12;
export const maxPageSize = 100;

export type { HobbyQuery } from "./params";

export type HobbyPage = {
  items: Hobby[];
  lang: Locale;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
