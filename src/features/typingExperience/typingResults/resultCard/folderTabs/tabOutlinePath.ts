export interface TabOutlineInput {
  width: number; // card box = svg size
  height: number;
  baseline: number; // y of the tab row's bottom: the card's top edge
  tabTop: number; // y of the active tab's top
  tabLeft: number;
  tabRight: number;
  radius: number;
  inset: number; // 0.5 puts a 1px stroke on the pixel grid
}

const n = (value: number) => Math.round(value * 100) / 100;

/**
 * One closed outline around the card and its pulled tab, clockwise from the
 * bottom-left corner: up the left side, along the card's top edge, up and
 * around the tab (concave corners at its base, convex at its top), down, on
 * along the top edge, down the right side and back along the bottom.
 *
 * A tab within two radii of a side edge merges with that side: the side runs
 * straight up into the tab and the concave corner is dropped.
 */
export function buildTabOutlinePath(input: TabOutlineInput): string {
  const { width, height, baseline, tabTop, inset } = input;
  const x0 = inset;
  const x1 = width - inset;
  const yb = height - inset;
  const top = Math.max(tabTop, inset);
  const tabLeft = Math.max(input.tabLeft, x0);
  const tabRight = Math.min(input.tabRight, x1);

  const r = Math.max(
    0,
    Math.min(
      input.radius,
      (tabRight - tabLeft) / 2,
      (baseline - top) / 2,
      (yb - baseline) / 2,
    ),
  );

  const mergeLeft = tabLeft - x0 < 2 * r;
  const mergeRight = x1 - tabRight < 2 * r;
  const arc = (sweep: 0 | 1, x: number, y: number) =>
    `A ${n(r)} ${n(r)} 0 0 ${sweep} ${n(x)} ${n(y)}`;

  const d: string[] = [`M ${n(x0)} ${n(yb - r)}`];

  if (mergeLeft) {
    // Left side straight up into the tab.
    d.push(`V ${n(top + r)}`, arc(1, x0 + r, top));
  } else {
    d.push(
      `V ${n(baseline + r)}`,
      arc(1, x0 + r, baseline),
      `H ${n(tabLeft - r)}`,
      arc(0, tabLeft, baseline - r),
      `V ${n(top + r)}`,
      arc(1, tabLeft + r, top),
    );
  }

  if (mergeRight) {
    d.push(`H ${n(x1 - r)}`, arc(1, x1, top + r));
  } else {
    d.push(
      `H ${n(tabRight - r)}`,
      arc(1, tabRight, top + r),
      `V ${n(baseline - r)}`,
      arc(0, tabRight + r, baseline),
      `H ${n(x1 - r)}`,
      arc(1, x1, baseline + r),
    );
  }

  d.push(
    `V ${n(yb - r)}`,
    arc(1, x1 - r, yb),
    `H ${n(x0 + r)}`,
    arc(1, x0, yb - r),
    "Z",
  );
  return d.join(" ");
}
