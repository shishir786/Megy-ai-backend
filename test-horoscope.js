// Test horoscope calculation directly
import { AccurateAstroCalcService } from "./dist/src/horoscope/accurate-astro-calc.service.js";

async function testHoroscope() {
  console.log("Testing horoscope calculation with Bangladesh birth data...");

  try {
    // Test data: Bangladesh birth at 1996-11-20 10:00:00
    const dateOfBirth = "1996-11-20";
    const timeOfBirth = "10:00:00";
    const location = "Bangladesh";

    console.log("\nInput data:");
    console.log("- Date of birth:", dateOfBirth);
    console.log("- Time of birth:", timeOfBirth);
    console.log("- Location:", location);

    const result = await AccurateAstroCalcService.calculateNatalChart(
      dateOfBirth,
      timeOfBirth,
      location
    );

    console.log("\n✅ SUCCESS! Horoscope calculated:");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testHoroscope().then(() => process.exit(0));
