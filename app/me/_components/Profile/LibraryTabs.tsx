import { useState, type ReactNode } from "react";

import { Tabs } from "@base-ui/react/tabs";
import { useTranslations } from "next-intl";

import type { Preferences } from "@/lib/stored-preferences";
import type { HobbyCardData } from "@/lib/catalog";
import { CardGridSkeleton } from "@/components/HobbyCard";

import { ActivityCollection, type LibraryTab } from "./ActivityCollection";

import styles from "./styles.module.css";

interface LibraryTabsProps {
  activities: HobbyCardData[];
  state: Preferences;
  initialTab?: LibraryTab;
  similar: Record<LibraryTab, ReactNode>;
  pending: boolean;
}

export const LibraryTabs = ({
  activities,
  state,
  initialTab,
  similar,
  pending,
}: LibraryTabsProps) => {
  const t = useTranslations("ui");
  const [activeTab, setActiveTab] = useState(initialTab);
  if (activeTab === undefined && initialTab !== undefined) {
    setActiveTab(initialTab);
  }

  const collections = [
    {
      mode: "savedIdeas",
      items: activities
        .filter(({ id }) => id in state.savedAt)
        .sort((a, b) => state.savedAt[b.id] - state.savedAt[a.id]),
    },
    {
      mode: "likedIdeas",
      items: activities
        .filter(({ id }) => state.ratings[id]?.value === 1)
        .sort((a, b) => state.ratings[b.id].at - state.ratings[a.id].at),
    },
  ] as const;

  return (
    <Tabs.Root
      value={activeTab ?? "savedIdeas"}
      onValueChange={(value) => {
        if (value === "savedIdeas" || value === "likedIdeas")
          setActiveTab(value);
      }}
    >
      <Tabs.List
        activateOnFocus
        aria-label={t("meTitle")}
        className={styles.tabs}
        data-testid="profile-tabs"
      >
        {collections.map(({ mode, items }) => (
          <Tabs.Tab value={mode} key={mode} data-dialog-return>
            {t(mode)} {!pending && <span>{items.length}</span>}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {collections.map(({ mode, items }) => (
        <Tabs.Panel key={mode} value={mode}>
          {pending ? (
            <CardGridSkeleton />
          ) : (
            <>
              <ActivityCollection mode={mode} items={items} />
              {similar[mode]}
            </>
          )}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
};
