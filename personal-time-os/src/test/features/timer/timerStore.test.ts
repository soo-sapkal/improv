import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  setActiveDb,
  useTimerStore,
} from '../../../features/timer/domain/timerStore'
import { deleteTestDb, openTestDb } from '../../helpers/testDb'
import type { AppDb } from '../../../services/local_db/db'
import type { Commitment } from '../../../shared/models/commitment'

const commitment: Commitment = {
  id: 'commitment-1',
  userId: 'user-1',
  name: 'College',
  emoji: '🎓',
  colorIndex: 1,
  weeklyTargetMinutes: 600,
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('TimerStore', () => {
  let db: AppDb

  beforeEach(async () => {
    db = openTestDb()
    setActiveDb(db)
    // Persist the commitment so the store's read-through (init/start)
    // can resolve the active commitment from the DB.
    await db.commitments.put(commitment)
    useTimerStore.setState({ activeSession: null, activeCommitment: null })
  })

  afterEach(async () => {
    await deleteTestDb(db)
  })

  it('init on a fresh database yields no active session', async () => {
    await useTimerStore.getState().init()
    const state = useTimerStore.getState()
    expect(state.activeSession).toBeNull()
    expect(state.isRestoring).toBe(false)
  })

  it('start begins an active session', async () => {
    await useTimerStore.getState().init()
    await useTimerStore.getState().start('user-1', commitment)

    const state = useTimerStore.getState()
    expect(state.activeSession?.commitmentId).toBe('commitment-1')
    expect(state.activeSession?.status).toBe('active')
    expect(state.activeCommitment?.name).toBe('College')
  })

  it('start throws when a session is already active', async () => {
    await useTimerStore.getState().start('user-1', commitment)

    await expect(useTimerStore.getState().start('user-1', commitment)).rejects.toThrow()
    const sessions = await db.workSessions.toArray()
    expect(sessions).toHaveLength(1)
  })

  it('stop completes and clears the store', async () => {
    await useTimerStore.getState().start('user-1', commitment)
    await useTimerStore.getState().stop()

    const state = useTimerStore.getState()
    expect(state.activeSession).toBeNull()
    expect(state.activeCommitment).toBeNull()

    const stored = await db.workSessions.toArray()
    expect(stored[0]?.status).toBe('completed')
  })

  it('init restores an active session left by a previous tab/session', async () => {
    await useTimerStore.getState().start('user-1', commitment)
    // Simulate a fresh page: reset store, then recover from the DB.
    useTimerStore.setState({ activeSession: null, activeCommitment: null })
    await useTimerStore.getState().init()

    const state = useTimerStore.getState()
    expect(state.activeSession).not.toBeNull()
    expect(state.activeCommitment?.id).toBe('commitment-1')
  })
})