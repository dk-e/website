import { describe, expect, test } from "bun:test";
import { METROS, metroAt } from "../lib/location/metros";
import { countryCodeFromName } from "../lib/travel/passport";

describe("metroAt", () => {
  test("central Manchester is Manchester, not Salford", () => {
    expect(metroAt({ latitude: 53.4668, longitude: -2.2339 })?.city).toBe("Manchester"); // Oxford Road
    expect(metroAt({ latitude: 53.4875, longitude: -2.2901 })?.city).toBe("Manchester"); // Salford Quays
  });

  test("snaps big cities and leaves elsewhere to the lookup", () => {
    expect(metroAt({ latitude: 51.5, longitude: -0.2 })?.city).toBe("London");
    expect(metroAt({ latitude: 13.73, longitude: 100.56 })?.city).toBe("Bangkok");
    expect(metroAt({ latitude: 52.2, longitude: 0.12 })).toBeNull(); // Cambridge
  });

  test("every metro's country maps to a passport country", () => {
    for (const { country } of METROS) expect(countryCodeFromName(country)).toBeDefined();
  });
});
