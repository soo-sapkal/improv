import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WorkSessionRepository } from '../../../services/local_db/repositories/workSessionRepository'
import { AppError } from '../../../core/errors/appError'
import { deleteTestDb, openTestDb } from '../../helpers/testDb'
import type { AppDb } from '../../../services/local_db/db'

describe('WorkSessionRepository', () => {
  let db: AppDb
  let repo: WorkSessionRepository

  beforeEach(() => {
    db = openTestDb()
    repo = new WorkSessionRepository(db)
  })

  afterEach(async () => {
    await deleteTestDb(db)
  })

  it('getActiveSession returns undefined on a fresh database', async () => {
    const session = await repo.getActiveSession()
    expect(session).toBeUndefined()
  })

  it('startSession creates an active session', async () => {
    await repo.startSession({ userId: 'user-1', commitmentId: 'commitment-1' })

    const session = await repo.getActiveSession()
    expect(session).toBeDefined()
    expect(session?.status).toBe('active')
    expect(session?.endedAt).toBeUndefined()
  })

  it('startSession queues a create op for sync', async () => {
    const session = await repo.startSession({
      userId: 'user-1',
      commitmentId: 'commitment-1',
    })

    const queued = await db.syncQueue.toArray()
    expect(queued).toHaveLength(1)
    expect(queued[0]?.entityId).toBe(session.id)
    expect(queued[0]?.operation).toBe('create')
  })

  it('stopSession marks session as completed', async () => {
    const started = await repo.startSession({
      userId: 'user-1',
      commitmentId: 'commitment-1',
    })

    await repo.stopSession(started.id)

    const active = await repo.getActiveSession()
    expect(active).toBeUndefined()

    const stored = await repo.getById(started.id)
    expect(stored?.status).toBe('completed')
    expect(stored?.endedAt).toBeDefined()
  })

  it('startSession throws if a session is already active', async () => {
    await repo.startSession({ userId: 'user-1', commitmentId: 'commitment-1' })

    await expect(
      repo.startSession({ userId: 'user-1', commitmentId: 'commitment-2' }),
    ).rejects.toBeInstanceOf(AppError)
  })

  it('cancelSession soft-cancels the session', async () => {
    const started = await repo.startSession({
      userId: 'user-1',
      commitmentId: 'commitment-1',
    })

    await repo.cancelSession(started.id)

    const active = await repo.getActiveSession()
    expect(active).toBeUndefined()

    const stored = await repo.getById(started.id)
    expect(stored?.status).toBe('cancelled')
  })

  it('getSessionsForDay returns sessions in that day', async () => {
    const session = await repo.startSession({
      userId: 'user-1',
      commitmentId: 'commitment-1',
    })
    await repo.stopSession(session.id)

    const today = new Date()
    const sessions = await repo.getSessionsForDay(today)
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.id).toBe(session.id)
  })

  it('getSessionsForDay excludes cancelled sessions', async () => {
    const session = await repo.startSession({
      userId: 'user-1',
      commitmentId: 'commitment-1',
    })
    await repo.cancelSession(session.id)

    const today = new Date()
    const sessions = await repo.getSessionsForDay(today)
    expect(sessions).toHaveLength(0)
  })
})