import { liveQuery } from 'dexie'
import type { Observable } from 'dexie'
import type { AppDb } from '../db'
import type { Commitment, CommitmentInput } from '../../../shared/models/commitment'
import { newUuid } from '../../../core/utils/uuid'
import { enqueueSyncOp } from './syncEnqueue'

/**
 * Commitment repository (spec §69). Local-first; every write is also
 * queued for cloud sync.
 */
export class CommitmentRepository {
  private readonly db: AppDb

  constructor(db: AppDb) {
    this.db = db
  }

  /** All commitments, active and inactive. */
  listAll(): Promise<Commitment[]> {
    return this.db.commitments.toArray()
  }

  /** Live stream of active commitments (drives UI reactivity). */
  watchActive(): Observable<Commitment[]> {
    return liveQuery(async () => {
      const all = await this.db.commitments.toArray()
      return all
        .filter((c) => c.active)
        .sort((a, b) => a.name.localeCompare(b.name))
    })
  }

  async getById(id: string): Promise<Commitment | undefined> {
    return this.db.commitments.get(id)
  }

  async createCommitment(
    userId: string,
    input: CommitmentInput,
  ): Promise<Commitment> {
    const now = new Date()
    const commitment: Commitment = {
      id: newUuid(),
      userId,
      name: input.name,
      description: input.description,
      emoji: input.emoji,
      colorIndex: input.colorIndex,
      weeklyTargetMinutes: input.weeklyTargetMinutes,
      active: true,
      createdAt: now,
      updatedAt: now,
    }
    await this.db.commitments.add(commitment)
    await enqueueSyncOp(this.db, {
      entityType: 'commitment',
      entityId: commitment.id,
      operation: 'create',
      payload: JSON.stringify(commitment),
    })
    return commitment
  }

  async updateCommitment(commitment: Commitment): Promise<void> {
    const updated: Commitment = { ...commitment, updatedAt: new Date() }
    await this.db.commitments.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'commitment',
      entityId: commitment.id,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }

  /** Soft-deactivate — never deletes (spec §21 policy). */
  async deactivate(id: string): Promise<void> {
    const existing = await this.db.commitments.get(id)
    if (!existing) return
    const updated: Commitment = { ...existing, active: false, updatedAt: new Date() }
    await this.db.commitments.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'commitment',
      entityId: id,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }
}