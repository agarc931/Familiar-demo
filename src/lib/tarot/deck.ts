// Full 78-card Rider-Waite-Smith tarot deck — public-domain card names and
// traditional divinatory meanings, condensed into original summaries.
// Self-contained: no external API, image assets, or licensing dependency.

export type Arcana = 'major' | 'minor'
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles'
export type Orientation = 'upright' | 'reversed'
export type SpreadType = 'single' | 'three-card' | 'celtic-cross'
export type DeckMode = 'full' | 'major-only'

export const SPREADS: Record<SpreadType, { label: string; positions: string[] }> = {
  single: { label: 'Single Card', positions: ['Your Card'] },
  'three-card': { label: 'Past, Present, Future', positions: ['Past', 'Present', 'Future'] },
  // Traditional 10-position Celtic Cross, in draw order. Positions 0-1 form
  // the crossed pair at the heart of the spread; 2-5 complete the cross;
  // 6-9 are the vertical "staff" read bottom-to-top in most decks' guidance
  // but stored here in draw order for consistency with the other spreads.
  'celtic-cross': {
    label: 'Celtic Cross',
    positions: [
      'The Heart of the Matter',
      'What Crosses You',
      'The Foundation',
      'Recent Past',
      'Crown',
      'Near Future',
      'Your Attitude',
      'External Influences',
      'Hopes and Fears',
      'Final Outcome',
    ],
  },
}

export const DECK_MODES: Record<DeckMode, { label: string; description: string }> = {
  full: { label: 'Full Deck', description: 'All 78 cards — Major and Minor Arcana.' },
  'major-only': { label: 'Major Arcana Only', description: 'The 22 Major Arcana cards — for big-picture, archetypal themes.' },
}

export interface TarotCard {
  id: string
  name: string
  arcana: Arcana
  suit: Suit | null
  /** 0-21 for Major Arcana; 1-14 (Ace=1 … King=14) for Minor Arcana. */
  number: number
  keywords: string[]
  upright: string
  reversed: string
}

