/**
 * Typed application error. Errors are classified (spec §71) so UI and
 * sync layers can react to specific failures without string matching.
 */
export class AppError extends Error {
  readonly code: ErrorCode

  constructor(message: string, code: ErrorCode) {
    super(message)
    this.name = 'AppError'
    this.code = code
  }
}

export const ErrorCodes = {
  singleActiveSession: 'single_active_session',
  notAuthenticated: 'not_authenticated',
  network: 'network',
  authExpired: 'auth_expired',
  database: 'database',
} as const

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]