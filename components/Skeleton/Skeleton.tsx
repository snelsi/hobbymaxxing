import type { ReactNode } from "react";

import { useTranslations } from "next-intl";

interface SkeletonProps {
  children: ReactNode;
  className?: string;
}

/** Announce loading once and keep the decorative shapes out of the accessibility tree. */
export const Skeleton = ({ children, className = "" }: SkeletonProps) => {
  const t = useTranslations("ui");
  return (
    <div role="status" data-skeleton="">
      <span className="sr-only">{t("loading")}</span>
      <div
        aria-hidden="true"
        className={`motion-safe:animate-pulse ${className}`}
      >
        {children}
      </div>
    </div>
  );
};

interface SkeletonBlockProps {
  className: string;
}

export const SkeletonBlock = ({ className }: SkeletonBlockProps) => (
  <div className={`rounded bg-soft ${className}`} />
);
