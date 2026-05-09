/**
 * Direct test of planet positions using astronomy-engine
 * Date: 1968-03-10 11:30:00 UTC (12:30 CET)
 */

async function test() {
  const Astronomy = await import("astronomy-engine");

  const date = new Date("1968-03-10T11:30:00Z");
  console.log("Date:", date.toISOString());

  // Helper to convert to zodiac
  const SIGNS = [
    "Aries",
    "Taurus",
    "Gemini",
    "Cancer",
    "Leo",
    "Virgo",
    "Libra",
    "Scorpio",
    "Sagittarius",
    "Capricorn",
    "Aquarius",
    "Pisces",
  ];
  function toSign(lng: number) {
    let n = lng % 360;
    if (n < 0) n += 360;
    const i = Math.floor(n / 30);
    const d = n % 30;
    return `${SIGNS[i]} ${d.toFixed(2)}° (lng=${n.toFixed(2)}°)`;
  }

  // Calculate Julian Date
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  const precessionDeg = (5029.0966 / 3600.0) * T;
  console.log(`Julian Date: ${jd}`);
  console.log(`T (centuries from J2000): ${T.toFixed(6)}`);
  console.log(`Precession correction: ${precessionDeg.toFixed(4)}°\n`);

  // Sun (SunPosition - tropical)
  const sunPos = Astronomy.SunPosition(date);
  console.log(`Sun (SunPosition):  ${toSign(sunPos.elon)}`);

  // Moon (EclipticGeoMoon - tropical)
  const moonPos = Astronomy.EclipticGeoMoon(date);
  console.log(`Moon (EclipticGeoMoon): ${toSign(moonPos.lon)}`);

  // Planets via GeoVector + Ecliptic (geocentric J2000) + precession
  const planets = [
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
  ];
  console.log(
    "\n--- GeoVector + Ecliptic (geocentric J2000) + precession correction ---",
  );
  for (const p of planets) {
    const pos = Astronomy.GeoVector(p as any, date, true);
    const ecl = Astronomy.Ecliptic(pos);
    const tropicalLng = ecl.elon + precessionDeg;
    console.log(`${p.padEnd(10)}: ${toSign(tropicalLng)}`);
  }

  // For comparison: EclipticLongitude (HELIOCENTRIC - WRONG for astrology)
  console.log("\n--- EclipticLongitude (HELIOCENTRIC - WRONG) ---");
  for (const p of planets) {
    const lng = Astronomy.EclipticLongitude(p as any, date);
    console.log(`${p.padEnd(10)}: ${toSign(lng)} [HELIOCENTRIC]`);
  }

  console.log("\n=== EXPECTED (from user's reference) ===");
  console.log("Mercury: Aquarius 22°34' (~322.57°)");
  console.log("Jupiter: Leo 28°28' (~148.47°)");
  console.log("Mars: Aries 16°57' (~16.95°)");
}

test()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
