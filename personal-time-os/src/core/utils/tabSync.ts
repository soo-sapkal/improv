/**
 * Multi-tab coordination (spec §76). A BroadcastChannel announces
 * timer state changes to other tabs so they stay in sync without
 * database polling.
 */

export type TabSyncMessage =
  | { type: 'session_started'; sessionId: string; startedAt: string }
  | { type: 'session_stopped'; sessionId: string; endedAt: string }
  | { type: 'session_cancelled'; sessionId: string }

const CHANNEL_NAME = 'personal-time-os-timer'

export type TabSyncCallback = (message: TabSyncMessage) => void

/**
 * Thin wrapper over BroadcastChannel. Returns undefined in
 * environments without BroadcastChannel (older Safari, tests) —
 * callers must guard on `=== undefined`.
 */
export function createTabSync(callback: TabSyncCallback): BroadcastChannel | undefined {
  if (typeof BroadcastChannel === 'undefined') return undefined
  const channel = new BroadcastChannel(CHANNEL_NAME)
  channel.onmessage = (event: MessageEvent<TabSyncMessage>) => {
    callback(event.data)
  }
  return channel
}

export function postTabSyncMessage(
  channel: BroadcastChannel | undefined,
  message: TabSyncMessage,
): void {
  channel?.postMessage(message)
}

/**
 * Soft cross-tab lock for IDEMPOTENT boot tasks (spec §76: only one
 * tab drains the DB on startup). A tab becomes the "leader" unless a
 * `taken` answer arrives within the window; the loser waits for
 * `release` and returns undefined. Because the guarded tasks are
 * idempotent reads, a rare double-leader is harmless.
 */
export async function withTabLock<T>(
  key: string,
  task: () => Promise<T>,
): Promise<T | undefined> {
  if (typeof BroadcastChannel === 'undefined') return task()

  const channel = new BroadcastChannel(`${CHANNEL_NAME}-lock-${key}`)
  let isLeader = false
  let releasePromise: Promise<void> | undefined

  await new Promise<void>((resolve) => {
    let done = false
    channel.onmessage = (event: MessageEvent<string>) => {
      if (event.data === 'taken') {
        done = true
        releasePromise = new Promise<void>((resolveRelease) => {
          const onRelease = (releaseEvent: MessageEvent<string>) => {
            if (releaseEvent.data === 'release') {
              channel.close()
              resolveRelease()
            }
          }
          channel.onmessage = onRelease
        })
        resolve()
      }
    }
    channel.postMessage('request')
    setTimeout(() => {
      if (!done) {
        done = true
        isLeader = true
        resolve()
      }
    }, 50)
  })

  if (!isLeader) {
    await releasePromise
    return undefined
  }

  try {
    return await task()
  } finally {
    channel.postMessage('release')
    channel.close()
  }
}