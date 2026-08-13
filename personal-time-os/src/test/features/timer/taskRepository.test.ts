import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TaskRepository } from '../../../services/local_db/repositories/taskRepository'
import { deleteTestDb, openTestDb } from '../../helpers/testDb'
import type { AppDb } from '../../../services/local_db/db'

describe('TaskRepository', () => {
  let db: AppDb
  let repo: TaskRepository

  beforeEach(() => {
    db = openTestDb()
    repo = new TaskRepository(db)
  })

  afterEach(async () => {
    await deleteTestDb(db)
  })

  it('creates a task and lists it for its commitment', async () => {
    const task = await repo.createTask('user-1', {
      commitmentId: 'c1',
      title: 'Finish assignment',
    })

    const tasks = await repo.listForCommitment('c1')
    expect(tasks).toHaveLength(1)
    expect(tasks[0]?.id).toBe(task.id)
  })

  it('does not list tasks of other commitments', async () => {
    await repo.createTask('user-1', { commitmentId: 'c1', title: 'A' })
    await repo.createTask('user-1', { commitmentId: 'c2', title: 'B' })

    const tasks = await repo.listForCommitment('c1')
    expect(tasks).toHaveLength(1)
    expect(tasks[0]?.title).toBe('A')
  })

  it('sorts incomplete tasks before completed ones', async () => {
    const first = await repo.createTask('user-1', {
      commitmentId: 'c1',
      title: 'Zulu',
    })
    const second = await repo.createTask('user-1', {
      commitmentId: 'c1',
      title: 'Alpha',
    })
    await repo.markComplete(first.id)

    const tasks = await repo.listForCommitment('c1')
    expect(tasks.map((t) => t.id)).toEqual([second.id])
  })

  it('markComplete archives the task', async () => {
    const task = await repo.createTask('user-1', {
      commitmentId: 'c1',
      title: 'Done',
    })

    await repo.markComplete(task.id)

    const stored = await repo.getById(task.id)
    expect(stored?.completed).toBe(true)
    expect(stored?.archived).toBe(true)

    const active = await repo.listForCommitment('c1')
    expect(active).toHaveLength(0)

    const archived = await repo.listArchived('c1')
    expect(archived).toHaveLength(1)
  })

  it('moveToCommitment reassigns a task', async () => {
    const task = await repo.createTask('user-1', {
      commitmentId: 'c1',
      title: 'Move me',
    })

    await repo.moveToCommitment(task.id, 'c2')

    const stored = await repo.getById(task.id)
    expect(stored?.commitmentId).toBe('c2')
    expect(await repo.listForCommitment('c1')).toHaveLength(0)
    expect(await repo.listForCommitment('c2')).toHaveLength(1)
  })
})