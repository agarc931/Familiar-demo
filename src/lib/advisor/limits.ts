// Messages one person can send per day. Checked on the server.
export const ADVISOR_DAILY_MESSAGE_LIMIT = Number(process.env.ADVISOR_DAILY_MESSAGE_LIMIT ?? 20)

// How many recent chat messages are sent to the model.
export const ADVISOR_MAX_HISTORY_MESSAGES = 20

// Longest single message, in characters (roughly 700 words). The server
// enforces it; the chat box uses the same number to warn before sending.
export const ADVISOR_MAX_MESSAGE_CHARS = 4000

// Earlier messages are shortened to this rather than refused, so one
// oversized message can't block the rest of a chat. It is larger because
// the advisor's own replies are longer.
export const ADVISOR_MAX_HISTORY_MESSAGE_CHARS = 16_000
