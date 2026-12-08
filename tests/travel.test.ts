import { describe, it } from "bun:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { travelLandmarks } from "../lib/travel/landmarks";
import {
  countryByCode,
  INITIAL_PASSPORT,
  travelStats,
} from "../lib/travel/model";
import { parseLatestCountry, parseVisits } from "../lib/travel/validation";
import {
  anchorOf,
  countryCodeFromName,
  HOME,
  liveStatus,
  passportSummary,
  stampPages,
} from "../lib/travel/passport";
import { project } from "../lib/travel/projection";
import shapes from "../data/travel-map.json";
import {
  checkPassword,
  createSession,
  validSession,
  sameOrigin,
} from "../lib/travel/auth";

describe("travel data", () => {
  it("counts Dan's 16 unique countries across 3 continents, with France most recent", () => {
    const stats = travelStats(
      INITIAL_PASSPORT.visits,
      INITIAL_PASSPORT.latestCountry,
    );
    assert.equal(stats.visited.length, 16);
    assert.equal(stats.continents, 3);
    assert.equal(stats.latest?.country, "FR");
    assert.ok(INITIAL_PASSPORT.visits.every((visit) => visit.date === ""));
  });
  it("deduplicates repeated countries and uses a manually selected most recent country", () => {
    const visits = [
      { id: "1", country: "FR", date: "2025-01-01", city: "" },
      { id: "2", country: "FR", date: "2025-03-01", city: "Paris" },
      { id: "3", country: "US", date: "2025-04-01", city: "" },
    ];
    assert.equal(travelStats(visits).visited.length, 2);
    assert.equal(travelStats(visits).latest?.country, "US");
    assert.equal(travelStats(visits, "FR").latest?.city, "Paris");
    assert.equal(travelStats([]).latest, null);
  });
  it("rejects malformed dates, invalid countries, duplicate IDs and invalid latest selections", () => {
    const base = { id: "1", country: "FR", date: "", city: "" };
    assert.throws(() => parseVisits([{ ...base, date: "2025-02-30" }]));
    assert.throws(() => parseVisits([{ ...base, date: "2999-01-01" }]));
    assert.throws(() => parseVisits([{ ...base, country: "XX" }]));
    assert.throws(() => parseVisits([base, base]));
    assert.throws(() => parseLatestCountry("US", [base]));
    assert.deepEqual(parseVisits([base]), [base]);
    assert.deepEqual(parseVisits([]), []);
  });
});

describe("map geography", () => {
  it("has a landmark illustration for every selectable map location", () => {
    for (const { code } of shapes) {
      const landmark = travelLandmarks[code];
      assert.ok(landmark?.title, code);
      if (landmark.credit) assert.ok(landmark.credit.source && landmark.credit.license, code);
      assert.ok(
        existsSync(new URL(`../public/travel-landmarks/${code.toLowerCase()}.svg`, import.meta.url)),
        code,
      );
    }
    assert.equal(travelLandmarks.SA?.title, "Kaaba, Mecca");
  });

  it("keeps France and French Guiana separate, including continent totals", () => {
    const france = shapes.find((shape) => shape.code === "FR")!;
    const guiana = shapes.find((shape) => shape.code === "GF")!;
    assert.ok(france?.path);
    assert.ok(guiana?.path);
    const franceCoordinates = [
      ...france.path.matchAll(/([\d.]+),([\d.]+)/g),
    ].map((match) => [Number(match[1]), Number(match[2])]);
    assert.ok(
      franceCoordinates.every(([x, y]) => x! > 300 && y! < 120),
      "France must contain only European map coordinates",
    );
    assert.equal(countryByCode.get("FR")?.continent, "Europe");
    assert.equal(countryByCode.get("GF")?.continent, "South America");
    assert.equal(countryByCode.get("RE")?.continent, "Africa");
    assert.equal(
      new Set(shapes.map((shape) => shape.code)).size,
      shapes.length,
    );
    assert.equal(countryByCode.get("GB")?.name, "United Kingdom");
  });
});

