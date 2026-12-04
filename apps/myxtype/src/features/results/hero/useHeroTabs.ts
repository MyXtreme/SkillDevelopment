import { useRef, type KeyboardEvent } from "react";
import { rovingIndex } from "@myx/hooks";
import type { TypingAnalysis } from "@myx/typing-core";
import { useResultActions, useResultSync } from "../state/hooks";
import { HERO_TAB_IDS, HERO_TABS } from "./heroTabs";

/**
 * The headline numbers as canvas tabs: which one is selected, and roving
 * focus (arrows, Home, End) that moves and selects in one step.
 */
export function useHeroTabs(results: TypingAnalysis) {
  const view = useResultSync((state) => state.view);
  const { setView } = useResultActions();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const tabs = HERO_TABS.map((tab, index) => ({
    view: tab.view,
    id: HERO_TAB_IDS[tab.view],
    label: tab.label,
    title: tab.title,
    ...tab.value(results),
    selected: tab.view === view,
    ref: (element: HTMLButtonElement | null) => {
      buttons.current[index] = element;
    },
    onSelect: () => setView(tab.view),
  }));

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const current = HERO_TABS.findIndex((tab) => tab.view === view);
    const next = rovingIndex(event.key, current, HERO_TABS.length, {
      orientation: "both",
    });
    if (next === null) return;
    event.preventDefault();
    setView(HERO_TABS[next].view);
    buttons.current[next]?.focus();
  };

  return { tabs, onKeyDown };
}
