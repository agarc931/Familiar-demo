const DEFAULT_PATH = '/home'

// Where to go after signing in, taken from a link's ?next= value. Only a
// path on this site is allowed: gluing an unchecked value onto our address
// would let a link like ?next=@evil.example send someone to another site
// straight after a genuine sign-in.
export function safeNextPath(next: string | null, origin: string): string {
  if (!next?.startsWith('/')) return DEFAULT_PATH
  try {
    const url = new URL(next, origin)
    return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : DEFAULT_PATH
  } catch {
    return DEFAULT_PATH
  }
}
