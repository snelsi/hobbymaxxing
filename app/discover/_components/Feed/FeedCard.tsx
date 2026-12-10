import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";

import { Collapsible } from "@base-ui/react/collapsible";
import {
  IconArrowBackUp,
  IconChevronDown,
  IconChevronRightPipe,
  IconHandFinger,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { ActivityLink } from "@/components/ActivityLink";

import { Bookmark } from "@/components/HobbyCard";
import { RatingBar } from "@/components/RatingBar";
import type { Hobby } from "@/lib/catalog";
import type { Rating } from "@/lib/stored-preferences";

import { ActivitySummary } from "./ActivitySummary";
import { FeedPhoto } from "./FeedPhoto";

import styles from "./styles.module.css";

const dragThreshold = 8;
const upHighlightThreshold = 28;

const dragLimit = (size: number) => Math.min(size * 0.28, 112);

const dragScale = (horizontal: number, vertical: number) => {
  const axialDistance = Math.hypot(horizontal, vertical);
  // Diagonal movement uses more of the shared travel limit.
  const diagonal = (horizontal * vertical) / (axialDistance || 1);
  const distance = Math.hypot(axialDistance, 4 * diagonal);
  const freeTravel = 0.6;
  const overshoot = distance - freeTravel;
  if (overshoot <= 0) return 1;

  const remaining = 1 - freeTravel;
  return (
    (freeTravel + (remaining * overshoot) / (remaining + overshoot)) / distance
  );
};

const hasContentBelow = (viewport: HTMLDivElement) =>
  viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 1;

const updateScrollState = (viewport: HTMLDivElement) => {
  viewport.toggleAttribute(
    "data-overflow",
    viewport.scrollHeight - viewport.clientHeight > 1,
  );
  viewport.toggleAttribute("data-scroll-end", !hasContentBelow(viewport));
  viewport.toggleAttribute("data-scrolled", viewport.scrollTop > 1);
};

interface FeedCardProps {
  activity: Hobby;
  nextCover?: string;
  panel?: RefObject<HTMLDivElement | null>;
  leaving: boolean;
  inactive: boolean;
  ready: boolean;
  go: (value: Rating | null) => boolean;
  back: () => void;
  canGoBack: boolean;
  skip: () => void;
  rating?: Rating;
  showSwipePreview: boolean;
  dismissSwipePreview: () => void;
}

export const FeedCard = ({
  activity,
  nextCover,
  panel,
  leaving,
  inactive,
  ready,
  go,
  back,
  canGoBack,
  skip,
  rating,
  showSwipePreview,
  dismissSwipePreview,
}: FeedCardProps) => {
  const t = useTranslations("ui");
  const scroll = useRef<HTMLDivElement>(null);
  const instructions = useRef<HTMLDivElement>(null);
  const overviewScroll = useRef(0);
  const start = useRef<{
    pointerId: number;
    x: number;
    y: number;
    limitX: number;
    limitY: number;
    canSwipeUp: boolean;
  } | null>(null);

  useEffect(() => {
    const viewport = scroll.current;
    const surface = viewport?.firstElementChild;
    if (!viewport || !surface) return;

    updateScrollState(viewport);
    const observer = new ResizeObserver(() => updateScrollState(viewport));
    observer.observe(viewport);
    observer.observe(surface);

    return () => observer.disconnect();
  }, []);

  function reset(pointerId: number, keepPosition = false) {
    if (start.current?.pointerId !== pointerId) return;
    start.current = null;
    const el = panel?.current;
    el?.removeAttribute("data-dragging");
    if (keepPosition) return;
    el?.style.removeProperty("--shift");
    el?.style.removeProperty("--lift");
    el?.style.removeProperty("--spin");
    el?.style.removeProperty("--swipe-progress");
  }

  function scrollOnArrow(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const viewport = scroll.current;
    if (!viewport || viewport.scrollHeight <= viewport.clientHeight) return;
    event.preventDefault();
    viewport.scrollBy(0, event.key === "ArrowDown" ? 40 : -40);
  }

  function revealInstructions(
    section: HTMLDivElement,
    behavior: ScrollBehavior,
  ) {
    const viewport = scroll.current;
    if (!viewport || !section.hasAttribute("data-open")) return;
    const bounds = viewport.getBoundingClientRect();
    const panelBounds = section.getBoundingClientRect();
    if (panelBounds.bottom > bounds.bottom) {
      viewport.scrollBy({
        top: Math.min(
          panelBounds.bottom - bounds.bottom,
          panelBounds.top - bounds.top,
        ),
        behavior,
      });
    }
  }

  return (
    <div
      className={styles.feedCard}
      data-leaving={leaving}
      data-swipe-preview={showSwipePreview || undefined}
      inert={inactive}
      ref={panel}
      data-id={activity.id}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) dismissSwipePreview();
      }}
      onClickCapture={dismissSwipePreview}
      onPointerDown={(e) => {
        const target = e.target as Element;
        const viewport = scroll.current;
        if (
          !e.isPrimary ||
          e.button !== 0 ||
          !ready ||
          leaving ||
          !viewport ||
          !target.closest(`.${styles.feedSurface}`) ||
          target.closest("button")
        )
          return;
        dismissSwipePreview();
        start.current = {
          pointerId: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          limitX: dragLimit(e.currentTarget.clientWidth),
          limitY: dragLimit(e.currentTarget.clientHeight),
          canSwipeUp: !hasContentBelow(viewport),
        };
      }}
      onPointerMove={(e) => {
        const drag = start.current;
        if (drag?.pointerId !== e.pointerId || leaving) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          // Keep the link as the click target until the pointer starts a drag.
          if (Math.max(Math.abs(dx), Math.abs(dy)) < dragThreshold) return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const horizontal = Math.abs(dx) >= Math.abs(dy);
        const lift = drag.canSwipeUp ? Math.min(0, dy) : 0;
        const { dataset, style } = e.currentTarget;
        let direction = "";
        if (horizontal && Math.abs(dx) >= dragThreshold)
          direction = dx < 0 ? "left" : "right";
        else if (!horizontal && lift <= -upHighlightThreshold) direction = "up";
        if (dataset.dragging !== direction) dataset.dragging = direction;
        const dragX = dx / Math.max(1, drag.limitX);
        const dragY = lift / Math.max(1, drag.limitY);
        const scale = dragScale(dragX, dragY);
        const displayedShift = dx * scale;
        const displayedLift = lift * scale;
        style.setProperty("--shift", `${displayedShift}px`);
        style.setProperty("--lift", `${displayedLift}px`);
        style.setProperty("--spin", `${displayedShift / 22}deg`);
        style.setProperty(
          "--swipe-progress",
          String(Math.min(1, horizontal ? Math.abs(dragX) : -dragY)),
        );
      }}
      onPointerUp={(e) => {
        const drag = start.current;
        if (drag?.pointerId !== e.pointerId) return;
        if (leaving) {
          reset(e.pointerId);
          return;
        }

        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        let accepted = false;
        if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy))
          accepted = go(dx < 0 ? -1 : 1);
        else if (drag.canSwipeUp && dy < -90 && Math.abs(dy) > Math.abs(dx))
          accepted = go(0);
        reset(e.pointerId, accepted);
      }}
      onPointerCancel={(e) => reset(e.pointerId)}
      onLostPointerCapture={(e) => {
        if (e.target === e.currentTarget) reset(e.pointerId);
      }}
    >
      <FeedPhoto cover={activity.cover} nextCover={nextCover} />
      <Collapsible.Root
        className={styles.feedFrame}
        onOpenChange={(open) => {
          const viewport = scroll.current;
          if (!viewport) return;
          const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          const behavior = reducedMotion ? "instant" : "smooth";
          if (!open) {
            viewport.scrollTo({ top: overviewScroll.current, behavior });
            return;
          }
          overviewScroll.current = viewport.scrollTop;
          if (reducedMotion)
            requestAnimationFrame(() => {
              if (instructions.current)
                revealInstructions(instructions.current, "instant");
            });
        }}
      >
        <div className={styles.feedActions}>
          {ready && canGoBack && (
            <button type="button" data-feed-action="back" onClick={back}>
              <IconArrowBackUp aria-hidden="true" size={18} />
              <span className={styles.feedActionLabel}>{t("feedBack")}</span>
            </button>
          )}
          <div className={styles.feedActionsEnd}>
            <Bookmark id={activity.id} />
            <button
              type="button"
              data-feed-action="skip"
              disabled={!ready}
              onClick={skip}
            >
              <span className={styles.feedActionLabel}>{t("feedSkip")}</span>
              <IconChevronRightPipe aria-hidden="true" size={18} />
            </button>
          </div>
        </div>
        <div
          className={styles.feedScroll}
          data-feed-scroll
          role="region"
          aria-label={activity.name}
          tabIndex={0}
          ref={scroll}
          onScroll={(event) => updateScrollState(event.currentTarget)}
          onKeyDown={scrollOnArrow}
        >
          <div className={styles.feedSurface}>
            <ActivityLink
              className={styles.feedLink}
              activityId={activity.id}
              aria-label={activity.name}
              draggable={false}
            >
              <div className={styles.feedHero} data-testid="swipe-image">
                {showSwipePreview && (
                  <div
                    className={styles.swipePreview}
                    aria-hidden="true"
                    data-testid="swipe-preview"
                  >
                    <IconHandFinger size={25} />
                  </div>
                )}
              </div>
              <ActivitySummary activity={activity} />
            </ActivityLink>
            <Collapsible.Panel
              className={styles.feedInstructions}
              ref={instructions}
              onTransitionEnd={(event) => {
                if (
                  event.target === event.currentTarget &&
                  event.propertyName === "height"
                )
                  revealInstructions(event.currentTarget, "smooth");
              }}
            >
              <div className={styles.feedCopy}>
                <h3>{t("first")}</h3>
                <p>{activity.step}</p>
                <h3>{t("kit")}</h3>
                <p>{activity.kit}</p>
              </div>
            </Collapsible.Panel>
          </div>
        </div>
        <div className={styles.feedBottom}>
          <Collapsible.Trigger
            className={styles.feedToggle}
            onKeyDown={scrollOnArrow}
          >
            {t("details")}
            <IconChevronDown aria-hidden="true" />
          </Collapsible.Trigger>
          <RatingBar
            compact
            className={styles.feedRatings}
            onRate={go}
            disabled={!ready}
            value={rating}
          />
        </div>
      </Collapsible.Root>
    </div>
  );
};
