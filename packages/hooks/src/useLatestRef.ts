import { useLayoutEffect, useRef } from "react";

/**
 * A ref that always holds the latest value, for callbacks that must not be
 * re-created (window listeners, timers) yet still read fresh props.
 */
export function useLatestRef<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}
