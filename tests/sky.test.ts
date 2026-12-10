import { describe, expect, test } from "bun:test";
import { localHour, moonPhase, palette, relativeToReader, sunAt, sunTimes } from "../lib/sky";

const degrees = (radians: number) => (radians * 180) / Math.PI;

describe("the sun over Manchester", () => {
  test("is highest in the south around 1pm on midsummer's day", () => {
    const sun = sunAt(new Date("2026-06-21T12:10:00Z"));
    expect(degrees(sun.altitude)).toBeCloseTo(60, 0);
    expect(Math.abs(degrees(sun.azimuth) - 180)).toBeLessThan(3);
  });

  test("is low even at noon in midwinter", () => {
    expect(degrees(sunAt(new Date("2026-12-21T12:10:00Z")).altitude)).toBeCloseTo(13, 0);
  });

  test("is below the horizon at midnight", () => {
    expect(sunAt(new Date("2026-06-21T23:00:00Z")).altitude).toBeLessThan(0);
  });

  test("rises in the east and sets in the west", () => {
    expect(degrees(sunAt(new Date("2026-03-20T06:30:00Z")).azimuth)).toBeLessThan(100);
    expect(degrees(sunAt(new Date("2026-03-20T18:00:00Z")).azimuth)).toBeGreaterThan(260);
  });

  // Published times: 04:39 and 21:39 BST in June, 08:24 and 15:51 GMT in December.
  test("rises and sets within minutes of the almanac (sampled every 5 min)", () => {
    const june = sunTimes(new Date("2026-06-21T12:00:00Z"));
    expect(Math.abs(june.rise - (4 + 39 / 60))).toBeLessThan(0.15);
    expect(Math.abs(june.set - (21 + 39 / 60))).toBeLessThan(0.15);
    const december = sunTimes(new Date("2026-12-21T12:00:00Z"));
    expect(Math.abs(december.rise - (8 + 24 / 60))).toBeLessThan(0.15);
    expect(Math.abs(december.set - (15 + 51 / 60))).toBeLessThan(0.15);
  });
});

test("local time follows British Summer Time", () => {
  expect(localHour(new Date("2026-07-01T12:00:00Z"))).toBeCloseTo(13, 5);
  expect(localHour(new Date("2026-12-01T12:00:00Z"))).toBeCloseTo(12, 5);
});

test("the moon is full on a known full moon", () => {
  // 24 December 2026, 01:28 UTC
  expect(moonPhase(new Date("2026-12-24T01:28:00Z"))).toBeCloseTo(0.5, 1);
});

test("the palette goes from night to day", () => {
  expect(palette(-30).night).toBe(1);
  expect(palette(45).night).toBe(0);
  expect(palette(-4).night).toBeGreaterThan(palette(1).night);
});

test("says how far Manchester is from the reader", () => {
  const zone = process.env.TZ;
  const winter = new Date("2026-12-10T12:00:00Z");
  try {
    process.env.TZ = "Asia/Tokyo";
    expect(relativeToReader(winter)).toBe("9 hours behind you");
    process.env.TZ = "America/New_York";
    expect(relativeToReader(winter)).toBe("5 hours ahead of you");
    process.env.TZ = "Asia/Kolkata";
    expect(relativeToReader(winter)).toBe("5½ hours behind you");
    process.env.TZ = "Europe/Paris";
    expect(relativeToReader(winter)).toBe("1 hour behind you");
    process.env.TZ = "Europe/London";
    expect(relativeToReader(winter)).toBe("Same time as you");
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