describe("admin sessions", () => {
  it("rejects forged/expired sessions and invalidates cookies when the password changes", () => {
    const previous = process.env.TRAVEL_ADMIN_PASSWORD;
    try {
      process.env.TRAVEL_ADMIN_PASSWORD = "a-test-password-long-enough";
      assert.equal(checkPassword("wrong"), false);
      assert.equal(checkPassword("a-test-password-long-enough"), true);
      const session = createSession();
      assert.equal(validSession(session), true);
      assert.equal(validSession(`${session}x`), false);
      assert.equal(validSession(`1.${session.split(".")[1]}`), false);
      process.env.TRAVEL_ADMIN_PASSWORD = "a-different-password-long-enough";
      assert.equal(validSession(session), false);
      delete process.env.TRAVEL_ADMIN_PASSWORD;
      assert.equal(validSession(session), false);
    } finally {
      if (previous === undefined) delete process.env.TRAVEL_ADMIN_PASSWORD;
      else process.env.TRAVEL_ADMIN_PASSWORD = previous;
    }
  });
  it("requires same-origin requests for writes", () => {
    assert.equal(
      sameOrigin(
        new Request("https://dann.my/api/admin/travel", {
          headers: { origin: "https://dann.my" },
        }),
      ),
      true,
    );
    assert.equal(
      sameOrigin(
        new Request("https://dann.my/api/admin/travel", {
          headers: { origin: "https://elsewhere.test" },
        }),
      ),
      false,
    );
    assert.equal(
      sameOrigin(new Request("https://dann.my/api/admin/travel")),
      false,
    );
  });
});

describe("passport view", () => {
  const summary = passportSummary(INITIAL_PASSPORT.visits, INITIAL_PASSPORT.latestCountry);

  it("puts the latest country first and the most-stamped continent first", () => {
    assert.equal(summary.recent[0], "FR");
    assert.deepEqual(summary.groups.map((group) => [group.continent, group.codes.length]), [
      ["Europe", 11],
      ["Asia", 4],
      ["North America", 1],
    ]);
  });

  it("matches OpenStreetMap country names to codes", () => {
    assert.equal(countryCodeFromName("United Kingdom"), "GB");
    assert.equal(countryCodeFromName("United States of America"), "US");
    assert.equal(countryCodeFromName("Türkiye"), "TR");
    assert.equal(countryCodeFromName("Cote d'Ivoire"), "CI");
    assert.equal(countryCodeFromName("Atlantis"), undefined);
  });

  it("reads the live location as home, already stamped or new, and stale after 12 hours", () => {
    const visited = new Set(summary.visited);
    const now = Date.parse("2026-12-08T12:00:00Z");
    const at = now - 60_000;
    assert.equal(liveStatus({ city: "Leeds", country: "United Kingdom", at }, visited, now)?.status, "home");
    assert.deepEqual(liveStatus({ city: "Leeds", country: "United Kingdom", at }, visited, now)?.point, HOME.point);
    assert.equal(liveStatus({ city: "Lisbon", country: "Portugal", at }, visited, now)?.status, "visited");
    assert.equal(liveStatus({ city: "Tokyo", country: "Japan", at }, visited, now)?.status, "new");
    assert.equal(liveStatus({ city: "Leeds", country: "United Kingdom", at: now - 13 * 3_600_000 }, visited, now)?.stale, true);
    assert.equal(liveStatus({ city: null, country: "Japan", at }, visited, now), null);
  });

  it("pages stamps by continent and adds a live stamp to its continent", () => {
    const pages = stampPages(summary, null);
    assert.deepEqual(pages.map((page) => `${page.continent} ${page.part}/${page.parts}`), [
      "Europe 1/2", "Europe 2/2", "Asia 1/1", "North America 1/1",
    ]);
    assert.equal(pages.flatMap((page) => page.stamps).length, 16);

    const live = liveStatus({ city: "Tokyo", country: "Japan", at: Date.now() }, new Set(summary.visited));
    const withLive = stampPages(summary, live);
    const asia = withLive.find((page) => page.continent === "Asia")!;
    assert.equal(asia.stamps[0]?.live?.status, "new");
    assert.equal(asia.stamps[0]?.code, "JP");
  });

  it("stamps home as a home stamp, skips a live stamp at home, and picks page art", () => {
    const pages = stampPages(summary, null);
    const home = pages.flatMap((page) => page.stamps).find((stamp) => stamp.code === HOME.code);
    assert.equal(home?.home, true);
    assert.equal(home?.detail, HOME.city);
    for (const page of pages) assert.ok(page.art && page.stamps.some((stamp) => stamp.code === page.art));

    const atHome = liveStatus({ city: "Leeds", country: "United Kingdom", at: Date.now() }, new Set(summary.visited));
    assert.equal(stampPages(summary, atHome).flatMap((page) => page.stamps).some((stamp) => stamp.live), false);
  });

  it("projects Leeds next to Great Britain on the map", () => {
    const [x, y] = HOME.point;
    const [gx, gy] = anchorOf("GB")!;
    assert.ok(Math.hypot(x - gx, y - gy) < 6);
    assert.deepEqual(project([0, 0]), [360, 177]);
  });
});
