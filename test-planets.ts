/**
 * Quick verification script to test planetary positions
 * for 1968-03-10 12:30 CET (11:30 UTC), Postojna
 *
 * Expected (from user's reference):
 *   Mercury: Aquarius 22°34'  → longitude ~322.57°
 *   Jupiter: Leo 28°28'      → longitude ~148.47°
 *   Mars: Aries 16°57'       → longitude ~16.95°
 */

import { AccurateAstroCalcService } from "./src/horoscope/accurate-astro-calc.service.js";

async function test() {
  console.log("=== PLANET POSITION VERIFICATION ===");
  console.log("Date: 1968-03-10, Time: 12:30 CET (11:30 UTC), Postojna\n");

  const result = await AccurateAstroCalcService.calculateNatalChart(
    "1968-03-10",
    "12:30",
    "Postojna",
    { latitude: 45.7752847, longitude: 14.2139937 },
    "Europe/Ljubljana",
  );

  console.log("\n=== ALL PLANET POSITIONS ===");
  for (const p of result.planetaryPositions) {
    console.log(
      `${p.planet.padEnd(10)} → ${p.sign.padEnd(12)} ${p.degree.toFixed(2)}°  (lng: ${p.longitude.toFixed(2)}°) ${p.retrograde ? "R" : ""}`,
    );
  }

  console.log("\n=== EXPECTED vs ACTUAL ===");
  const expected: Record<string, { sign: string; degree: number }> = {
    Mercury: { sign: "Aquarius", degree: 22.57 },
    Jupiter: { sign: "Leo", degree: 28.47 },
    Mars: { sign: "Aries", degree: 16.95 },
  };

  for (const [planet, exp] of Object.entries(expected)) {
    const actual = result.planetaryPositions.find((p) => p.planet === planet);
    if (actual) {
      const signMatch = actual.sign === exp.sign;
      const degDiff = Math.abs(actual.degree - exp.degree);
      const status = signMatch && degDiff < 2 ? "✅" : "❌";
      console.log(
        `${status} ${planet}: Expected ${exp.sign} ${exp.degree}° | Got ${actual.sign} ${actual.degree.toFixed(2)}° (diff: ${degDiff.toFixed(2)}°)`,
      );
    }
  }

  // Also check Sun and Moon
  console.log(
    `\nSun: ${result.sunSign.sign} ${result.sunSign.degree}°`,
  );
  console.log(
    `Moon: ${result.moonSign.sign} ${result.moonSign.degree}°`,
  );
  console.log(
    `Ascendant: ${result.ascendant.sign} ${result.ascendant.degree}°`,
  );
  console.log(
    `MC: ${result.midheaven.sign} ${result.midheaven.degree}°`,
  );
}

test()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
