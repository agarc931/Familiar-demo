// Matches supabase/migrations. `type`, not `interface`: supabase-js can't
// resolve its generics with interfaces.

export type Profile = {
  id: string
  created_at: string
  updated_at: string
  onboarding_completed: boolean
  /** Unlocks the AI usage page. Can only be set in the Supabase dashboard. */
  is_admin: boolean
}

/** The only field people can change themselves, enforced by a column grant. */
export type ProfileUpdate = Partial<Pick<Profile, 'onboarding_completed'>>

export type SupplyCategory = 'crystal' | 'herb' | 'tarot_deck' | 'tool' | 'other'

export type Supply = {
  id: string
  user_id: string
  name: string
  category: SupplyCategory
  created_at: string
}

export type SupplyInsert = Pick<Supply, 'user_id' | 'name' | 'category'>

export type AgeConfirmation = {
  user_id: string
  confirmed_at: string
}

/** One row per call to the AI provider. Never contains message text. */
export type AdvisorUsageLog = {
  id: string
  user_id: string
  created_at: string
  model: string
  /** 0 = first call for a message (what the daily limit counts), 1 = the reply. */
  call_index: number
  input_tokens: number
  output_tokens: number
  estimated_cost_usd: number
}

type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] }

type Schema<Tables> = {
  public: { Tables: Tables; Views: Record<string, never>; Functions: Record<string, never> }
}

type UserTables = {
  profiles: Table<Profile, never, ProfileUpdate>
  supplies: Table<Supply, SupplyInsert, Partial<SupplyInsert>>
  age_confirmations: Table<AgeConfirmation, Pick<AgeConfirmation, 'user_id'>, never>
}

/** What a signed-in person's own session can reach. */
export type Database = Schema<UserTables>

/** What server-only code using the service-role key can reach. */
export type AdminDatabase = Schema<
  UserTables & { advisor_usage_log: Table<AdvisorUsageLog, Omit<AdvisorUsageLog, 'id' | 'created_at'>, never> }
>
