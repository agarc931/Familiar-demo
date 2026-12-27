// Recent readings and journal notes. The browser reads them from local storage
// and /api/advisor uses them for one reply. The app never saves them.

export interface AdvisorReadingSummary {
  date: string
  spreadType: string
  moonPhase: string
  cards: string[]
}

export interface AdvisorJournalNoteSummary {
  date: string
  title: string
  mood: string | null
  note: string
}

export interface AdvisorRequestContext {
  recentReadings: AdvisorReadingSummary[]
  recentJournalNotes: AdvisorJournalNoteSummary[]
}
