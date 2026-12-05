import {
  AtSign,
  CaseUpper,
  Compass,
  Flag,
  Gauge,
  Hash,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { TypingActivity } from "@myx/typing-core";
import type { DifficultyKey } from "../../activities/activities";

export const ACTIVITY_ICONS: Record<TypingActivity, LucideIcon> = {
  measure: Gauge,
  practice: Target,
  compete: Flag,
  explore: Compass,
};

export const MODIFIER_ICONS: Record<DifficultyKey, LucideIcon> = {
  punctuation: AtSign,
  numbers: Hash,
  uppercase: CaseUpper,
};
