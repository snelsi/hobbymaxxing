import {
  IconArchive,
  IconBallBasketball,
  IconCamera,
  IconCpu,
  IconDeviceGamepad2,
  IconLeaf,
  IconMusic,
  IconNeedleThread,
  IconPalette,
  IconRun,
  IconToolsKitchen2,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react";

import type { categories } from "@/lib/catalog";

// Follow the hue of the chip backgrounds in app/styles.css.
export const categoryChips = [
  ["collect", IconArchive],
  ["food", IconToolsKitchen2],
  ["games", IconDeviceGamepad2],
  ["craft", IconNeedleThread],
  ["nature", IconLeaf],
  ["move", IconRun],
  ["sports", IconBallBasketball],
  ["tech", IconCpu],
  ["music", IconMusic],
  ["photo", IconCamera],
  ["art", IconPalette],
  ["social", IconUsers],
] as const satisfies readonly (readonly [
  (typeof categories)[number],
  TablerIcon,
])[];
