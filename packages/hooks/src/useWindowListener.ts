import { useEffect } from "react";
import { useLatestRef } from "./useLatestRef";

/** Subscribes to a window event once; the listener may change freely. */
export function useWindowListener<K extends keyof WindowEventMap>(
  eventType: K,
  listener: (event: WindowEventMap[K]) => void,
) {
  const latest = useLatestRef(listener);

  useEffect(() => {
    const route = (event: WindowEventMap[K]) => latest.current(event);
    window.addEventListener(eventType, route);
    return () => window.removeEventListener(eventType, route);
  }, [eventType, latest]);
}
