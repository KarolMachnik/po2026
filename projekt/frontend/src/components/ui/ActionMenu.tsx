"use client";

import { Popover } from "@heroui/react";
import { Check } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";

export interface MenuAction {
  key: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  hint?: ReactNode;
  onSelect?: () => void;
  danger?: boolean;
  selected?: boolean;
  disabled?: boolean;
  keepOpen?: boolean;
}

export function ActionMenu({
  trigger,
  items,
  header,
  placement = "bottom end",
  width = 232,
  offset = 10,
}: {
  trigger: ReactNode;
  items: MenuAction[];
  header?: ReactNode;
  placement?: string;
  width?: number;
  offset?: number;
}) {
  const [open, setOpen] = useState(false);
  const checkable = items.some((item) => item.selected !== undefined);

  return (
    <Popover isOpen={open} onOpenChange={setOpen}>
      <Popover.Trigger>{trigger}</Popover.Trigger>
      <Popover.Content placement={placement as ComponentProps<typeof Popover.Content>["placement"]} offset={offset} style={{ width }}>
        <Popover.Dialog className="p-1.5">
          {header && <div className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{header}</div>}
          <div className="flex flex-col gap-0.5">
            {items.map((item) => (
              <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                aria-pressed={item.selected}
                onClick={() => {
                  item.onSelect?.();
                  if (!item.keepOpen) setOpen(false);
                }}
                className={`menu-item ${item.danger ? "menu-item--danger" : ""} ${item.selected ? "menu-item--on" : ""}`}
              >
                {checkable ? (
                  <span className="menu-item__check">{item.selected && <Check className="size-3.5" />}</span>
                ) : (
                  item.icon && <span className="menu-item__icon">{item.icon}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.label}</span>
                  {item.description && <span className="block truncate text-[11px] text-muted">{item.description}</span>}
                </span>
                {item.hint && <span className="shrink-0 text-[11px] text-muted">{item.hint}</span>}
              </button>
            ))}
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
