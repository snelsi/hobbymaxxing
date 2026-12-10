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
  const restoreInput = useEffectEvent(() => {
    const text = input.current?.value;
    if (text !== undefined && text !== value) onChange(text, "immediate");
  });
  // The server-rendered field can receive text before React attaches the input handler.
  useEffect(() => {
    restoreInput();
  }, []);
  // Browsers can match :focus-visible on text inputs after a pointer click.
  const [pointerFocus, setPointerFocus] = useState(false);

  return (
    <div
      className="relative"
      onPointerDownCapture={() => setPointerFocus(true)}
      onPointerCancelCapture={() => setPointerFocus(false)}
      onKeyDownCapture={(event) => {
        if (event.key === "Tab") setPointerFocus(false);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPointerFocus(false);
      }}
    >
      <label
        className={styles.searchbox}
        data-pointer-focus={pointerFocus || undefined}
      >
        <IconSearch aria-hidden="true" />
        <Input
          ref={input}
          aria-label={t("search")}
          placeholder={t("search")}
          value={value}
          onChange={(e) =>
            onChange(
              e.target.value,
              composing.current ? "composing" : undefined,
            )
          }
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            onChange(e.currentTarget.value);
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
      {value && (
        <Button
          className={styles.clearSearch}
          aria-label={t("clearSearch")}
          onClick={(event) => {
            setPointerFocus(event.detail !== 0);
            input.current?.focus();
            onChange("", "immediate");
          }}
        >
          <IconX size={17} />
        </Button>
      )}
    </div>
  );
};
