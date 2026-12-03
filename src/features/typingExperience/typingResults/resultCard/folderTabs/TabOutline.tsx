import { buildTabOutlinePath, type TabOutlineInput } from "./tabOutlinePath";
import styles from "./folder-tabs.module.css";

interface TabOutlineProps {
  geometry: TabOutlineInput | null;
  open: boolean;
}

/** The accent line that wraps the card and climbs around the pulled tab. */
export function TabOutline({ geometry, open }: TabOutlineProps) {
  if (!geometry) return null;
  return (
    <svg
      className={styles.outline}
      data-open={open}
      width={geometry.width}
      height={geometry.height}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      aria-hidden="true"
    >
      <path d={buildTabOutlinePath(geometry)} pathLength={1} />
    </svg>
  );
}
