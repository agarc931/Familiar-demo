// Self-contained planetary position calculator — same philosophy as moon.ts:
// no external API/key, so the advisor and Discover tab always have live data.
// Uses the classic low-precision Keplerian orbital elements (epoch 2000 Jan 0.0
// TT) popularized by Paul Schlyter's planetary-position tutorial — accurate to
// a fraction of a degree over the surrounding decades, which is "good enough
// for a spiritual practice app," not observatory-grade.

import { MS_PER_DAY, normalizeDeg, toRad, zodiacForLongitude, type ZodiacSign } from '@/lib/moon'

const EPOCH_2000 = Date.UTC(1999, 11, 31, 0, 0) // d = 0 at 1999-12-31 00:00 UT

export type PlanetName = 'Sun' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn'

interface OrbitalElements {
  N0: number; Ndot: number // longitude of ascending node (deg, deg/day)
  i0: number; idot: number // inclination
  w0: number; wdot: number // argument of perihelion
  a: number                 // semi-major axis (AU), effectively constant
  e0: number; edot: number  // eccentricity
  M0: number; Mdot: number  // mean anomaly
}

// "Sun" here means the Sun's apparent geocentric orbit, i.e. Earth's real
// heliocentric orbit reflected — that's what lets us convert every other
// planet's heliocentric position into a geocentric one below.
const ELEMENTS: Record<PlanetName, OrbitalElements> = {
  Sun:     { N0: 0,        Ndot: 0,           i0: 0,       idot: 0,           w0: 282.9404,  wdot: 4.70935e-5,  a: 1.000000,  e0: 0.016709,  edot: -1.151e-9,  M0: 356.0470,  Mdot: 0.9856002585 },
  Mercury: { N0: 48.3313,  Ndot: 3.24587e-5,  i0: 7.0047,  idot: 5.00e-8,     w0: 29.1241,   wdot: 1.01444e-5,  a: 0.387098,  e0: 0.205635,  edot: 5.59e-10,   M0: 168.6562,  Mdot: 4.0923344368 },
  Venus:   { N0: 76.6799,  Ndot: 2.46590e-5,  i0: 3.3946,  idot: 2.75e-8,     w0: 54.8910,   wdot: 1.38374e-5,  a: 0.723330,  e0: 0.006773,  edot: -1.302e-9,  M0: 48.0052,   Mdot: 1.6021302244 },
  Mars:    { N0: 49.5574,  Ndot: 2.11081e-5,  i0: 1.8497,  idot: -1.78e-8,    w0: 286.5016,  wdot: 2.92961e-5,  a: 1.523688,  e0: 0.093405,  edot: 2.516e-9,   M0: 18.6021,   Mdot: 0.5240207766 },
  Jupiter: { N0: 100.4542, Ndot: 2.76854e-5,  i0: 1.3030,  idot: -1.557e-7,   w0: 273.8777,  wdot: 1.64505e-5,  a: 5.20256,   e0: 0.048498,  edot: 4.469e-9,   M0: 19.8950,   Mdot: 0.0830853001 },
  Saturn:  { N0: 113.6634, Ndot: 2.38980e-5,  i0: 2.4886,  idot: -1.081e-7,   w0: 339.3939,  wdot: 2.97661e-5,  a: 9.55475,   e0: 0.055546,  edot: -9.499e-9,  M0: 316.9670,  Mdot: 0.0334442282 },
}

function elementsAt(planet: PlanetName, d: number) {
  const el = ELEMENTS[planet]
  return {
    N: normalizeDeg(el.N0 + el.Ndot * d),
    i: el.i0 + el.idot * d,
    w: normalizeDeg(el.w0 + el.wdot * d),
    a: el.a,
    e: el.e0 + el.edot * d,
    M: normalizeDeg(el.M0 + el.Mdot * d),
  }
}

// Solves Kepler's equation for the eccentric anomaly, in degrees.
function eccentricAnomaly(M: number, e: number): number {
  let E = M + ((e * 180) / Math.PI) * Math.sin(toRad(M)) * (1 + e * Math.cos(toRad(M)))
  for (let iter = 0; iter < 6; iter++) {
    const delta = E - ((e * 180) / Math.PI) * Math.sin(toRad(E)) - M
    const denom = 1 - e * Math.cos(toRad(E))
    const correction = delta / denom
    E -= correction
    if (Math.abs(correction) < 1e-6) break
  }
  return E
}

function heliocentricPosition(N: number, i: number, w: number, a: number, e: number, M: number) {
  const E = eccentricAnomaly(M, e)
  const xv = a * (Math.cos(toRad(E)) - e)
  const yv = a * (Math.sqrt(1 - e * e) * Math.sin(toRad(E)))
  const v = normalizeDeg((Math.atan2(yv, xv) * 180) / Math.PI)
  const r = Math.sqrt(xv * xv + yv * yv)
  const vw = toRad(v + w)
  const Nr = toRad(N)
  const ir = toRad(i)
  const x = r * (Math.cos(Nr) * Math.cos(vw) - Math.sin(Nr) * Math.sin(vw) * Math.cos(ir))
  const y = r * (Math.sin(Nr) * Math.cos(vw) + Math.cos(Nr) * Math.sin(vw) * Math.cos(ir))
  const z = r * (Math.sin(vw) * Math.sin(ir))
  return { x, y, z }
}

export interface PlanetPosition {
  planet: PlanetName
  eclipticLongitude: number
  zodiacSign: ZodiacSign
}

export function getPlanetaryPositions(date: Date = new Date()): PlanetPosition[] {
  const d = (date.getTime() - EPOCH_2000) / MS_PER_DAY

  // Sun's elements describe its apparent geocentric orbit (i = N = 0), which
  // is Earth's real heliocentric orbit mirrored — giving us the Sun's
  // geocentric position directly, and the offset needed to convert every
  // other planet's heliocentric position into a geocentric one.
  const sunEl = elementsAt('Sun', d)
  const sun = heliocentricPosition(sunEl.N, sunEl.i, sunEl.w, sunEl.a, sunEl.e, sunEl.M)

  const bodies: PlanetName[] = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']

  return bodies.map(planet => {
    if (planet === 'Sun') {
      const lon = normalizeDeg((Math.atan2(sun.y, sun.x) * 180) / Math.PI)
      return { planet, eclipticLongitude: lon, zodiacSign: zodiacForLongitude(lon) }
    }
    const el = elementsAt(planet, d)
    const helio = heliocentricPosition(el.N, el.i, el.w, el.a, el.e, el.M)
    const xg = helio.x + sun.x
    const yg = helio.y + sun.y
    const lon = normalizeDeg((Math.atan2(yg, xg) * 180) / Math.PI)
    return { planet, eclipticLongitude: lon, zodiacSign: zodiacForLongitude(lon) }
  })
}

export function describePlanetaryAlignment(date: Date = new Date()): string {
  return getPlanetaryPositions(date)
    .map(p => `${p.planet} in ${p.zodiacSign}`)
    .join(', ')
}
