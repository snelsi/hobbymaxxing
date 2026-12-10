import type { TablerIcon } from "@tabler/icons-react";

import {
  activityOptionIcons,
  budgetIcons,
  DurationIcon,
} from "@/lib/activity-icons";
import {
  activityKinds,
  categoryLabel,
  formatMoney,
  formats,
  places,
  type TranslateUI,
} from "@/lib/catalog";

export const filterNames = [
  "place",
  "format",
  "duration",
  "budget",
  "kind",
] as const;

export function options(
  key: (typeof filterNames)[number],
  t: TranslateUI,
): { value: string; label: string; icon: TablerIcon }[] {
  if (key === "budget")
    return [
      { value: "0", label: t("free"), icon: budgetIcons.free },
      ...["10", "25", "50", "100"].map((value) => ({
        value,
        label: t("upto", { value: formatMoney(Number(value), t) }),
        icon: budgetIcons.paid,
      })),
    ];
  if (key === "duration")
    return ["15", "30", "60", "120"].map((value) => ({
      value,
      label: t("upto", { value: t("minutes", { count: Number(value) }) }),
      icon: DurationIcon,
    }));
  const values = {
    place: places,
    format: formats,
    kind: activityKinds,
  }[key];

  return values.map((value) => ({
    value,
    label: categoryLabel(t, value),
    icon: activityOptionIcons[value],
  }));
}
