/**
 * Client-generated UUID (spec invariant #7). Stable across sync —
 * the same id is sent to Supabase so retries never duplicate rows (§42).
 */
export function newUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  throw new Error('crypto.randomUUID is unavailable in this environment')
}