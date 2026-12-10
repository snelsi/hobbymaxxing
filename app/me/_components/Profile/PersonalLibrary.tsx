"use client";

import { useMemo } from "react";

import type { LibraryCard } from "@/lib/catalog";
import { recommendations, summarizeInterests } from "@/lib/preferences";
import { usePreferences } from "@/lib/usePreferences";

import { InterestSummary } from "./InterestSummary";
import { LibraryTabs } from "./LibraryTabs";
import { Recommendations } from "./Recommendations";

interface PersonalLibraryProps {
  activities: LibraryCard[];
}

export const PersonalLibrary = ({ activities }: PersonalLibraryProps) => {
  const { state, ready } = usePreferences();
  const hasSaved = activities.some(({ id }) => id in state.savedAt);
  const hasLiked = activities.some(({ id }) => state.ratings[id]?.value === 1);
  const defaultTab = hasLiked && !hasSaved ? "likedIdeas" : "savedIdeas";
  const interests = ready ? summarizeInterests(state, activities) : undefined;

  const cards = useMemo(
    () => new Map(activities.map((activity) => [activity.id, activity])),
    [activities],
  );
  const picks = useMemo(() => {
    const localized = (scope: "saved" | "liked") =>
      recommendations(state, activities, scope).flatMap(({ a, reason }) => {
        const card = cards.get(a.id);
        const source = cards.get(reason.sourceId);
        return card && source
          ? [{ a: card, sourceName: source.name, shared: reason.tags }]
          : [];
      });
    return { saved: localized("saved"), liked: localized("liked") };
  }, [state, activities, cards]);

  return (
    <>
      {interests ? <InterestSummary {...interests} /> : null}
      <LibraryTabs
        state={state}
        activities={activities}
        initialTab={ready ? defaultTab : undefined}
        similar={{
          savedIdeas: <Recommendations picks={picks.saved} />,
          likedIdeas: <Recommendations action="like" picks={picks.liked} />,
        }}
        pending={!ready}
      />
    </>
  );
};
