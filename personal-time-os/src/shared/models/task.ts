import type { TaskSource } from './enums'

/**
 * A task — a specific piece of work under a commitment (spec §14).
 * Completed tasks are archived, never deleted (spec invariant #5).
 */
export interface Task {
  /** Client-generated UUID. */
  id: string
  userId: string
  commitmentId: string
  title: string
  notes?: string
  dueDate?: Date
  completed: boolean
  archived: boolean
  /** 'local' | 'microsoft_todo' (MS fields added in Phase 6). */
  source: TaskSource
  createdAt: Date
  updatedAt: Date
}

export type TaskInput = {
  commitmentId: string
  title: string
  notes?: string
  dueDate?: Date
}