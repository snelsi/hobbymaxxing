"use client";

import { useRef, type ReactNode } from "react";

import { Button } from "@base-ui/react/button";
import { Select as BaseSelect } from "@base-ui/react/select";
import {
  IconCheck,
  IconChevronDown,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react";

import styles from "./styles.module.css";

interface SelectProps<Value extends string> {
  label: string;
  items: { value: Value; label: string; icon?: TablerIcon }[];
  value: Value;
  onValueChange: (value: Value) => void;
  triggerClassName: string;
  hideLabel?: boolean;
  disabled?: boolean;
  clear?: { label: string; onClear: () => void };
  children?: ReactNode;
}

export const Select = <Value extends string>({
  label,
  items,
  value,
  onValueChange,
  triggerClassName,
  hideLabel,
  disabled,
  clear,
  children,
}: SelectProps<Value>) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const canClear = Boolean(clear && value);
  const trigger = (
    <BaseSelect.Trigger
      ref={triggerRef}
      className={triggerClassName}
      data-value={value}
      data-clearable={canClear}
    >
      {children ?? <BaseSelect.Value className="truncate" />}
      {!canClear && (
        <BaseSelect.Icon className={styles.chevron}>
          <IconChevronDown size={14} />
        </BaseSelect.Icon>
      )}
    </BaseSelect.Trigger>
  );

  return (
    <BaseSelect.Root
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
    >
      <BaseSelect.Label className={hideLabel ? "sr-only" : styles.label}>
        {label}
      </BaseSelect.Label>
      {clear ? (
        <div className={styles.field}>
          {trigger}
          {canClear && (
            <Button
              className={styles.clear}
              disabled={disabled}
              aria-label={clear.label}
              title={clear.label}
              onClick={() => {
                triggerRef.current?.focus();
                clear.onClear();
              }}
            >
              <IconX size={15} aria-hidden="true" />
            </Button>
          )}
        </div>
      ) : (
        trigger
      )}

      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className={styles.positioner}
          align="start"
          alignItemWithTrigger={false}
          sideOffset={4}
        >
          <BaseSelect.Popup className={styles.popup}>
            <BaseSelect.List className={styles.list}>
              {items.map(({ value, label, icon: Icon }) => (
                <BaseSelect.Item
                  key={value}
                  value={value}
                  className={styles.item}
                >
                  <span className={styles.itemLabel}>
                    {Icon && <Icon aria-hidden="true" />}
                    <BaseSelect.ItemText>{label}</BaseSelect.ItemText>
                  </span>
                  <BaseSelect.ItemIndicator>
                    <IconCheck size={16} />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
};
