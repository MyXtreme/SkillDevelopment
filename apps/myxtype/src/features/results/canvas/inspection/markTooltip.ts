const TIP_HALF_WIDTH = 130;
const TIP_ROOM = 140;

export interface TooltipPlacement {
  left: number; // tooltip center, kept inside the container
  top: number; // tooltip anchor
  below: boolean; // no room above the mark
}

interface Box {
  top: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Where a mark's tooltip goes inside its container: centred on the mark,
 * clamped to the container, flipped below when there is no room above.
 */
export function placeTooltip(mark: Box, container: Box): TooltipPlacement {
  const top = mark.top - container.top;
  const bottom = mark.bottom - container.top;
  const below = top < TIP_ROOM && bottom < container.height - TIP_ROOM;
  return {
    left: Math.min(
      Math.max(mark.left + mark.width / 2 - container.left, TIP_HALF_WIDTH),
      container.width - TIP_HALF_WIDTH,
    ),
    top: below ? bottom + 8 : top - 8,
    below,
  };
}
