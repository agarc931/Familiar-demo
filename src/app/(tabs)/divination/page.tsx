'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeftIcon, CardsIcon, PlusIcon, SparkleIcon, SpinnerIcon, XIcon } from '@/components/Icons'
import { TarotCardFace } from '@/components/TarotCardFace'
import { describeMoonPhase } from '@/lib/moon'
import {
  SPREADS, DECK_MODES, drawCards, getCardById,
  type DeckMode, type DrawnCard, type Orientation, type SpreadType, type TarotCard,
} from '@/lib/tarot/deck'
import {
  listReadings, saveReading, deleteReading,
  type Reading,
} from '@/lib/tarot/storage'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
}

function summarizeReading(reading: Reading): string {
  return reading.cards
    .map(c => getCardById(c.cardId)?.name ?? 'Unknown card')
    .join(', ')
}

function buildAdvisorPrompt(
  spreadType: SpreadType,
  cards: { position: string; card: TarotCard; orientation: Orientation }[]
): string {
  const spread = SPREADS[spreadType]
  const lines = cards.map(c => `${c.position} — ${c.card.name}${c.orientation === 'reversed' ? ' (reversed)' : ''}`)
  return `I just drew a "${spread.label}" tarot spread. ${lines.join('; ')}. What guidance do you have for me?`
}

// ── Interpretation overlay ───────────────────────────────────

function CardOverlay({
  card, orientation, position, onClose,
}: {
  card: TarotCard
  orientation: Orientation
  position: string
  onClose: () => void
}) {
  const reversed = orientation === 'reversed'
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-6 max-h-[85vh] overflow-y-auto"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>{position}</p>
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
              {card.name}{reversed && <span style={{ color: 'var(--amber)' }}> · Reversed</span>}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {card.keywords.map(k => (
            <span
              key={k}
              className="px-2.5 py-1 rounded-full text-xs font-medium"
              style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
            >
              {k}
            </span>
          ))}
        </div>

        <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
          {reversed ? card.reversed : card.upright}
        </p>
      </motion.div>
    </motion.div>
  )
}

// ── Shuffling animation ──────────────────────────────────────

function ShuffleStack({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="w-16 aspect-[2/3] rounded-lg"
          style={{ background: 'linear-gradient(135deg, var(--acc-soft), var(--acc))' }}
          animate={{ rotate: [0, -8, 8, -4, 4, 0], y: [0, -6, 0, -3, 0] }}
          transition={{ duration: 0.9, delay: i * 0.08 }}
        />
      ))}
    </div>
  )
}

// ── Celtic Cross layout ──────────────────────────────────────
// Traditional cross-and-staff arrangement: positions 0/1 form the crossed
// pair at the heart (1 upright, "What Crosses You" laid horizontally over
// it), 2-5 complete the cross (foundation/past/crown/future), and 6-9 form
// the vertical staff to the side, read bottom-to-top (attitude → outcome).

