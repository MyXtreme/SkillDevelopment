import { useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useDismiss } from "@myx/hooks";
import { layoutStackedBar, type BarSegment } from "./stackedBarLayout";

interface StackedBarOptions {
  slots: number;
  segments: readonly BarSegment[];
  /** Changes when the data changes subject; clears the selection. */
  mode: string;
  onSelect: (key: string | null) => void;
}

/**
 * The bar's selection (scoped to the current mode), its legend tooltip
 * (shown while hovered or focused), and every way to clear the selection:
 * click it again, Escape, or a click elsewhere.
 */
export function useStackedBar({ slots, segments, mode, onSelect }: StackedBarOptions) {
  const rootRef = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [selection, setSelection] = useState<{ mode: string; key: string } | null>(
    null,
  );
  const selectedKey = selection?.mode === mode ? selection.key : null;

  const select = (key: string | null) => {
    setSelection(key === null ? null : { mode, key });
    onSelect(key);
  };

  useDismiss(rootRef, selectedKey !== null, () => select(null));

  const layout = layoutStackedBar(segments, slots, selectedKey);

  return {
    ...layout,
    hasSelection: selectedKey !== null,
    tipOpen: hovered && !layout.empty,
    toggle: (key: string) => select(key === selectedKey ? null : key),
    rootProps: {
      ref: rootRef,
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => setHovered(false),
      onFocus: () => setHovered(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHovered(false);
        }
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape" && selectedKey !== null) {
          event.stopPropagation();
          select(null);
        }
      },
    },
  };
}
