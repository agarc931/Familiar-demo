// Self-contained moon phase + zodiac calculator — no external API or key
// required, so the advisor and journal always have live data. Precision is
// "good enough for a spiritual practice app," not observatory-grade:
// - Phase/illumination uses the standard synodic-month age calculation.
// - Zodiac sign uses Meeus's low-precision lunar longitude formula (the
//   single largest perturbation term only), accurate to within a few
//   degrees — occasionally off by a day right at a sign boundary.

const SYNODIC_MONTH_DAYS = 29.530588861
const REFERENCE_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const J2000 = Date.UTC(2000, 0, 1, 12)
export const MS_PER_DAY = 86_400_000

export type MoonPhaseName =
  | 'New Moon'
  | 'Waxing Crescent'
  | 'First Quarter'
  | 'Waxing Gibbous'
  | 'Full Moon'
  | 'Waning Gibbous'
  | 'Last Quarter'
  | 'Waning Crescent'

export const ZODIAC_SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const

export type ZodiacSign = (typeof ZODIAC_SIGNS)[number]

export interface MoonPhase {
  phase: MoonPhaseName
  illumination: number // 0-100
  zodiacSign: ZodiacSign
  ageDays: number
}

export function toRad(deg: number) {
  return (deg * Math.PI) / 180
}

export function normalizeDeg(deg: number) {
  return ((deg % 360) + 360) % 360
}

export function zodiacForLongitude(eclipticLongitudeDeg: number): ZodiacSign {
  return ZODIAC_SIGNS[Math.floor(normalizeDeg(eclipticLongitudeDeg) / 30)]
}

function phaseNameForAge(age: number): MoonPhaseName {
  if (age < 1.84566) return 'New Moon'
  if (age < 5.53699) return 'Waxing Crescent'
  if (age < 9.22831) return 'First Quarter'
  if (age < 12.91963) return 'Waxing Gibbous'
  if (age < 16.61096) return 'Full Moon'
  if (age < 20.30228) return 'Waning Gibbous'
  if (age < 23.99361) return 'Last Quarter'
  if (age < 27.68493) return 'Waning Crescent'
  return 'New Moon'
}

export function getMoonPhase(date: Date = new Date()): MoonPhase {
  const daysSinceReference = (date.getTime() - REFERENCE_NEW_MOON) / MS_PER_DAY
  const age = ((daysSinceReference % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS
  const fraction = age / SYNODIC_MONTH_DAYS
  const illumination = Math.round((1 - Math.cos(2 * Math.PI * fraction)) / 2 * 100)

  const daysSinceJ2000 = (date.getTime() - J2000) / MS_PER_DAY
  const meanLongitude = normalizeDeg(218.316 + 13.176396 * daysSinceJ2000)
  const meanAnomaly = normalizeDeg(134.963 + 13.064993 * daysSinceJ2000)
  const eclipticLongitude = normalizeDeg(meanLongitude + 6.289 * Math.sin(toRad(meanAnomaly)))
  const zodiacSign = ZODIAC_SIGNS[Math.floor(eclipticLongitude / 30)]

  return {
    phase: phaseNameForAge(age),
    illumination,
    zodiacSign,
    ageDays: Math.round(age * 10) / 10,
  }
}

export function describeMoonPhase(date: Date = new Date()): string {
  const { phase, zodiacSign, illumination } = getMoonPhase(date)
  return `${phase} in ${zodiacSign} (${illumination}% illuminated)`
}

const PHASE_EMOJI: Record<MoonPhaseName, string> = {
  'New Moon': '🌑',
  'Waxing Crescent': '🌒',
  'First Quarter': '🌓',
  'Waxing Gibbous': '🌔',
  'Full Moon': '🌕',
  'Waning Gibbous': '🌖',
  'Last Quarter': '🌗',
  'Waning Crescent': '🌘',
}

export function moonPhaseEmoji(phase: MoonPhaseName): string {
  return PHASE_EMOJI[phase]
}
