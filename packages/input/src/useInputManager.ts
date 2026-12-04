import { useWindowListener } from "@myx/hooks";

/** A key press as the apps see it: the parts that matter, no DOM event. */
export interface InputKeyEvent {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  preventDefault: () => void;
}

export interface InputManagerOptions {
  onInputReceive: (event: InputKeyEvent) => void;
}

/** Bare modifier presses never reach the app. */
const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

export function toInputKeyEvent(event: KeyboardEvent): InputKeyEvent | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  return {
    key: event.key,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
    preventDefault: () => event.preventDefault(),
  };
}

/** Routes every window keydown (minus bare modifiers) to one handler. */
export function useInputManager({ onInputReceive }: InputManagerOptions) {
  useWindowListener("keydown", (event) => {
    const input = toInputKeyEvent(event);
    if (input) onInputReceive(input);
  });
}

export default useInputManager;
