import {
  IconHome,
  IconCards,
  IconGridDots,
  IconBookmark,
} from "@tabler/icons-react";

export const navigation = [
  { path: "/", key: "homeNav", Icon: IconHome },
  { path: "/discover", key: "feedNav", Icon: IconCards },
  { path: "/catalog", key: "catalogNav", Icon: IconGridDots },
  { path: "/me", key: "meTitle", Icon: IconBookmark },
] as const;
