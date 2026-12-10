import { useTranslations } from "next-intl";
import { IconBookmark, IconHeart, IconArrowRight } from "@tabler/icons-react";

import { HobbyCard } from "@/components/HobbyCard";
import { Link } from "@/i18n/navigation";
import type { HobbyCardData } from "@/lib/catalog";

export type LibraryTab = "savedIdeas" | "likedIdeas";

interface ActivityCollectionProps {
  mode: LibraryTab;
  items: HobbyCardData[];
}

export const ActivityCollection = ({
  mode,
  items,
}: ActivityCollectionProps) => {
  const t = useTranslations("ui");
  const isSaved = mode === "savedIdeas";
  return items.length ? (
    <div className="activity-grid" data-testid="library-ideas">
      {items.map((a) => (
        <HobbyCard key={a.id} a={a} action={isSaved ? "bookmark" : "like"} />
      ))}
    </div>
  ) : (
    <div className="empty-state">
      {isSaved ? <IconBookmark /> : <IconHeart />}
      <h2>{t(isSaved ? "profileEmpty" : "likedIdeasEmpty")}</h2>
      <p>{t(isSaved ? "profileHint" : "likedIdeasHint")}</p>
      <Link className="action-button" data-variant="dark" href="/discover">
        {t("start")}
        <IconArrowRight />
      </Link>
    </div>
  );
};
