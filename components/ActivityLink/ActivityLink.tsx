"use client";

import { createContext, useContext, type ComponentProps } from "react";

import { Link } from "@/i18n/navigation";
import { hobbyHref, type ActivityId } from "@/lib/catalog";

type DeferActivityLink = (id: ActivityId) => void;

export const ActivityNavigation = createContext<DeferActivityLink | undefined>(
  undefined,
);

interface ActivityLinkProps extends Pick<
  ComponentProps<"a">,
  "children" | "className" | "aria-label" | "draggable"
> {
  activityId: ActivityId;
}

export const ActivityLink = ({ activityId, ...props }: ActivityLinkProps) => {
  const deferNavigation = useContext(ActivityNavigation);

  return (
    <Link
      {...props}
      href={hobbyHref(activityId)}
      scroll={false}
      prefetch={false}
      onNavigate={(event) => {
        if (deferNavigation) {
          event.preventDefault();
          deferNavigation(activityId);
        }
      }}
    />
  );
};