export interface DrawnCard {
  card: TarotCard
  orientation: Orientation
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

const MAJOR_ARCANA_RAW: Omit<TarotCard, 'id' | 'arcana' | 'suit'>[] = [
  { number: 0, name: 'The Fool', keywords: ['New beginnings', 'Innocence', 'Spontaneity'],
    upright: 'A leap into the unknown, free of expectation — new beginnings, spontaneity, and a willingness to trust the journey before knowing the destination.',
    reversed: 'Recklessness or hesitation at a threshold — acting without thought, or being too afraid to take the first step at all.' },
  { number: 1, name: 'The Magician', keywords: ['Manifestation', 'Resourcefulness', 'Willpower'],
    upright: 'All the tools are already in hand — manifestation, skill, and the willpower to turn intention into action.',
    reversed: 'Untapped potential, manipulation, or scattered focus — talent and resources going to waste, or being used to deceive.' },
  { number: 2, name: 'The High Priestess', keywords: ['Intuition', 'Mystery', 'The subconscious'],
    upright: "Trust what you sense beneath the surface — intuition, hidden knowledge, and the wisdom of stillness over action.",
    reversed: 'Secrets withheld or intuition ignored — disconnection from inner knowing, or information being deliberately obscured.' },
  { number: 3, name: 'The Empress', keywords: ['Abundance', 'Nurturing', 'Creativity'],
    upright: 'Fertile ground for growth — abundance, nurturing, and creative or literal fruitfulness flowing freely.',
    reversed: 'Creative block or smothering care — dependence, neglect, or nurturing that has tipped into control.' },
  { number: 4, name: 'The Emperor', keywords: ['Structure', 'Authority', 'Stability'],
    upright: 'A steady hand and clear structure — authority, discipline, and the stability that comes from firm boundaries.',
    reversed: 'Rigidity or the misuse of power — control for its own sake, or a structure that has become a cage.' },
  { number: 5, name: 'The Hierophant', keywords: ['Tradition', 'Institutions', 'Spiritual guidance'],
    upright: 'Wisdom passed down through tradition — established teaching, mentorship, and belonging to a shared belief system.',
    reversed: 'Questioning convention — breaking from tradition, unconventional paths, or resisting institutions that no longer serve you.' },
  { number: 6, name: 'The Lovers', keywords: ['Union', 'Values', 'Choice'],
    upright: 'A meaningful union or a values-defining choice — connection, harmony, and alignment between heart and path.',
    reversed: "Disharmony or misalignment — a relationship out of balance, or a choice made against one's own values." },
  { number: 7, name: 'The Chariot', keywords: ['Willpower', 'Determination', 'Victory'],
    upright: 'Opposing forces brought under one will — determination, focus, and forward motion toward a hard-won victory.',
    reversed: 'Loss of direction or self-control — scattered effort, or a drive so aggressive it becomes its own obstacle.' },
  { number: 8, name: 'Strength', keywords: ['Courage', 'Patience', 'Inner power'],
    upright: "Quiet strength, not force — courage, patience, and the gentle command of one's own instincts.",
    reversed: 'Self-doubt or unchecked impulse — a loss of inner confidence, or strength expressed as aggression instead of calm.' },
  { number: 9, name: 'The Hermit', keywords: ['Introspection', 'Solitude', 'Inner guidance'],
    upright: 'Stepping back to look within — solitude, introspection, and the quiet lamp of inner guidance.',
    reversed: 'Isolation or avoidance — withdrawing too far from others, or refusing the reflection solitude offers.' },
  { number: 10, name: 'Wheel of Fortune', keywords: ['Cycles', 'Fate', 'Change'],
    upright: 'The turning wheel of fate — change arriving on its own timeline, and the cycles that carry us forward.',
    reversed: "Resistance to change or a run of bad luck — feeling at the mercy of circumstance rather than its author." },
  { number: 11, name: 'Justice', keywords: ['Fairness', 'Truth', 'Cause and effect'],
    upright: 'Clear-eyed fairness — truth coming to light, decisions made honestly, and consequences that match their causes.',
    reversed: 'Imbalance or unfairness — a decision avoided, a truth denied, or consequences unevenly applied.' },
  { number: 12, name: 'The Hanged Man', keywords: ['Surrender', 'New perspective', 'Pause'],
    upright: 'A willing pause that reveals a new perspective — surrender, suspension, and seeing the situation upside down on purpose.',
    reversed: 'Needless delay or martyrdom — stalling out of fear, or sacrificing for its own sake rather than for growth.' },
  { number: 13, name: 'Death', keywords: ['Endings', 'Transformation', 'Transition'],
    upright: 'An ending that clears the way — transformation, the close of a chapter, and necessary transition.',
    reversed: 'Resistance to change — clinging to what has already ended, or fear that stalls a needed transformation.' },
  { number: 14, name: 'Temperance', keywords: ['Balance', 'Moderation', 'Integration'],
    upright: 'Patient blending of opposites — balance, moderation, and the slow integration of competing needs into harmony.',
    reversed: 'Excess or imbalance — impatience, overindulgence, or elements of life pulling in conflicting directions.' },
  { number: 15, name: 'The Devil', keywords: ['Bondage', 'Materialism', 'Shadow self'],
    upright: 'Chains that could be loosened, if noticed — unhealthy attachment, materialism, or patterns kept alive by fear.',
    reversed: 'Breaking free — recognizing a bondage or bad habit for what it is, and reclaiming the power to release it.' },
  { number: 16, name: 'The Tower', keywords: ['Sudden upheaval', 'Revelation', 'Awakening'],
    upright: 'A sudden, unavoidable collapse of what was built on a false foundation — upheaval that clears space for truth.',
    reversed: 'Averted disaster or delayed reckoning — resisting a necessary collapse, or fear of the change already underway.' },
  { number: 17, name: 'The Star', keywords: ['Hope', 'Healing', 'Renewal'],
    upright: 'Quiet hope after the storm — healing, renewal, and faith restored in what’s possible.',
    reversed: 'Despair or disconnection from hope — feeling depleted, or faith shaken by disappointment.' },
  { number: 18, name: 'The Moon', keywords: ['Illusion', 'Intuition', 'The unconscious'],
    upright: 'A path through uncertain light — illusion, deep intuition, and truths that surface slowly from the unconscious.',
    reversed: 'Confusion lifting — fear or deception fading, or anxiety that has been mistaken for insight.' },
  { number: 19, name: 'The Sun', keywords: ['Joy', 'Vitality', 'Success'],
    upright: 'Warmth and clarity in full view — joy, vitality, and success celebrated openly.',
    reversed: 'Clouded joy — temporary setbacks, or happiness that feels muted or delayed.' },
  { number: 20, name: 'Judgement', keywords: ['Reckoning', 'Renewal', 'Calling'],
    upright: 'A moment of reckoning and awakening — reviewing the past honestly and answering a genuine calling forward.',
    reversed: 'Self-doubt or avoidance — ignoring a calling, or judging oneself too harshly to move forward.' },
  { number: 21, name: 'The World', keywords: ['Completion', 'Wholeness', 'Fulfillment'],
    upright: 'A cycle completed — wholeness, fulfillment, and the satisfaction of arriving exactly where the journey was meant to lead.',
    reversed: "Incompletion or delay — a goal just out of reach, or closure that hasn't yet been allowed to happen." },
]

type MinorRaw = { name: string; keywords: string[]; upright: string; reversed: string }

const RANK_NAMES = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King']

const WANDS_RAW: MinorRaw[] = [
  { name: 'Ace of Wands', keywords: ['Inspiration', 'New venture', 'Potential'],
    upright: 'A spark of inspiration ready to be acted on — new creative energy, ambition, and the start of a bold venture.',
    reversed: "Delayed start or fading motivation — inspiration that hasn't found its outlet, or energy scattered before it can take root." },
  { name: 'Two of Wands', keywords: ['Planning', 'Future vision', 'Decisions'],
    upright: 'Standing at the edge of a bigger world — planning ahead, weighing options, and the pull toward something beyond the familiar.',
    reversed: 'Fear of the unknown or poor planning — hesitation that keeps ambition stuck at the planning stage.' },
  { name: 'Three of Wands', keywords: ['Expansion', 'Foresight', 'Progress'],
    upright: 'Early progress paying off — expansion, foresight, and watching plans set in motion begin to bear fruit.',
    reversed: 'Delays or obstacles — progress stalling, or unforeseen setbacks slowing an otherwise sound plan.' },
  { name: 'Four of Wands', keywords: ['Celebration', 'Homecoming', 'Stability'],
    upright: 'A well-earned celebration — stability, homecoming, and joy shared with community after real effort.',
    reversed: "Instability at home or a celebration postponed — transition that hasn't yet settled into harmony." },
  { name: 'Five of Wands', keywords: ['Conflict', 'Competition', 'Tension'],
    upright: 'Friendly rivalry or real friction — competing energies, conflict, and the noisy work of hashing things out.',
    reversed: 'Avoided conflict or internal tension — friction resolving, or disagreement suppressed rather than worked through.' },
  { name: 'Six of Wands', keywords: ['Victory', 'Recognition', 'Confidence'],
    upright: "A public win — victory, recognition, and the confidence that comes from effort finally being seen.",
    reversed: 'Delayed recognition or private doubt — success that feels unacknowledged, or confidence undermined by ego.' },
  { name: 'Seven of Wands', keywords: ['Perseverance', 'Defense', 'Standing ground'],
    upright: 'Holding the high ground — perseverance, defending what’s been built, and standing firm under pressure.',
    reversed: 'Feeling overwhelmed or giving up ground — exhaustion from constant defense, or conceding a position too soon.' },
  { name: 'Eight of Wands', keywords: ['Swift action', 'Momentum', 'Movement'],
    upright: 'Fast-moving momentum — swift action, quick communication, and events accelerating toward their outcome.',
    reversed: 'Delays or frustration — momentum stalling, or things moving chaotically instead of clearly forward.' },
  { name: 'Nine of Wands', keywords: ['Resilience', 'Persistence', 'Boundaries'],
    upright: 'Wounded but still standing — resilience, persistence, and a wary strength built from past battles.',
    reversed: 'Burnout or defensiveness — exhaustion from overextending, or guardedness that pushes needed support away.' },
  { name: 'Ten of Wands', keywords: ['Burden', 'Responsibility', 'Overload'],
    upright: "Carrying more than one pair of hands can hold — responsibility, burden, and the strain of nearing the finish line overloaded.",
    reversed: "Delegation or release — setting a burden down, or recognizing when it's time to ask for help." },
  { name: 'Page of Wands', keywords: ['Exploration', 'Enthusiasm', 'Free spirit'],
    upright: 'An eager messenger of new ideas — curiosity, enthusiasm, and the free-spirited start of a creative pursuit.',
    reversed: 'Scattered energy or hesitation — excitement without follow-through, or news that disappoints.' },
  { name: 'Knight of Wands', keywords: ['Action', 'Adventure', 'Impulsiveness'],
    upright: "Charging ahead — bold action, adventure, and passionate pursuit of a goal, sometimes before it's fully planned.",
    reversed: 'Recklessness or impatience — impulsive action without direction, or enthusiasm that burns out fast.' },
  { name: 'Queen of Wands', keywords: ['Confidence', 'Warmth', 'Independence'],
    upright: 'Warm, magnetic confidence — independence, courage, and the ability to lead by sheer force of personality.',
    reversed: 'Insecurity or demanding energy — confidence turned combative, or warmth withheld out of self-doubt.' },
  { name: 'King of Wands', keywords: ['Vision', 'Leadership', 'Boldness'],
    upright: 'A bold visionary at the helm — leadership, big-picture thinking, and the charisma to inspire others toward it.',
    reversed: 'Impulsive or overbearing leadership — vision without patience, or ambition that steamrolls others.' },
]

const CUPS_RAW: MinorRaw[] = [
  { name: 'Ace of Cups', keywords: ['New love', 'Emotional beginning', 'Intuition'],
    upright: 'A heart opening — new love, emotional beginnings, and intuition flowing freely.',
    reversed: 'Emotional blockage or holding back — love unexpressed, or intuition ignored in favor of caution.' },
  { name: 'Two of Cups', keywords: ['Partnership', 'Connection', 'Mutual attraction'],
    upright: 'A genuine meeting of hearts — partnership, mutual attraction, and connection built on equal footing.',
    reversed: 'Imbalance or disconnection — a partnership under strain, or a bond that has grown one-sided.' },
  { name: 'Three of Cups', keywords: ['Friendship', 'Celebration', 'Community'],
    upright: 'Joy shared out loud — friendship, celebration, and the warmth of community coming together.',
    reversed: 'Overindulgence or exclusion — celebration turned excessive, or a friendship strained by gossip or rivalry.' },
  { name: 'Four of Cups', keywords: ['Apathy', 'Contemplation', 'Missed opportunity'],
    upright: "Withdrawn into one's own thoughts — apathy, contemplation, and an offer going unnoticed while lost in dissatisfaction.",
    reversed: 'Renewed interest or awakening — emerging from apathy, and beginning to notice what was offered all along.' },
  { name: 'Five of Cups', keywords: ['Loss', 'Regret', 'Grief'],
    upright: "Grieving what spilled while missing what remains — loss, regret, and mourning that hasn't yet turned to look forward.",
    reversed: 'Acceptance and moving on — finding forgiveness, and choosing to focus on what’s still standing.' },
  { name: 'Six of Cups', keywords: ['Nostalgia', 'Memory', 'Innocence'],
    upright: 'A gentle look back — nostalgia, cherished memory, and the innocence of simpler times.',
    reversed: "Living too much in the past — idealized nostalgia, or an inability to let go and move forward." },
  { name: 'Seven of Cups', keywords: ['Choices', 'Illusion', 'Imagination'],
    upright: 'A dazzling array of options — imagination, possibility, and the need to see past illusion to choose wisely.',
    reversed: 'Clarity after confusion — illusions dissolving, and a choice finally coming into honest focus.' },
  { name: 'Eight of Cups', keywords: ['Walking away', 'Seeking more', 'Disillusionment'],
    upright: "Leaving behind what no longer fulfills — walking away, seeking deeper meaning, even when it's hard to go.",
    reversed: "Fear of moving on — staying out of fear or obligation, even after the meaning has already left." },
  { name: 'Nine of Cups', keywords: ['Contentment', 'Satisfaction', 'Gratitude'],
    upright: 'Wishes fulfilled — contentment, satisfaction, and quiet gratitude for what’s been achieved.',
    reversed: 'Overindulgence or emptiness despite success — satisfaction that feels hollow, or gratitude yet to be found.' },
  { name: 'Ten of Cups', keywords: ['Harmony', 'Fulfillment', 'Family'],
    upright: 'Emotional fulfillment shared — harmony, family, and lasting happiness built together.',
    reversed: 'Disharmony at home — broken alignment, unmet expectations, or connection that needs repair.' },
  { name: 'Page of Cups', keywords: ['Emotional openness', 'Curiosity', 'Messages'],
    upright: 'A tender, curious messenger — emotional openness, creative intuition, and news that touches the heart.',
    reversed: 'Emotional immaturity or a blocked message — sensitivity turned to moodiness, or intuition dismissed.' },
  { name: 'Knight of Cups', keywords: ['Romance', 'Idealism', 'Following the heart'],
    upright: 'Leading with the heart — romance, idealism, and a graceful pursuit of what feels emotionally true.',
    reversed: 'Moodiness or unrealistic idealism — emotions swinging unpredictably, or a romantic gesture that rings hollow.' },
  { name: 'Queen of Cups', keywords: ['Compassion', 'Intuition', 'Emotional security'],
    upright: 'Deep, steady empathy — compassion, intuition, and the emotional security to hold space for others.',
    reversed: 'Emotional overwhelm or insecurity — compassion depleted, or feelings too tangled to offer clear support.' },
  { name: 'King of Cups', keywords: ['Emotional balance', 'Diplomacy', 'Wisdom'],
    upright: 'Calm mastery of feeling — emotional balance, diplomacy, and steady wisdom even in turbulent waters.',
    reversed: 'Emotional volatility or coldness — feelings mismanaged, either erupting unpredictably or shut down entirely.' },
]

const SWORDS_RAW: MinorRaw[] = [
  { name: 'Ace of Swords', keywords: ['Clarity', 'Breakthrough', 'Truth'],
    upright: 'A cutting clarity — breakthrough insight, truth cutting through confusion, and a new idea sharply defined.',
    reversed: 'Confusion or misused truth — clarity clouded, or information twisted rather than illuminating.' },
  { name: 'Two of Swords', keywords: ['Indecision', 'Stalemate', 'Avoidance'],
    upright: 'A difficult choice held at arm’s length — indecision, stalemate, and truth avoided to keep an uneasy peace.',
    reversed: 'A decision forced or information finally faced — the stalemate breaking, for better or worse.' },
  { name: 'Three of Swords', keywords: ['Heartbreak', 'Sorrow', 'Painful truth'],
    upright: 'A truth that wounds — heartbreak, sorrow, and grief that comes from something honestly seen.',
    reversed: 'Healing from heartbreak — pain beginning to ease, or forgiveness slowly making room for recovery.' },
  { name: 'Four of Swords', keywords: ['Rest', 'Recovery', 'Contemplation'],
    upright: 'A deliberate pause — rest, recovery, and stepping back from conflict to recuperate before continuing.',
    reversed: 'Restlessness or forced return — rest cut short, or burnout from refusing to slow down.' },
  { name: 'Five of Swords', keywords: ['Conflict', 'Win at all costs', 'Discord'],
    upright: "A victory that costs more than it's worth — conflict, discord, and winning in a way that leaves little goodwill behind.",
    reversed: "Seeking resolution — de-escalating conflict, or recognizing a past win wasn't worth its price." },
  { name: 'Six of Swords', keywords: ['Transition', 'Moving on', 'Gradual healing'],
    upright: 'Calmer waters ahead — transition, moving away from turmoil, and gradual healing on the way to something steadier.',
    reversed: 'Resistance to moving on — feeling stuck in transition, or unfinished business trailing behind.' },
  { name: 'Seven of Swords', keywords: ['Deception', 'Strategy', 'Acting alone'],
    upright: 'A quiet, solitary maneuver — strategy, discretion, and sometimes deception in pursuit of an advantage.',
    reversed: 'Coming clean or getting caught — a hidden strategy exposed, or choosing honesty over a shortcut.' },
  { name: 'Eight of Swords', keywords: ['Restriction', 'Self-imposed limits', 'Entrapment'],
    upright: "Feeling trapped by one's own thoughts — restriction, self-imposed limits, and a way out that's harder to see than to find.",
    reversed: 'Breaking free — releasing old fears, and recognizing the cage was never as locked as it seemed.' },
  { name: 'Nine of Swords', keywords: ['Anxiety', 'Worry', 'Nightmares'],
    upright: 'Anxious thoughts in the dark — worry, sleeplessness, and fears that loom larger at night than in daylight.',
    reversed: 'Relief from anxiety — worries easing, or perspective returning after a hard night.' },
  { name: 'Ten of Swords', keywords: ['Painful ending', 'Betrayal', 'Rock bottom'],
    upright: 'A hard, unmistakable ending — painful conclusion, betrayal, or hitting bottom before the only way left is up.',
    reversed: 'Recovery beginning — the worst already over, and slow healing replacing the initial shock.' },
  { name: 'Page of Swords', keywords: ['Curiosity', 'Vigilance', 'New ideas'],
    upright: 'A sharp, watchful mind — curiosity, vigilance, and eagerness to learn and communicate new ideas.',
    reversed: 'Scattered thinking or gossip — ideas half-formed, or words used carelessly.' },
  { name: 'Knight of Swords', keywords: ['Ambition', 'Speed', 'Directness'],
    upright: 'Charging forward with single-minded focus — ambition, speed, and blunt, decisive action.',
    reversed: 'Recklessness or aggression — haste that overlooks consequence, or bluntness that turns hostile.' },
  { name: 'Queen of Swords', keywords: ['Clear boundaries', 'Honesty', 'Independence'],
    upright: 'Sharp-eyed honesty — clear boundaries, independence, and the ability to see a situation exactly as it is.',
    reversed: 'Coldness or harsh judgment — honesty turned cutting, or boundaries hardened into isolation.' },
  { name: 'King of Swords', keywords: ['Intellectual authority', 'Truth', 'Discernment'],
    upright: 'Command through clear thinking — intellectual authority, discernment, and truth delivered without excess emotion.',
    reversed: 'Cold authority or misused logic — power wielded without compassion, or truth twisted to control.' },
]

const PENTACLES_RAW: MinorRaw[] = [
  { name: 'Ace of Pentacles', keywords: ['New opportunity', 'Prosperity', 'Groundwork'],
    upright: 'A seed of tangible opportunity — new prosperity, groundwork, and a solid foundation ready to be built on.',
    reversed: 'Missed opportunity or poor foundation — a promising start that lacks follow-through or stability.' },
  { name: 'Two of Pentacles', keywords: ['Balance', 'Adaptability', 'Juggling priorities'],
    upright: 'Keeping several things aloft at once — balance, adaptability, and managing competing priorities with a light touch.',
    reversed: 'Overwhelm or imbalance — too many things in motion, and something close to being dropped.' },
  { name: 'Three of Pentacles', keywords: ['Collaboration', 'Skill', 'Craftsmanship'],
    upright: 'Good work recognized — collaboration, skill, and craftsmanship building toward something lasting.',
    reversed: 'Disorganization or lack of teamwork — mismatched effort, or skill going unrecognized.' },
  { name: 'Four of Pentacles', keywords: ['Security', 'Control', 'Holding on'],
    upright: "A tight grip on what's been earned — security, control, and caution about letting resources go.",
    reversed: 'Loosening the grip — releasing scarcity thinking, or facing the cost of holding on too tightly.' },
  { name: 'Five of Pentacles', keywords: ['Hardship', 'Scarcity', 'Isolation'],
    upright: 'Out in the cold, unseen — hardship, financial worry, or feeling excluded from support that’s actually nearby.',
    reversed: 'Recovery or asking for help — hardship easing, or finally accepting the support that was available all along.' },
  { name: 'Six of Pentacles', keywords: ['Generosity', 'Giving and receiving', 'Balance'],
    upright: 'An exchange that flows both ways — generosity, giving and receiving, and resources shared in balance.',
    reversed: 'Strings attached or imbalance — generosity used as leverage, or an unequal exchange of power.' },
  { name: 'Seven of Pentacles', keywords: ['Patience', 'Assessment', 'Long-term growth'],
    upright: "Tending what's already planted — patience, assessment, and trusting long-term effort to pay off.",
    reversed: "Impatience or wasted effort — frustration with slow progress, or energy invested somewhere it isn't growing." },
  { name: 'Eight of Pentacles', keywords: ['Mastery', 'Diligence', 'Skill-building'],
    upright: 'Heads-down, dedicated craft — diligence, skill-building, and steady improvement through repetition.',
    reversed: 'Perfectionism or cut corners — diligence tipping into burnout, or quality sacrificed for speed.' },
  { name: 'Nine of Pentacles', keywords: ['Independence', 'Luxury', 'Self-sufficiency'],
    upright: "Enjoying the fruits of one's own labor — independence, self-sufficiency, and quiet, well-earned comfort.",
    reversed: 'Overextension or dependence — comfort that came at a cost, or self-sufficiency not yet fully secure.' },
  { name: 'Ten of Pentacles', keywords: ['Legacy', 'Abundance', 'Long-term security'],
    upright: 'Wealth that outlasts a single lifetime — legacy, long-term security, and abundance shared across a family or community.',
    reversed: 'Instability or disputes over legacy — foundations shaken, or long-term security thrown into question.' },
  { name: 'Page of Pentacles', keywords: ['Ambition', 'Diligence', 'New skill'],
    upright: 'A studious apprentice — ambition, diligence, and the excitement of beginning to learn a practical new skill.',
    reversed: 'Procrastination or unrealistic plans — enthusiasm without follow-through, or a plan that skips the groundwork.' },
  { name: 'Knight of Pentacles', keywords: ['Reliability', 'Hard work', 'Patience'],
    upright: 'Slow and steady, without fail — reliability, hard work, and patient, methodical progress.',
    reversed: 'Stagnation or stubbornness — progress stalled by over-caution, or rigidity mistaken for diligence.' },
  { name: 'Queen of Pentacles', keywords: ['Nurturing', 'Practicality', 'Resourcefulness'],
    upright: 'Warmth expressed through care — nurturing, practicality, and resourcefulness in tending both people and material life.',
    reversed: 'Self-neglect or smothering — care given to everyone but oneself, or practicality tipping into overcontrol.' },
  { name: 'King of Pentacles', keywords: ['Abundance', 'Security', 'Leadership'],
    upright: 'Steady, generous mastery — abundance, security, and leadership grounded in reliable, hard-won success.',
    reversed: 'Materialism or rigidity — success measured only in wealth, or generosity that has hardened into control.' },
]

function buildMajorArcana(): TarotCard[] {
  return MAJOR_ARCANA_RAW.map(card => ({
    ...card,
    id: slugify(card.name),
    arcana: 'major' as const,
    suit: null,
  }))
}

function buildSuit(suit: Suit, raw: MinorRaw[]): TarotCard[] {
  return raw.map((card, i) => ({
    id: slugify(card.name),
    name: card.name,
    arcana: 'minor' as const,
    suit,
    number: i + 1,
    keywords: card.keywords,
    upright: card.upright,
    reversed: card.reversed,
  }))
}

export const TAROT_DECK: TarotCard[] = [
  ...buildMajorArcana(),
  ...buildSuit('wands', WANDS_RAW),
  ...buildSuit('cups', CUPS_RAW),
  ...buildSuit('swords', SWORDS_RAW),
  ...buildSuit('pentacles', PENTACLES_RAW),
]

export function getCardById(id: string): TarotCard | undefined {
  return TAROT_DECK.find(c => c.id === id)
}

/** Exact card names, e.g. "The Sun", "Ace of Pentacles" — used to ground
 * advisor-recommended cards against the real deck (enum source, display text). */
export const CARD_NAMES: string[] = TAROT_DECK.map(c => c.name)

export function getCardByName(name: string): TarotCard | undefined {
  const normalized = name.trim().toLowerCase()
  return TAROT_DECK.find(c => c.name.toLowerCase() === normalized)
}

/** Card names grouped by arcana/suit, for a `<select>` with `<optgroup>`s (e.g. logging a physical reading). */
export const CARD_OPTION_GROUPS: { label: string; names: string[] }[] = [
  { label: 'Major Arcana', names: TAROT_DECK.filter(c => c.arcana === 'major').map(c => c.name) },
  { label: 'Wands', names: TAROT_DECK.filter(c => c.suit === 'wands').map(c => c.name) },
  { label: 'Cups', names: TAROT_DECK.filter(c => c.suit === 'cups').map(c => c.name) },
  { label: 'Swords', names: TAROT_DECK.filter(c => c.suit === 'swords').map(c => c.name) },
  { label: 'Pentacles', names: TAROT_DECK.filter(c => c.suit === 'pentacles').map(c => c.name) },
]

/** Roman numeral for Major Arcana (0-21) or rank name for Minor Arcana, for card-face display. */
export function cardRankLabel(card: TarotCard): string {
  if (card.arcana === 'major') {
    const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
    return numerals[card.number]
  }
  return RANK_NAMES[card.number - 1]
}

export const SUIT_SYMBOL: Record<Suit, string> = {
  wands: '\u{1F525}',
  cups: '\u{1F3C6}',
  swords: '⚔️',
  pentacles: '\u{1FA99}',
}

export function meaningFor(card: TarotCard, orientation: Orientation): string {
  return orientation === 'upright' ? card.upright : card.reversed
}

/** Fisher-Yates shuffle of a fresh copy of the given pool — never mutates TAROT_DECK. */
function shuffledDeck(pool: TarotCard[]): TarotCard[] {
  const deck = [...pool]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function randomOrientation(): Orientation {
  return Math.random() < 0.5 ? 'reversed' : 'upright'
}

export function drawCards(count: number, deckMode: DeckMode = 'full'): DrawnCard[] {
  const pool = deckMode === 'major-only' ? TAROT_DECK.filter(c => c.arcana === 'major') : TAROT_DECK
  return shuffledDeck(pool)
    .slice(0, count)
    .map(card => ({ card, orientation: randomOrientation() }))
}
