// Encyclopedia reference data — crystals and herbs used in witchcraft
// practice, with traditional folk correspondences (element, ruling planet,
// zodiac affinity, moon-phase affinity). Not medical claims — these are
// spiritual/folkloric associations, the same kind found in any Book of
// Shadows or crystal-and-herb-magic reference text.

import type { MoonPhaseName, ZodiacSign } from '@/lib/moon'

export type EncyclopediaCategory = 'crystal' | 'herb'
export type Element = 'Earth' | 'Air' | 'Fire' | 'Water' | 'Spirit'

export interface EncyclopediaEntry {
  id: string
  name: string
  category: EncyclopediaCategory
  element: Element
  planetAffinity: string
  /** Empty array = resonates with every sign (a "universal" item). */
  zodiacAffinity: ZodiacSign[]
  /** Empty array = well-suited any time. */
  moonPhaseAffinity: MoonPhaseName[]
  summary: string
  description: string
  properties: string[]
}

export const CRYSTALS: EncyclopediaEntry[] = [
  {
    id: 'clear-quartz', name: 'Clear Quartz', category: 'crystal', element: 'Spirit',
    planetAffinity: 'Sun', zodiacAffinity: [], moonPhaseAffinity: [],
    summary: 'The master healer — amplifies intention and works with any other stone.',
    description: 'Clear Quartz is considered a universal amplifier: it magnifies energy and intention, and is often used to "program" with a specific purpose. A good all-purpose stone for any phase of the moon.',
    properties: ['Amplification', 'Clarity', 'Healing'],
  },
  {
    id: 'amethyst', name: 'Amethyst', category: 'crystal', element: 'Water',
    planetAffinity: 'Jupiter', zodiacAffinity: ['Pisces', 'Aquarius'], moonPhaseAffinity: ['Waning Gibbous', 'Last Quarter', 'Waning Crescent'],
    summary: 'A calming, intuitive stone traditionally used for dreamwork and protection.',
    description: 'Amethyst is associated with calm, spiritual insight, and protection from negative energy. Many practitioners keep it near the bed for dream recall, and reach for it during the waning moon for release and reflection.',
    properties: ['Intuition', 'Calm', 'Protection'],
  },
  {
    id: 'rose-quartz', name: 'Rose Quartz', category: 'crystal', element: 'Water',
    planetAffinity: 'Venus', zodiacAffinity: ['Taurus', 'Libra'], moonPhaseAffinity: ['Full Moon', 'Waxing Gibbous'],
    summary: 'The stone of unconditional love — self-love, compassion, and emotional healing.',
    description: 'Rose Quartz is the classic stone of the heart: used in love work of every kind, from self-compassion to relationships. It pairs well with a building or full moon, when its gentle energy has the most support.',
    properties: ['Love', 'Compassion', 'Emotional healing'],
  },
  {
    id: 'citrine', name: 'Citrine', category: 'crystal', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Gemini', 'Aries'], moonPhaseAffinity: ['New Moon', 'Waxing Crescent'],
    summary: 'A bright, sunny stone for abundance, confidence, and manifestation.',
    description: 'Citrine carries warm, solar energy and is strongly linked to abundance and personal power. It\'s a favorite for new-moon intention-setting, since its energy is about growth and momentum.',
    properties: ['Abundance', 'Confidence', 'Manifestation'],
  },
  {
    id: 'black-tourmaline', name: 'Black Tourmaline', category: 'crystal', element: 'Earth',
    planetAffinity: 'Saturn', zodiacAffinity: ['Capricorn', 'Scorpio'], moonPhaseAffinity: ['Waning Crescent', 'New Moon'],
    summary: 'A grounding shield stone for protection and absorbing negative energy.',
    description: 'Black Tourmaline is one of the most reached-for protection stones — grounding, shielding, and traditionally used to absorb or deflect negativity. Well-suited to banishing or clearing work as the moon wanes.',
    properties: ['Protection', 'Grounding', 'Shielding'],
  },
  {
    id: 'selenite', name: 'Selenite', category: 'crystal', element: 'Spirit',
    planetAffinity: 'Moon', zodiacAffinity: [], moonPhaseAffinity: [],
    summary: 'A cleansing, high-vibration stone — often used to clear other crystals.',
    description: 'Named for the moon goddess Selene, Selenite is prized for cleansing energy — both its own and that of other stones placed near it. Its clarity and light make it a fitting anchor for any altar, any night.',
    properties: ['Cleansing', 'Clarity', 'Higher connection'],
  },
  {
    id: 'obsidian', name: 'Obsidian', category: 'crystal', element: 'Fire',
    planetAffinity: 'Saturn', zodiacAffinity: ['Scorpio', 'Sagittarius'], moonPhaseAffinity: ['New Moon', 'Last Quarter'],
    summary: 'A volcanic glass for shadow work, truth, and deep protection.',
    description: 'Formed from rapidly cooled lava, Obsidian is a stone of unflinching truth — often used for shadow work and cutting through illusion. Its intensity suits the dark of the moon.',
    properties: ['Shadow work', 'Protection', 'Truth'],
  },
  {
    id: 'moonstone', name: 'Moonstone', category: 'crystal', element: 'Water',
    planetAffinity: 'Moon', zodiacAffinity: ['Cancer', 'Libra', 'Scorpio'], moonPhaseAffinity: ['Full Moon'],
    summary: 'A shimmering stone of intuition, cycles, and new beginnings.',
    description: 'Moonstone carries a gentle, feminine energy tied directly to lunar cycles and intuition. It\'s traditionally charged and used under the full moon, when its namesake energy is strongest.',
    properties: ['Intuition', 'New beginnings', 'Feminine energy'],
  },
  {
    id: 'carnelian', name: 'Carnelian', category: 'crystal', element: 'Fire',
    planetAffinity: 'Mars', zodiacAffinity: ['Aries', 'Leo', 'Taurus'], moonPhaseAffinity: ['Waxing Gibbous', 'Full Moon'],
    summary: 'A fiery orange stone for courage, vitality, and motivation.',
    description: 'Carnelian is a stone of action — courage, vitality, and creative drive. Reach for it as the moon builds toward full, when its energizing quality has momentum to work with.',
    properties: ['Courage', 'Vitality', 'Motivation'],
  },
  {
    id: 'labradorite', name: 'Labradorite', category: 'crystal', element: 'Water',
    planetAffinity: 'Moon', zodiacAffinity: ['Scorpio', 'Sagittarius', 'Leo'], moonPhaseAffinity: ['Waning Gibbous', 'New Moon'],
    summary: 'An iridescent stone of transformation and psychic protection.',
    description: 'Labradorite\'s flashing iridescence gives it a reputation as a stone of magic and transformation, often used to ward off unwanted energy while doing intuitive or psychic work.',
    properties: ['Transformation', 'Intuition', 'Warding'],
  },
  {
    id: 'smoky-quartz', name: 'Smoky Quartz', category: 'crystal', element: 'Earth',
    planetAffinity: 'Saturn', zodiacAffinity: ['Capricorn', 'Scorpio', 'Sagittarius'], moonPhaseAffinity: ['Last Quarter', 'Waning Crescent'],
    summary: 'A grounding stone for releasing stress and negative patterns.',
    description: 'Smoky Quartz grounds excess or anxious energy into the earth. It\'s a natural companion for release work and stress relief during the waning half of the lunar cycle.',
    properties: ['Grounding', 'Release', 'Stress relief'],
  },
  {
    id: 'tigers-eye', name: "Tiger's Eye", category: 'crystal', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Capricorn', 'Gemini'], moonPhaseAffinity: ['First Quarter', 'Waxing Gibbous'],
    summary: 'A banded golden-brown stone for willpower, confidence, and follow-through.',
    description: 'Tiger\'s Eye combines earth and fire energy — grounded willpower with the drive to act. It\'s well suited to the first-quarter moon, the traditional point of decision and action in the lunar cycle.',
    properties: ['Willpower', 'Confidence', 'Protection'],
  },
]

