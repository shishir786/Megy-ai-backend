// Test horoscope calculation with the user's debug profile
// Date: 1968-03-10, Time: 12:30, Location: Postojna, TZ: Europe/Ljubljana
import { AccurateAstroCalcService } from "./dist/src/horoscope/accurate-astro-calc.service.js";

async function testHoroscope() {
  console.log("=== TESTING NATAL CHART CALCULATION ===");
  console.log("Profile: 1968-03-10, 12:30, Postojna, Europe/Ljubljana\n");

  try {
    const result = await AccurateAstroCalcService.calculateNatalChart(
      "1968-03-10",
      "12:30",
      "Postojna",
      undefined, // Let it geocode
      "Europe/Ljubljana" // Explicit timezone
    );

    console.log("\n========================================");
    console.log("FINAL DEBUG OUTPUT:");
    console.log("========================================");
    console.log("Local time:", result.birthInfo.localTime);
    console.log("UTC time:", result.birthInfo.utcTime);
    console.log("Latitude:", result.birthInfo.coordinates.latitude);
    console.log("Longitude:", result.birthInfo.coordinates.longitude);
    console.log("Engine:", result.birthInfo.engine);
    console.log("Obliquity:", result.debug.obliquity + "°");
    console.log("GMST:", result.debug.gmst + "°");
    console.log("LST:", result.debug.lst + "°");
    console.log("");
    console.log("Sun:", result.sunSign.sign, result.sunSign.degree + "°", "House", result.sunSign.house);
    console.log("Moon:", result.moonSign.sign, result.moonSign.degree + "°", "House", result.moonSign.house);
    console.log("Ascendant:", result.ascendant.sign, result.ascendant.degree + "°");
    console.log("Midheaven:", result.midheaven.sign, result.midheaven.degree + "°");
    console.log("N.Node:", result.lunarNodes.northNode.sign, result.lunarNodes.northNode.degree + "°");
    console.log("S.Node:", result.lunarNodes.southNode.sign, result.lunarNodes.southNode.degree + "°");
    
    console.log("\nPlanets:");
    for (const p of result.planetaryPositions) {
      console.log(`  ${p.planet}: ${p.sign} ${p.degree}° (House ${(p as any).house}) ${p.retrograde ? 'R' : ''}`);
    }
    
    console.log("\nHouse Cusps:");
    for (const h of result.houseCusps) {
      console.log(`  House ${h.house}: ${h.sign} ${h.degree}° [lng: ${h.longitude}°]`);
    }

    // Verification checks
    console.log("\n========================================");
    console.log("VERIFICATION CHECKS:");
    console.log("========================================");
    
    // Check 1: Ascendant ≠ MC
    const ascAndMcDifferent = result.ascendant.sign !== result.midheaven.sign || 
                               Math.abs(result.ascendant.degree - result.midheaven.degree) > 1;
    console.log(`✅ Ascendant ≠ Midheaven: ${ascAndMcDifferent ? 'PASS' : '❌ FAIL'}`);
    
    // Check 2: Sun should be in Pisces (March 10, 1968)
    const sunInPisces = result.sunSign.sign === "Pisces";
    console.log(`✅ Sun in Pisces: ${sunInPisces ? 'PASS' : '❌ FAIL (got ' + result.sunSign.sign + ')'}`);
    
    // Check 3: Obliquity should be around 23.44°
    const obliquityCorrect = result.debug.obliquity > 23.4 && result.debug.obliquity < 23.5;
    console.log(`✅ Obliquity ~23.44°: ${obliquityCorrect ? 'PASS' : '❌ FAIL (got ' + result.debug.obliquity + ')'}`);

    // Check 4: Location should not be (0,0)
    const locationUsed = result.birthInfo.coordinates.latitude !== 0 || result.birthInfo.coordinates.longitude !== 0;
    console.log(`✅ Location used (not 0,0): ${locationUsed ? 'PASS' : '❌ FAIL'}`);

    // Check 5: UTC time should be 11:30 (CET is UTC+1 in March 1968)
    const utcContains11_30 = result.birthInfo.utcTime.includes("11:30");
    console.log(`✅ UTC time ~11:30: ${utcContains11_30 ? 'PASS' : '❌ FAIL (got ' + result.birthInfo.utcTime + ')'}`);

  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testHoroscope().then(() => process.exit(0));
