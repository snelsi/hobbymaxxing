import type messages from "../data/ui.json";
import type tags from "../content/tags.json";
import type { Locale as HobbyLocale } from "../lib/catalog";

declare module "next-intl" {
  interface AppConfig {
    Locale: HobbyLocale;
    Messages: { ui: typeof messages.en; tags: typeof tags.en };
  }
}
