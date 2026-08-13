import { liveQuery } from 'dexie'
import type { Observable } from 'dexie'
import type { AppDb } from '../db'
import type { Task, TaskInput } from '../../../shared/models/task'
import { newUuid } from '../../../core/utils/uuid'
import { enqueueSyncOp } from './syncEnqueue'

/**
 * Task repository (spec §68). Completed tasks are archived, never
 * deleted (spec invariant #5).
 */
export class TaskRepository {
  private readonly db: AppDb

  constructor(db: AppDb) {
    this.db = db
  }

  /** Active (non-archived) tasks for a commitment. */
  async listForCommitment(commitmentId: string): Promise<Task[]> {
    // IndexedDB cannot index booleans, so `archived` is filtered in JS
    // (the `[commitmentId+archived]` compound index from spec doc `02`
    // is not representable with a boolean key).
    const tasks = (
      await this.db.tasks.where('commitmentId').equals(commitmentId).toArray()
    ).filter((t) => !t.archived)
    return tasks.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      if (a.dueDate !== undefined && b.dueDate !== undefined) {
        return a.dueDate.getTime() - b.dueDate.getTime()
      }
      return a.title.localeCompare(b.title)
    })
  }

  /** Live stream of active tasks for a commitment. */
  watchForCommitment(commitmentId: string): Observable<Task[]> {
    return liveQuery(() => this.listForCommitment(commitmentId))
  }

  /** Archived tasks for a commitment. */
  async listArchived(commitmentId: string): Promise<Task[]> {
    return (
      await this.db.tasks.where('commitmentId').equals(commitmentId).toArray()
    ).filter((t) => t.archived)
  }

  async getById(id: string): Promise<Task | undefined> {
    return this.db.tasks.get(id)
  }

  async createTask(userId: string, input: TaskInput): Promise<Task> {
    const now = new Date()
    const task: Task = {
      id: newUuid(),
      userId,
      commitmentId: input.commitmentId,
      title: input.title,
      notes: input.notes,
      dueDate: input.dueDate,
      completed: false,
      archived: false,
      source: 'local',
      createdAt: now,
      updatedAt: now,
    }
    await this.db.tasks.add(task)
    await enqueueSyncOp(this.db, {
      entityType: 'task',
      entityId: task.id,
      operation: 'create',
      payload: JSON.stringify(task),
    })
    return task
  }

  async updateTask(task: Task): Promise<void> {
    const updated: Task = { ...task, updatedAt: new Date() }
    await this.db.tasks.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'task',
      entityId: task.id,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }

  /**
   * Mark complete AND archive in one operation (spec §30 policy:
   * completion is explicit, never implied by tracked time).
   */
  async markComplete(taskId: string): Promise<void> {
    const existing = await this.db.tasks.get(taskId)
    if (!existing) return
    const updated: Task = {
      ...existing,
      completed: true,
      archived: true,
      updatedAt: new Date(),
    }
    await this.db.tasks.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'task',
      entityId: taskId,
      operation: 'markComplete',
      payload: JSON.stringify(updated),
    })
  }

  async moveToCommitment(taskId: string, newCommitmentId: string): Promise<void> {
    const existing = await this.db.tasks.get(taskId)
    if (!existing) return
    const updated: Task = {
      ...existing,
      commitmentId: newCommitmentId,
      updatedAt: new Date(),
    }
    await this.db.tasks.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'task',
      entityId: taskId,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }

  async archive(taskId: string): Promise<void> {
    const existing = await this.db.tasks.get(taskId)
    if (!existing) return
    const updated: Task = { ...existing, archived: true, updatedAt: new Date() }
    await this.db.tasks.put(updated)
    await enqueueSyncOp(this.db, {
      entityType: 'task',
      entityId: taskId,
      operation: 'update',
      payload: JSON.stringify(updated),
    })
  }
}