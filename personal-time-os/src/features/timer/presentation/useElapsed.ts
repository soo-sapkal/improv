import { useEffect, useState } from 'react'
import { useTimerStore } from '../domain/timerStore'

/**
 * Live "now" for the timer display. Re-renders every second while a
 * session is active; paused while idle. Elapsed is computed as
 * clock − startedAt in the UI (spec §16).
 */
export function useElapsed(): number {
  const session = useTimerStore((s) => s.activeSession)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (session === null) return
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [session])

  if (session === null) return 0
  return Math.max(0, now.getTime() - session.startedAt.getTime())
}