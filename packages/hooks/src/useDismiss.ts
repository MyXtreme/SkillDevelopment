import { useEffect, type RefObject } from "react";
import { useLatestRef } from "./useLatestRef";

/**
 * While `active`, a pointer press anywhere outside `ref` calls `onDismiss`
 * (menus, popovers, selections).
 */
export function useDismiss(
  ref: RefObject<Element | null>,
  active: boolean,
  onDismiss: () => void,
) {
  const latest = useLatestRef(onDismiss);

  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) latest.current();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [active, ref, latest]);
}