export const HERBS: EncyclopediaEntry[] = [
  {
    id: 'white-sage', name: 'White Sage', category: 'herb', element: 'Fire',
    planetAffinity: 'Jupiter', zodiacAffinity: [], moonPhaseAffinity: [],
    summary: 'A classic smoke-cleansing herb for clearing stagnant energy.',
    description: 'White Sage is burned to cleanse a space, object, or person of stagnant or unwanted energy. It works any time a reset is called for, though many practitioners favor the new moon for a fresh start.',
    properties: ['Cleansing', 'Purification', 'Clearing stagnant energy'],
  },
  {
    id: 'palo-santo', name: 'Palo Santo', category: 'herb', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo'], moonPhaseAffinity: ['New Moon', 'Waxing Crescent'],
    summary: '"Holy wood" — a sweet, uplifting smoke for blessing and cleansing.',
    description: 'Palo Santo (Spanish for "holy wood") is burned for its sweet, uplifting smoke — traditionally used to cleanse a space and invite in positive, blessed energy, especially when setting new intentions.',
    properties: ['Cleansing', 'Uplift', 'Blessing'],
  },
  {
    id: 'lavender', name: 'Lavender', category: 'herb', element: 'Air',
    planetAffinity: 'Mercury', zodiacAffinity: ['Gemini', 'Virgo'], moonPhaseAffinity: ['Waning Gibbous', 'Last Quarter'],
    summary: 'A gentle herb for calm, peace, and restful sleep or dreamwork.',
    description: 'Lavender\'s soothing scent is used for calm, peace, and better sleep — and by extension, dreamwork. Its gentle energy suits the reflective, winding-down half of the moon\'s cycle.',
    properties: ['Calm', 'Sleep & dream work', 'Peace'],
  },
  {
    id: 'rosemary', name: 'Rosemary', category: 'herb', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Aries'], moonPhaseAffinity: ['Full Moon', 'Waxing Gibbous'],
    summary: 'An herb of memory, protection, and purification.',
    description: 'Rosemary has long been associated with memory and remembrance, and is also used for protection and purification in the home. Its bright, building energy fits a waxing or full moon.',
    properties: ['Memory', 'Protection', 'Purification'],
  },
  {
    id: 'mugwort', name: 'Mugwort', category: 'herb', element: 'Earth',
    planetAffinity: 'Moon', zodiacAffinity: ['Cancer', 'Pisces'], moonPhaseAffinity: ['Full Moon'],
    summary: 'The classic herb for dreamwork, psychic ability, and divination.',
    description: 'Mugwort is one of the oldest herbs associated with divination and dreamwork, often brewed as a tea or placed under a pillow. It\'s traditionally strongest under a full moon.',
    properties: ['Dream work', 'Psychic ability', 'Divination support'],
  },
  {
    id: 'cinnamon', name: 'Cinnamon', category: 'herb', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Aries', 'Leo', 'Sagittarius'], moonPhaseAffinity: ['New Moon', 'Waxing Crescent'],
    summary: 'A warming spice for abundance, success, and quickening a working.',
    description: 'Cinnamon\'s warmth is used to speed things along — abundance, success, and quickened manifestation. A natural fit for new-moon intention-setting.',
    properties: ['Abundance', 'Success', 'Quickening'],
  },
  {
    id: 'chamomile', name: 'Chamomile', category: 'herb', element: 'Water',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Cancer'], moonPhaseAffinity: ['Waning Gibbous', 'Last Quarter'],
    summary: 'A gentle herb for calm, sleep, and soft protection.',
    description: 'Chamomile is a gentle, soothing herb long used for calm and restful sleep, with a folk reputation for soft protection of the home. Suits the winding-down half of the lunar month.',
    properties: ['Calm', 'Sleep', 'Gentle protection'],
  },
  {
    id: 'mint', name: 'Mint', category: 'herb', element: 'Air',
    planetAffinity: 'Mercury', zodiacAffinity: ['Gemini', 'Virgo'], moonPhaseAffinity: ['Waxing Crescent', 'First Quarter'],
    summary: 'A bright herb for mental clarity, prosperity, and energy.',
    description: 'Mint\'s crisp, energizing scent is used for clarity of mind and a boost of prosperity or energy — well matched to the building, active first half of the moon\'s cycle.',
    properties: ['Clarity', 'Prosperity', 'Energy'],
  },
  {
    id: 'rose', name: 'Rose', category: 'herb', element: 'Water',
    planetAffinity: 'Venus', zodiacAffinity: ['Taurus', 'Libra'], moonPhaseAffinity: ['Full Moon', 'Waxing Gibbous'],
    summary: 'The classic flower of love, beauty, and an open heart.',
    description: 'Rose petals are used in love and beauty work of every kind, from self-love to romance. Its full, open bloom pairs naturally with a building or full moon.',
    properties: ['Love', 'Beauty', 'Heart-opening'],
  },
  {
    id: 'cedar', name: 'Cedar', category: 'herb', element: 'Earth',
    planetAffinity: 'Jupiter', zodiacAffinity: ['Sagittarius', 'Capricorn'], moonPhaseAffinity: ['Waning Crescent', 'New Moon'],
    summary: 'A grounding wood for protection and strength.',
    description: 'Cedar\'s deep, woody scent is used for grounding, protection, and inner strength — an herb that steadies rather than excites, well suited to the dark of the moon.',
    properties: ['Protection', 'Grounding', 'Strength'],
  },
  {
    id: 'frankincense', name: 'Frankincense', category: 'herb', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Aries'], moonPhaseAffinity: ['Full Moon', 'New Moon'],
    summary: 'A resin of spiritual connection, blessing, and purification.',
    description: 'Frankincense resin has been burned for millennia to mark sacred space and deepen spiritual connection. It suits the strongest points of the lunar cycle — new and full.',
    properties: ['Spiritual connection', 'Blessing', 'Purification'],
  },
  {
    id: 'bay-leaf', name: 'Bay Leaf', category: 'herb', element: 'Fire',
    planetAffinity: 'Sun', zodiacAffinity: ['Leo', 'Sagittarius'], moonPhaseAffinity: ['New Moon', 'Waxing Crescent'],
    summary: 'The classic "wish leaf" for manifestation and success.',
    description: 'Bay Leaf is the herb of written wishes — a word or intention inked on the leaf and burned to release it. A natural match for new-moon manifestation work.',
    properties: ['Manifestation', 'Wish work', 'Success'],
  },
]

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [...CRYSTALS, ...HERBS]

export function findEncyclopediaEntry(name: string): EncyclopediaEntry | undefined {
  const normalized = name.trim().toLowerCase()
  return ENCYCLOPEDIA_ENTRIES.find(e => e.name.toLowerCase() === normalized)
}

export function isRecommendedTonight(entry: EncyclopediaEntry, context: { moonPhase: MoonPhaseName; zodiacSigns: ZodiacSign[] }): boolean {
  // "Universal" items (no listed affinity) always qualify. Otherwise, either
  // signal lining up is enough — requiring both at once is too strict to
  // ever surface much on a given night.
  const isUniversal = entry.moonPhaseAffinity.length === 0 && entry.zodiacAffinity.length === 0
  const phaseMatch = entry.moonPhaseAffinity.includes(context.moonPhase)
  const zodiacMatch = entry.zodiacAffinity.some(z => context.zodiacSigns.includes(z))
  return isUniversal || phaseMatch || zodiacMatch
}
