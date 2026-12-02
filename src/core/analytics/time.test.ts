import { toZonedTime } from "date-fns-tz";
import { describe, expect, it } from "vitest";
import { getZonedDate } from "./time";

const SEVEN_MINUTES = 7 * 60 * 1000;
const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

function expectSameAsDateFnsTz(timezone: string, around: string) {
  const center = Date.parse(around);

  for (
    let timestamp = center - TWO_DAYS;
    timestamp <= center + TWO_DAYS;
    timestamp += SEVEN_MINUTES
  ) {
    expect(getZonedDate(timestamp, timezone).getTime(), new Date(timestamp).toISOString()).toBe(
      toZonedTime(new Date(timestamp), timezone).getTime()
    );
  }
}

describe("getZonedDate", () => {
  it("matches date-fns-tz across a spring daylight saving change", () => {
    expectSameAsDateFnsTz("Europe/Kyiv", "2025-03-30T01:00:00Z");
  });

  it("matches date-fns-tz across an autumn daylight saving change", () => {
    expectSameAsDateFnsTz("America/New_York", "2025-11-02T06:00:00Z");
  });

  it("matches date-fns-tz for a quarter-hour offset", () => {
    expectSameAsDateFnsTz("Asia/Kathmandu", "2025-06-15T12:00:00Z");
  });
});
