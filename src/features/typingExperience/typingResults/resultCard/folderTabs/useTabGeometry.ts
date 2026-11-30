import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { DetailTab } from "../resultSyncStore";
import type { TabOutlineInput } from "./tabOutlinePath";

const RADIUS = 8;
const SLIDE_MS = 200;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

function measure(
  card: HTMLElement,
  activeTab: DetailTab,
): TabOutlineInput | null {
  const row = card.querySelector<HTMLElement>("[data-tab-row]");
  const tab = card.querySelector<HTMLElement>(`[data-tab="${activeTab}"]`);
  if (!row || !tab) return null;

  const cardRect = card.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const tabRect = tab.getBoundingClientRect();
  return {
    width: cardRect.width,
    height: cardRect.height,
    baseline: rowRect.bottom - cardRect.top,
    tabTop: tabRect.top - cardRect.top,
    tabLeft: tabRect.left - cardRect.left,
    tabRight: tabRect.right - cardRect.left,
    radius: RADIUS,
    inset: 0.5,
  };
}

/**
 * Measures the card and the pulled tab for the outline. Switching tabs slides
 * the notch to the new tab instead of jumping; the last geometry is kept
 * while closing so the outline can fade out where it was.
 */
export function useTabGeometry(
  cardRef: RefObject<HTMLElement | null>,
  activeTab: DetailTab | null,
) {
  const [geometry, setGeometry] = useState<TabOutlineInput | null>(null);
  const shownRef = useRef<TabOutlineInput | null>(null);
  const wasOpenRef = useRef(false);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || !activeTab) {
      wasOpenRef.current = false;
      return;
    }

    let frame: number | null = null;
    const stopSlide = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };
    const show = (next: TabOutlineInput) => {
      shownRef.current = next;
      setGeometry(next);
    };

    const update = (slide: boolean) => {
      const target = measure(card, activeTab);
      if (!target) return;
      const from = shownRef.current;
      stopSlide();

      if (!slide || !from || prefersReducedMotion()) {
        show(target);
        return;
      }

      const start = performance.now();
      const step = (now: number) => {
        const t = easeOut(Math.min(1, (now - start) / SLIDE_MS));
        show({
          ...target,
          tabLeft: from.tabLeft + (target.tabLeft - from.tabLeft) * t,
          tabRight: from.tabRight + (target.tabRight - from.tabRight) * t,
        });
        frame = t < 1 ? requestAnimationFrame(step) : null;
      };
      frame = requestAnimationFrame(step);
    };

    // Slide only when moving from one open tab to another.
    let slideNext = wasOpenRef.current;
    wasOpenRef.current = true;
    const observer = new ResizeObserver(() => {
      update(slideNext);
      slideNext = false; // later resizes follow instantly
    });
    observer.observe(card);
    const row = card.querySelector("[data-tab-row]");
    if (row) observer.observe(row);

    return () => {
      observer.disconnect();
      stopSlide();
    };
  }, [cardRef, activeTab]);

  return { geometry, open: activeTab !== null && geometry !== null };
}
