import { toZonedTime } from "date-fns-tz";

const DAY = 24 * 60 * 60 * 1000;

// toZonedTime costs ~10µs per call, which adds up to seconds on large chats.
// Its offset only changes at daylight-saving transitions, so it is computed once
// per UTC day and reused; days that contain a transition fall back to per-call.
const dayOffsets = new Map<string, number | null>();

function getDayOffset(day: number, timezone: string): number | null {
  const key = `${timezone}:${day}`;
  const cached = dayOffsets.get(key);

  if (cached !== undefined) {
    return cached;
  }

  const start = day * DAY;
  const end = start + DAY - 1;
  const startOffset = toZonedTime(new Date(start), timezone).getTime() - start;
  const endOffset = toZonedTime(new Date(end), timezone).getTime() - end;
  const offset = startOffset === endOffset ? startOffset : null;

  dayOffsets.set(key, offset);

  return offset;
}

export function getZonedDate(timestamp: number, timezone: string): Date {
  const offset = getDayOffset(Math.floor(timestamp / DAY), timezone);

  return offset === null
    ? toZonedTime(new Date(timestamp), timezone)
    : new Date(timestamp + offset);
}
