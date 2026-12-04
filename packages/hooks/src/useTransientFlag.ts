import { useEffect, useRef, useState } from "react";

/** A flag that turns itself off after `durationMs` (notices, toasts). */
export function useTransientFlag(durationMs: number) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const trigger = () => {
    clearTimeout(timer.current);
    setOn(true);
    timer.current = setTimeout(() => setOn(false), durationMs);
  };

  return [on, trigger] as const;
}
