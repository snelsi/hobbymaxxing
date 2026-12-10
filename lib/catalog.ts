import type records from "../generated/hobbies/catalog.json";
import type ui from "../data/ui.json";
import type tags from "../content/tags.json";
import type mediaIndex from "../generated/hobbies/media.json";

export type Locale = keyof typeof ui;

export type Label = keyof typeof ui.en;

export type TranslateUI = (
  key: Label,
  values?: Record<string, string | number>,
) => string;

type Copy = {
  name: string;
  description: string;
  step: string;
  kit: string;
  sessionCostNote?: string;
};

export type Dictionary = Record<string, Copy>;

export type ActivityId = keyof typeof mediaIndex;

export type HobbyTag = keyof typeof tags.en;

export type Activity = Omit<
  (typeof records)[number],
  "id" | "tags" | "family"
> & {
  id: ActivityId;
  tags: HobbyTag[];
  family?: string;
};

export const languages: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  zh: "简体中文",
  ja: "日本語",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
};

export type Hobby = Activity & Copy;
export type HobbyCardData = Pick<
  Hobby,
  | "id"
  | "categories"
  | "kind"
  | "usual"
  | "budget"
  | "places"
  | "formats"
  | "cover"
  | "name"
  | "description"
>;

export type RecommendationCandidate = Pick<Activity, "id" | "tags" | "family">;
export type LibraryCard = HobbyCardData & RecommendationCandidate;
export type DiscoveryCard = RecommendationCandidate &
  Pick<Activity, "cover" | "categories">;

export const hobbyHref = (id: ActivityId) => `/hobbies/${id}` as const;

export const featuredIds: ActivityId[] = [
  "linocut",
  "birdwatching",
  "sourdough",
  "watercolor",
];

export const categories = [
  "craft",
  "nature",
  "food",
  "art",
  "move",
  "sports",
  "music",
  "games",
  "tech",
  "collect",
  "social",
  "photo",
] as const;

export const ratingLabels = {
  [-1]: "interestNo",
  0: "interestUnsure",
  1: "interestYes",
} as const;

export const places = ["home", "outdoors", "studio", "community"] as const;
export const formats = ["solo", "group", "guided"] as const;
export const activityKinds = ["hobby", "oneOff"] as const;

export const categoryLabel = (t: TranslateUI, key: string) => t(key as Label);

export const formatMoney = (amount: number, t: TranslateUI) =>
  amount === 0 ? t("free") : t("price", { amount });
