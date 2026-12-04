/**
 * Lucide's scroll-text, rebuilt so its parts can move separately for the
 * "unroll" hover motion (styles/icon-motion.css): the paper, two lines, and
 * a hidden third line. The "lucide" class keeps the global stroke token.
 */
export function ScrollTextIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="lucide lucide-scroll-text"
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
      <g className="icon-scroll-paper">
        <path d="M19 17V5a2 2 0 0 0-2-2H4" />
        <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />
      </g>
      <path className="icon-scroll-line" data-line="1" d="M15 8h-5" />
      <path className="icon-scroll-line" data-line="2" d="M15 12h-5" />
      <path className="icon-scroll-line" data-line="3" d="M15 13h-5" />
    </svg>
  );
}