function CelticCrossLayout({
  cards, flipped, positions, onFlip, onOverlay,
}: {
  cards: { card: TarotCard; orientation: Orientation }[]
  flipped: boolean[]
  positions: string[]
  onFlip: (i: number) => void
  onOverlay: (i: number) => void
}) {
  function slot(i: number) {
    const c = cards[i]
    return (
      <div className="flex flex-col items-center gap-1">
        <span
          className="text-[10px] font-medium text-center leading-tight max-w-[4.5rem]"
          style={{ color: 'var(--text-muted)' }}
        >
          {i + 1}. {positions[i]}
        </span>
        <TarotCardFace
          card={c.card}
          orientation={c.orientation}
          flipped={flipped[i]}
          onClick={() => (flipped[i] ? onOverlay(i) : onFlip(i))}
          size="sm"
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-10">
      <div className="flex flex-col items-center gap-2">
        <div
          className="grid gap-3 justify-items-center items-center"
          style={{ gridTemplateColumns: 'repeat(3, minmax(4.5rem, auto))' }}
        >
          <div />
          {slot(4) /* Crown */}
          <div />

          {slot(3) /* Recent Past */}
          <div className="relative flex items-center justify-center" style={{ width: '4.5rem', height: '9.5rem' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <TarotCardFace
                card={cards[0].card}
                orientation={cards[0].orientation}
                flipped={flipped[0]}
                onClick={() => (flipped[0] ? onOverlay(0) : onFlip(0))}
                size="sm"
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: 'rotate(90deg)' }}>
              <TarotCardFace
                card={cards[1].card}
                orientation={cards[1].orientation}
                flipped={flipped[1]}
                onClick={() => (flipped[1] ? onOverlay(1) : onFlip(1))}
                size="sm"
              />
            </div>
          </div>
          {slot(5) /* Near Future */}

          <div />
          {slot(2) /* Foundation */}
          <div />
        </div>
        <p className="text-[10px] text-center max-w-[14rem]" style={{ color: 'var(--text-muted)' }}>
          1. {positions[0]} · 2. {positions[1]} (crossing)
        </p>
      </div>

      <div className="flex flex-row lg:flex-col gap-3">
        {slot(9)}
        {slot(8)}
        {slot(7)}
        {slot(6)}
      </div>
    </div>
  )
}

// ── New reading flow ─────────────────────────────────────────

type Stage = 'pick-spread' | 'shuffling' | 'drawn'

function NewReading({ onSaved }: { onSaved: (reading: Reading) => void }) {
  const router = useRouter()
  const [deckMode, setDeckMode] = useState<DeckMode>('full')
  const [spreadType, setSpreadType] = useState<SpreadType | null>(null)
  const [stage, setStage] = useState<Stage>('pick-spread')
  const [drawn, setDrawn] = useState<DrawnCard[]>([])
  const [flipped, setFlipped] = useState<boolean[]>([])
  const [overlayIndex, setOverlayIndex] = useState<number | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState<Reading | null>(null)

  function startDraw(type: SpreadType) {
    setSpreadType(type)
    setStage('shuffling')
    const count = SPREADS[type].positions.length
    setTimeout(() => {
      const cards = drawCards(count, deckMode)
      setDrawn(cards)
      setFlipped(new Array(count).fill(false))
      setStage('drawn')
    }, 900)
  }

  function flipCard(i: number) {
    setFlipped(prev => prev.map((f, idx) => (idx === i ? true : f)))
  }

  useEffect(() => {
    if (stage !== 'drawn' || saved || flipped.length === 0) return
    if (!flipped.every(Boolean)) return
    if (!spreadType) return

    const positions = SPREADS[spreadType].positions
    saveReading({
      spreadType,
      cards: drawn.map((d, i) => ({ position: positions[i], cardId: d.card.id, orientation: d.orientation })),
      moonPhase: describeMoonPhase(),
      deckMode,
      source: 'digital',
    })
      .then(reading => {
        setSaved(reading)
        onSaved(reading)
      })
      .catch(err => setSaveError(err instanceof Error ? err.message : 'Could not save this reading.'))
  }, [flipped, stage, saved, spreadType, drawn, deckMode, onSaved])

  function reset() {
    setSpreadType(null)
    setStage('pick-spread')
    setDrawn([])
    setFlipped([])
    setOverlayIndex(null)
    setSaveError(null)
    setSaved(null)
  }

  const positions = spreadType ? SPREADS[spreadType].positions : []
  const allFlipped = flipped.length > 0 && flipped.every(Boolean)
  const overlayCard = overlayIndex !== null ? drawn[overlayIndex] : null

  return (
    <div className="p-5 flex flex-col items-center text-center gap-6">
      {stage === 'pick-spread' && (
        <>
          <div>
            <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Draw a spread</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Choose a deck and a spread to shuffle and draw.</p>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div
              className="inline-flex rounded-xl border p-1"
              style={{ borderColor: 'var(--border)' }}
              role="group"
              aria-label="Deck"
            >
              {(Object.keys(DECK_MODES) as DeckMode[]).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDeckMode(mode)}
                  aria-pressed={deckMode === mode}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                  style={
                    deckMode === mode
                      ? { background: 'var(--acc)', color: '#fff' }
                      : { background: 'transparent', color: 'var(--text-muted)' }
                  }
                >
                  {DECK_MODES[mode].label}
                </button>
              ))}
            </div>
            <p className="text-xs max-w-xs" style={{ color: 'var(--text-muted)' }}>{DECK_MODES[deckMode].description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-sm">
            {(Object.keys(SPREADS) as SpreadType[]).map(type => (
              <button
                key={type}
                type="button"
                onClick={() => startDraw(type)}
                className="flex flex-col items-center gap-2 rounded-2xl px-4 py-6 border transition-opacity hover:opacity-85"
                style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
              >
                <CardsIcon className="w-6 h-6" style={{ color: 'var(--acc)' } as React.CSSProperties} />
                <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{SPREADS[type].label}</span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {SPREADS[type].positions.length} card{SPREADS[type].positions.length > 1 ? 's' : ''}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {stage === 'shuffling' && spreadType && (
        <>
          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Shuffling…</p>
          <ShuffleStack count={SPREADS[spreadType].positions.length} />
        </>
      )}

      {stage === 'drawn' && spreadType && (
        <>
          <div>
            <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>{SPREADS[spreadType].label}</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Tap a card to reveal it.</p>
          </div>

          {spreadType === 'celtic-cross' ? (
            <CelticCrossLayout
              cards={drawn}
              flipped={flipped}
              positions={positions}
              onFlip={flipCard}
              onOverlay={setOverlayIndex}
            />
          ) : (
            <div className="flex flex-wrap justify-center gap-5">
              {drawn.map((d, i) => (
                <motion.div
                  key={i}
                  className="flex flex-col items-center gap-2"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.12, duration: 0.35 }}
                >
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{positions[i]}</span>
                  <TarotCardFace
                    card={d.card}
                    orientation={d.orientation}
                    flipped={flipped[i]}
                    onClick={() => (flipped[i] ? setOverlayIndex(i) : flipCard(i))}
                  />
                  {flipped[i] && (
                    <div className="flex flex-wrap justify-center gap-1 max-w-[9rem]">
                      {d.card.keywords.slice(0, 2).map(k => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                          style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          {allFlipped && (
            <motion.div
              className="flex flex-col items-center gap-3 pt-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {saveError && (
                <p className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
                  {saveError}
                </p>
              )}
              {saved && (
                <p className="text-xs" style={{ color: 'var(--teal)' }}>Reading saved to this device.</p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push(
                    `/home?prompt=${encodeURIComponent(
                      buildAdvisorPrompt(spreadType, drawn.map((d, i) => ({ position: positions[i], card: d.card, orientation: d.orientation })))
                    )}`
                  )}
                  className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-opacity hover:opacity-85"
                  style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
                >
                  <SparkleIcon className="w-3.5 h-3.5" />
                  Discuss with Advisor ↗
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-xl px-3.5 py-2 text-sm font-medium border transition-colors"
                  style={{ color: 'var(--text)', borderColor: 'var(--border)' }}
                >
                  New reading
                </button>
              </div>
            </motion.div>
          )}
        </>
      )}

      <AnimatePresence>
        {overlayCard && (
          <CardOverlay
            card={overlayCard.card}
            orientation={overlayCard.orientation}
            position={positions[overlayIndex!]}
            onClose={() => setOverlayIndex(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Past reading detail ──────────────────────────────────────

function ReadingDetail({
  reading, onBack, onDelete,
}: {
  reading: Reading
  onBack: () => void
  onDelete: () => void
}) {
  const router = useRouter()
  const [overlayIndex, setOverlayIndex] = useState<number | null>(null)
  const positions = SPREADS[reading.spreadType].positions
  const cards = reading.cards.map(c => ({ ...c, card: getCardById(c.cardId) })).filter(c => c.card) as
    { position: string; cardId: string; orientation: Orientation; card: TarotCard }[]

  return (
    <div className="p-5">
      <button
        type="button"
        onClick={onBack}
        className="md:hidden inline-flex items-center gap-1.5 text-sm mb-4 transition-colors"
        style={{ color: 'var(--text-muted)' }}
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        All readings
      </button>

      <div className="flex items-center gap-2 mb-1 flex-wrap">
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(reading.createdAt)}</p>
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{reading.moonPhase}</p>
        {reading.deckMode === 'major-only' && (
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-medium"
            style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
          >
            Major Arcana Only
          </span>
        )}
        {reading.source === 'physical' && (
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-medium"
            style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
          >
            Logged from a physical reading
          </span>
        )}
      </div>

      <h2 className="text-xl font-semibold mb-5" style={{ color: 'var(--text)' }}>
        {SPREADS[reading.spreadType].label}
      </h2>

      {reading.spreadType === 'celtic-cross' ? (
        <div className="mb-6">
          <CelticCrossLayout
            cards={cards}
            flipped={new Array(cards.length).fill(true)}
            positions={positions}
            onFlip={() => {}}
            onOverlay={setOverlayIndex}
          />
        </div>
      ) : (
        <div className="flex flex-wrap gap-5 mb-6">
          {cards.map((c, i) => (
            <div key={c.cardId + i} className="flex flex-col items-center gap-2">
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{c.position}</span>
              <TarotCardFace card={c.card} orientation={c.orientation} flipped onClick={() => setOverlayIndex(i)} />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <button
          type="button"
          onClick={() => router.push(`/home?prompt=${encodeURIComponent(buildAdvisorPrompt(reading.spreadType, cards))}`)}
          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-opacity hover:opacity-85"
          style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
        >
          <SparkleIcon className="w-3.5 h-3.5" />
          Discuss with Advisor ↗
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-xl px-3.5 py-2 text-sm font-medium transition-colors"
          style={{ color: '#E5534B' }}
        >
          Delete
        </button>
      </div>

      <AnimatePresence>
        {overlayIndex !== null && cards[overlayIndex] && (
          <CardOverlay
            card={cards[overlayIndex].card}
            orientation={cards[overlayIndex].orientation}
            position={cards[overlayIndex].position}
            onClose={() => setOverlayIndex(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────

type View = { kind: 'empty' } | { kind: 'new' } | { kind: 'detail'; reading: Reading }

export default function DivinationPage() {
  const [readings, setReadings] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [view, setView] = useState<View>({ kind: 'empty' })

  useEffect(() => {
    listReadings()
      .then(setReadings)
      .catch(err => setLoadError(err instanceof Error ? err.message : 'Could not load your readings.'))
      .finally(() => setLoading(false))
  }, [])

  function handleSaved(reading: Reading) {
    setReadings(prev => [reading, ...prev])
  }

  async function handleDelete(reading: Reading) {
    if (!window.confirm('Delete this reading? This cannot be undone.')) return
    try {
      await deleteReading(reading.id)
      setReadings(prev => prev.filter(r => r.id !== reading.id))
      setView({ kind: 'empty' })
    } catch {
      // Reading stays in the list if deletion failed — nothing further to do here.
    }
  }

  const showList = view.kind === 'empty' ? 'flex' : 'hidden md:flex'
  const showDetail = view.kind === 'empty' ? 'hidden md:flex' : 'flex'

  return (
    <div className="flex h-full" style={{ background: 'var(--bg)' }}>
      {/* Reading history */}
      <div
        className={`${showList} md:flex flex-col w-full md:w-80 lg:w-96 border-r shrink-0 overflow-y-auto`}
        style={{ borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b sticky top-0"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <h1 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Divination</h1>
          <button
            type="button"
            onClick={() => setView({ kind: 'new' })}
            aria-label="New reading"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-opacity hover:opacity-80"
            style={{ background: 'var(--acc)', color: '#fff' }}
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <SpinnerIcon className="w-5 h-5 animate-spin" style={{ color: 'var(--acc)' }} />
          </div>
        ) : loadError ? (
          <p className="text-sm px-5 py-6" style={{ color: 'var(--text-muted)' }}>{loadError}</p>
        ) : readings.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 px-5 text-center">
            <CardsIcon className="w-8 h-8" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
            <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>No readings yet</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Draw a spread — saved privately, encrypted, on this device.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {readings.map(reading => {
              const active = view.kind === 'detail' && view.reading.id === reading.id
              return (
                <button
                  key={reading.id}
                  type="button"
                  onClick={() => setView({ kind: 'detail', reading })}
                  className="flex flex-col items-start gap-1 text-left px-5 py-4 border-b transition-colors"
                  style={{ borderColor: 'var(--border)', background: active ? 'var(--acc-soft)' : 'transparent' }}
                >
                  <span className="text-sm font-medium truncate w-full" style={{ color: 'var(--text)' }}>
                    {SPREADS[reading.spreadType].label}
                  </span>
                  <p className="text-xs truncate w-full" style={{ color: 'var(--text-muted)' }}>
                    {formatDate(reading.createdAt)} · {summarizeReading(reading)}
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* New reading / detail pane */}
      <div className={`${showDetail} flex-col flex-1 min-w-0 overflow-y-auto`}>
        {view.kind === 'empty' && (
          <div className="hidden md:flex flex-col items-center justify-center h-full gap-3 px-5 text-center">
            <CardsIcon className="w-8 h-8" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Select a past reading, or draw a new one.
            </p>
          </div>
        )}
        {view.kind === 'new' && <NewReading onSaved={handleSaved} />}
        {view.kind === 'detail' && (
          <ReadingDetail
            reading={view.reading}
            onBack={() => setView({ kind: 'empty' })}
            onDelete={() => handleDelete(view.reading)}
          />
        )}
      </div>
    </div>
  )
}
