/**
 * Lucide's whole-word, rebuilt so the letters and their baseline can move
 * separately for the "hop" hover motion (styles/icon-motion.css). The
 * "lucide" class keeps the global stroke token.
 */
export function WholeWordIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="lucide lucide-whole-word"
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
      <g className="icon-word-letters">
        <circle cx="7" cy="12" r="3" />
        <path d="M10 9v6" />
        <circle cx="17" cy="12" r="3" />
        <path d="M14 7v8" />
      </g>
      <path
        className="icon-word-line"
        d="M22 17v1c0 .5-.5 1-1 1H3c-.5 0-1-.5-1-1v-1"
      />
    </svg>
  );
}
