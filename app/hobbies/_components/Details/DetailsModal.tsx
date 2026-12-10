"use client";

import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Dialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import styles from "./styles.module.css";

interface DetailsModalProps {
  children: ReactNode;
}

const MountModal = createContext<((children: ReactNode) => () => void) | null>(
  null,
);

/** The slot keeps the outgoing content mounted while the route changes underneath it. */
export const DetailsModalContent = ({ children }: DetailsModalProps) => {
  const mount = use(MountModal);

  useLayoutEffect(() => mount?.(children), [children, mount]);

  return null;
};

/**
 * Displays details for an intercepted hobby link. Closing returns to the route that opened it.
 * If an edit removes the opener, focus returns to the selected tab or the Discovery feed.
 */
export const DetailsModal = ({ children }: DetailsModalProps) => {
  const t = useTranslations("ui");
  const router = useRouter();
  const opener = useRef<Element | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [handle] = useState(() => Dialog.createHandle<ReactNode>());
  const content = useRef<DetailsModalProps | null>(null);

  const mount = useCallback(
    (children: ReactNode) => {
      const payload = { children };
      content.current = payload;

      handle.openWithPayload(children);

      // Let the streamed details replace the loading payload without reopening the dialog.
      return () => {
        queueMicrotask(() => {
          if (content.current !== payload) return;
          content.current = null;
          handle.close();
        });
      };
    },
    [handle],
  );

  return (
    <>
      <Dialog.Root
        handle={handle}
        onOpenChange={(open, event) => {
          // Route cleanup also closes the dialog, including on browser Back.
          if (!open && event.reason !== "imperative-action") router.back();
        }}
      >
        {({ payload }) => (
          <Dialog.Portal>
            <Dialog.Backdrop className={styles.backdrop} />
            <Dialog.Popup
              className={styles.dialog}
              aria-label={t("details")}
              initialFocus={() => {
                opener.current = document.activeElement;
                return viewport.current;
              }}
              finalFocus={() =>
                opener.current instanceof HTMLElement &&
                opener.current.isConnected
                  ? opener.current
                  : (document.querySelector<HTMLElement>(
                      '[data-dialog-return][aria-selected="true"], main[data-dialog-return]',
                    ) ?? true)
              }
            >
              <Dialog.Close
                aria-label={t("close")}
                className={`${styles.coverButton} ${styles.dialogClose}`}
              >
                <IconX aria-hidden="true" size={24} className="stroke-2" />
              </Dialog.Close>
              <div
                ref={viewport}
                className={styles.dialogViewport}
                role="region"
                aria-label={t("details")}
                tabIndex={0}
              >
                {payload}
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </Dialog.Root>
      <MountModal value={mount}>{children}</MountModal>
    </>
  );
};
