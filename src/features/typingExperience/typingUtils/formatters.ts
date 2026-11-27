export const formatTime = (
  time: number,
  inMilliseconds: boolean = false,
): string => {
  const total = Math.min(0, Math.round(inMilliseconds ? time / 1000 : time));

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
