'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { SparkleIcon } from './Icons'
import { cardRankLabel, SUIT_SYMBOL, type Orientation, type TarotCard } from '@/lib/tarot/deck'

interface TarotCardFaceProps {
  card: TarotCard
  orientation: Orientation
  /** false = show card back (tappable to reveal); true = front is showing. */
  flipped: boolean
  onClick?: () => void
  size?: 'sm' | 'md'
}

const SIZES = {
  sm: { className: 'w-16', textSize: 'text-[9px]', nameSize: 'text-[9px]', glyphSize: 'text-base' },
  md: { className: 'w-28 sm:w-32', textSize: 'text-[11px]', nameSize: 'text-xs', glyphSize: 'text-2xl' },
}

// Public-domain Rider-Waite-Smith (1909) scans, sourced from Wikimedia
// Commons (public domain in the US) and stored under public/tarot. Falls back to the glyph-only design if a
// card's image is ever missing or fails to load.
function CardArtwork({ card, s }: { card: TarotCard; s: (typeof SIZES)['md'] }) {
  const [errored, setErrored] = useState(false)

  if (errored) {
    return (
      <div className="flex flex-col items-center justify-between h-full w-full py-2 px-1.5 text-center">
        <span className={`${s.textSize} font-semibold`} style={{ color: 'var(--acc)' }}>
          {cardRankLabel(card)}
        </span>
        <span className={s.glyphSize}>{card.suit ? SUIT_SYMBOL[card.suit] : '✦'}</span>
        <span className={`${s.nameSize} font-medium leading-tight`} style={{ color: 'var(--text)' }}>
          {card.name}
        </span>
      </div>
    )
  }

  return (
    <img
      src={`/tarot/${card.id}.jpg`}
      alt={card.name}
      onError={() => setErrored(true)}
      className="w-full h-full object-cover rounded-lg"
      draggable={false}
    />
  )
}

export function TarotCardFace({ card, orientation, flipped, onClick, size = 'md' }: TarotCardFaceProps) {
  const s = SIZES[size]
  const reversed = orientation === 'reversed'

  return (
    <div className={`${s.className} aspect-[2/3] shrink-0`} style={{ perspective: 1000 }}>
      <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        aria-label={flipped ? `${card.name}${reversed ? ', reversed' : ''}` : 'Face-down card, tap to reveal'}
        className="relative w-full h-full block"
        style={{ transformStyle: 'preserve-3d', cursor: onClick ? 'pointer' : 'default' }}
      >
        <motion.div
          className="relative w-full h-full"
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
        >
          {/* Back face */}
          <div
            className="absolute inset-0 rounded-lg border flex items-center justify-center overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              background: 'linear-gradient(135deg, var(--acc-soft), var(--acc))',
              borderColor: 'var(--border)',
            }}
          >
            <div className="grid grid-cols-3 gap-1 opacity-40">
              {Array.from({ length: 9 }).map((_, i) => (
                <SparkleIcon key={i} className="w-2.5 h-2.5 text-white" />
              ))}
            </div>
          </div>

          {/* Front face */}
          <div
            className="absolute inset-0 rounded-lg border overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              background: 'var(--bg-card)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="w-full h-full" style={{ transform: reversed ? 'rotate(180deg)' : undefined }}>
              <CardArtwork card={card} s={s} />
            </div>
          </div>
        </motion.div>
      </button>
    </div>
  )
}
