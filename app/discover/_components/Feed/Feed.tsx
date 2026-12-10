"use client";

import { useEffect, useRef } from "react";
import { Button } from "@base-ui/react/button";
import { useTranslations } from "next-intl";

import type { DiscoveryCard } from "@/lib/catalog";
import type { HobbyPage } from "@/lib/hobbies/query";
import { Link } from "@/i18n/navigation";
import { HobbyRequestStatus } from "@/components/HobbyRequestStatus";

import { FeedCard } from "./FeedCard";
import { FeedSkeleton } from "./FeedSkeleton";
import { useDiscovery } from "./useDiscovery";

import styles from "./styles.module.css";

interface FeedProps {
  deck: DiscoveryCard[];
  initialPage: HobbyPage;
}

export const Feed = ({ deck, initialPage }: FeedProps) => {
  const t = useTranslations("ui");

  const {
    nextCover,
    activity,
    outgoing,
    exhausted,
    retry,
    panel,
    leaving,
    go,
    back,
    canGoBack,
    ready,
    rating,
    showSwipePreview,
    dismissSwipePreview,
  } = useDiscovery(deck, initialPage);

  const cards = [outgoing, activity?.id !== outgoing?.id ? activity : null];
  const controlFocus = useRef<string | null>(null);
  const endHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const selector = controlFocus.current;
    if (!selector || outgoing || (!exhausted && !activity)) return;
    controlFocus.current = null;
    if (document.activeElement !== document.body) return;
    const button =
      panel.current?.querySelector<HTMLButtonElement>(selector) ??
      panel.current?.querySelector<HTMLButtonElement>(
        '[data-feed-action="skip"]',
      );
    (exhausted ? endHeading.current : button)?.focus({ preventScroll: true });
  }, [activity, canGoBack, exhausted, outgoing, panel]);

  return (
    <main className={styles.feedPage} tabIndex={-1} data-dialog-return>
      <h1 className="sr-only">{t("feedNav")}</h1>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {(activity ?? outgoing)?.name ?? (exhausted ? t("feedExhausted") : "")}
      </div>

      <div className={styles.feedShell}>
        {activity || outgoing ? (
          <div
            className={styles.feedStack}
            data-restoring={ready ? undefined : ""}
            onClickCapture={(event) => {
              const button = (
                event.target as Element
              ).closest<HTMLButtonElement>(
                'button[data-feed-action], button[data-rating]:not([aria-pressed="true"])',
              );
              controlFocus.current = null;
              if (!activity || !button?.matches(":focus-visible")) return;
              const { feedAction, rating } = button.dataset;
              controlFocus.current = feedAction
                ? `[data-feed-action="${feedAction}"]:enabled`
                : `button[data-rating="${rating}"]:enabled`;
            }}
          >
            {cards.map((card) => {
              if (!card) return null;
              const isOutgoing = card === outgoing;
              return (
                <FeedCard
                  key={card.id}
                  activity={card}
                  nextCover={isOutgoing ? undefined : nextCover}
                  panel={!outgoing || isOutgoing ? panel : undefined}
                  leaving={isOutgoing && leaving}
                  inactive={Boolean(outgoing)}
                  ready={ready}
                  go={go}
                  back={back}
                  canGoBack={canGoBack}
                  skip={() => go()}
                  rating={isOutgoing || !outgoing ? rating : undefined}
                  showSwipePreview={!outgoing && showSwipePreview}
                  dismissSwipePreview={dismissSwipePreview}
                />
              );
            })}
          </div>
        ) : exhausted ? (
          <div className="empty-state flex h-full flex-col items-center justify-center text-center">
            <h2 ref={endHeading} tabIndex={-1}>
              {t("feedExhausted")}
            </h2>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {canGoBack ? (
                <Button
                  className="action-button"
                  data-variant="light"
                  onClick={(event) => {
                    if (event.currentTarget.matches(":focus-visible")) {
                      controlFocus.current =
                        '[data-feed-action="back"]:enabled';
                    }
                    back();
                  }}
                >
                  {t("feedBack")}
                </Button>
              ) : null}
              <Link
                className="action-button"
                data-variant="dark"
                href="/catalog"
              >
                {t("catalogNav")}
              </Link>
            </div>
          </div>
        ) : (
          <HobbyRequestStatus retry={retry}>
            <FeedSkeleton />
          </HobbyRequestStatus>
        )}
      </div>
    </main>
  );
};
