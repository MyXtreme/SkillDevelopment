/**
 * Lucide's clock-2 (two o'clock), rebuilt so the minute hand can move on its
 * own for the "tick" hover motion (styles/icon-motion.css). The "lucide"
 * class keeps the global stroke token.
 */
export function ClockIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="lucide lucide-clock"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 12l4-2" />
      <path className="icon-clock-minute" d="M12 12V6" />
    </svg>
  );
}
