import { useEffect, useEffectEvent, useRef, useState } from "react";

import { Button } from "@base-ui/react/button";
import { Input } from "@base-ui/react/input";
import { IconSearch, IconX } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import styles from "./styles.module.css";

interface SearchBoxProps {
  value: string;
  onChange: (value: string, mode?: "immediate" | "composing") => void;
}

export const SearchBox = ({ value, onChange }: SearchBoxProps) => {
  const t = useTranslations("ui");
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const [draft, setDraft] = useState<string>();
  const text = draft ?? value;
  const restoreInput = useEffectEvent(() => {
    const element = input.current;
    if (!element) return;
    if (document.activeElement === element) setDraft(element.value);
    if (element.value !== value) onChange(element.value);
  });
  // The server-rendered field can receive text before React attaches the input handler.
  useEffect(() => {
    restoreInput();
  }, []);

  function change(text: string, mode?: "immediate" | "composing") {
    setDraft((draft) => (draft === undefined ? undefined : text));
    onChange(text, mode);
  }

  return (
    <div className="relative">
      <label className={styles.searchbox}>
        <IconSearch aria-hidden="true" />
        <Input
          ref={input}
          aria-label={t("search")}
          placeholder={t("search")}
          value={text}
          onFocus={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => setDraft(undefined)}
          onChange={(e) =>
            change(e.target.value, composing.current ? "composing" : undefined)
          }
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            change(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !composing.current &&
              !e.nativeEvent.isComposing
            ) {
              onChange(e.currentTarget.value, "immediate");
            }
          }}
        />
      </label>
      {text && (
        <Button
          className={styles.clearSearch}
          aria-label={t("clearSearch")}
          tabIndex={value ? undefined : -1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            input.current?.focus();
            change("", "immediate");
          }}
        >
          <IconX size={17} />
        </Button>
      )}
    </div>
  );
};
