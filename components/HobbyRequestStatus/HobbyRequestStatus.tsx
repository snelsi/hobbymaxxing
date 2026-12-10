import type { ReactNode } from "react";

import { Button } from "@base-ui/react/button";
import { useTranslations } from "next-intl";

interface HobbyRequestStatusProps {
  retry?: () => void;
  children: ReactNode;
}

export const HobbyRequestStatus = ({
  retry,
  children,
}: HobbyRequestStatusProps) => {
  const t = useTranslations("ui");
  if (!retry) return children;

  return (
    <div role="status" className="py-4">
      {t("detailError")}{" "}
      <Button className="action-button" data-variant="light" onClick={retry}>
        {t("retry")}
      </Button>
    </div>
  );
};
