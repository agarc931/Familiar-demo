import { CrystalIcon, HerbIcon, CardsIcon, WandIcon } from '@/components/Icons'
import type { SupplyCategory } from '@/lib/supabase/types'

export const SUPPLY_CATEGORIES: { id: SupplyCategory; label: string; Icon: typeof CrystalIcon }[] = [
  { id: 'crystal',    label: 'Crystals',    Icon: CrystalIcon },
  { id: 'herb',       label: 'Herbs',       Icon: HerbIcon    },
  { id: 'tarot_deck', label: 'Tarot decks', Icon: CardsIcon   },
  { id: 'tool',       label: 'Tools',       Icon: WandIcon    },
]

export const SUGGESTED_SUPPLIES: Record<SupplyCategory, string[]> = {
  crystal: ['Clear Quartz', 'Amethyst', 'Rose Quartz', 'Citrine', 'Black Tourmaline', 'Selenite', 'Obsidian', 'Moonstone'],
  herb: ['White Sage', 'Palo Santo', 'Lavender', 'Rosemary', 'Mugwort', 'Cinnamon', 'Chamomile', 'Mint'],
  tarot_deck: ['Rider-Waite-Smith', 'Thoth', 'Wild Unknown', 'Modern Witch'],
  tool: ['Athame', 'Wand', 'Chalice', 'Pentacle', 'Candles', 'Cauldron', 'Altar Cloth', 'Bell'],
  other: [],
}
