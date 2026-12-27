// Logs the real error for us and gives the visitor a plain message. Raw
// database and configuration errors can name tables, columns and
// environment variables, so they never go in a response.
export function serverError(
  context: string,
  err: unknown,
  message = 'Something went wrong on our side. Please try again shortly.'
): Response {
  console.error(`${context}:`, err)
  return Response.json({ error: message }, { status: 500 })
}
