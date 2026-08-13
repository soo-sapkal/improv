import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CommitmentRepository } from '../../../services/local_db/repositories/commitmentRepository'
import { deleteTestDb, openTestDb } from '../../helpers/testDb'
import type { AppDb } from '../../../services/local_db/db'

describe('CommitmentRepository', () => {
  let db: AppDb
  let repo: CommitmentRepository

  beforeEach(() => {
    db = openTestDb()
    repo = new CommitmentRepository(db)
  })

  afterEach(async () => {
    await deleteTestDb(db)
  })

  it('creates a commitment and lists it', async () => {
    const commitment = await repo.createCommitment('user-1', {
      name: 'College',
      emoji: '🎓',
      colorIndex: 1,
      weeklyTargetMinutes: 600,
    })

    const all = await repo.listAll()
    expect(all).toHaveLength(1)
    expect(all[0]?.id).toBe(commitment.id)
    expect(all[0]?.active).toBe(true)
  })

  it('queues a create op for sync', async () => {
    const commitment = await repo.createCommitment('user-1', {
      name: 'TARSR',
      emoji: '🚀',
      colorIndex: 0,
      weeklyTargetMinutes: 300,
    })

    const queued = await db.syncQueue.toArray()
    expect(queued).toHaveLength(1)
    expect(queued[0]?.entityId).toBe(commitment.id)
    expect(queued[0]?.entityType).toBe('commitment')
  })

  it('updates a commitment', async () => {
    const commitment = await repo.createCommitment('user-1', {
      name: 'College',
      emoji: '🎓',
      colorIndex: 1,
      weeklyTargetMinutes: 600,
    })

    await repo.updateCommitment({ ...commitment, name: 'College Work' })

    const stored = await repo.getById(commitment.id)
    expect(stored?.name).toBe('College Work')
  })

  it('deactivate soft-deactivates', async () => {
    const commitment = await repo.createCommitment('user-1', {
      name: 'College',
      emoji: '🎓',
      colorIndex: 1,
      weeklyTargetMinutes: 600,
    })

    await repo.deactivate(commitment.id)

    const stored = await repo.getById(commitment.id)
    expect(stored?.active).toBe(false)
  })
})