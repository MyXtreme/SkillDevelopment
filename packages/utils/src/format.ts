export const formatTime = (time: number): string => {
  const total = Math.max(0, Math.round(time));

  if (total < 60) return `${total}s`;

  const seconds = Math.floor(total % 60);
  const rest = Math.floor(total / 60);

  if (total < 3600) return `${rest}m${seconds}s`;

  const minutes = Math.floor(rest % 60);
  const hours = Math.floor(rest / 60);
  return `${hours}h${minutes}m${seconds}s`;
};

export const formatClock = (
  time: number,
  withHours: boolean = false,
  inMilliseconds: boolean = false,
): string => {
  if (inMilliseconds) time = Math.round(time / 1000);

  const seconds = Math.floor(time % 60).toString();
  const rest = Math.floor(time / 60);

  if (time < 3600)
    return `${rest.toString().padStart(2, "0")}:${seconds.padStart(2, "0")}`;

  const minutes = Math.floor(rest % 60).toString();
  const hours = Math.floor(rest / 60).toString();

  if (withHours)
    return `${hours}:${minutes.padStart(2, "0")}:${seconds.padStart(2, "0")}`;

  return `${rest.toString().padStart(2, "0")}:${seconds.padStart(2, "0")}`;
};

export const formatToStringIfEmptyFill = (
  value: number | undefined,
  placeholder: string = "-",
) => (value === undefined ? placeholder : String(Math.round(value)));

export const formatWhole = (value: number) => String(Math.round(value));

export const formatSeconds = (milliseconds: number) =>
  `${Math.round(milliseconds / 1000)}s`;

/** A 0..1 share as a whole percent: 0.237 → "24%". */
export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

/** Like formatPercent, but a non-zero share under 1% reads "<1%". */
export const formatShare = (share: number) =>
  share > 0 && share < 0.01 ? "<1%" : formatPercent(share);

/** A value already on a 0..100 scale: 93.4 → "93%". */
export const formatPercentOf100 = (value: number) => `${Math.round(value)}%`;

/** Milliseconds as seconds with tenths: 1530 → "1.5s". */
export const formatTenths = (milliseconds: number) =>
  `${(milliseconds / 1000).toFixed(1)}s`;

/** Tenths under 10 seconds, whole seconds from there: 12400 → "12s". */
export const formatDuration = (milliseconds: number) =>
  milliseconds < 10000
    ? formatTenths(milliseconds)
    : `${Math.round(milliseconds / 1000)}s`;
