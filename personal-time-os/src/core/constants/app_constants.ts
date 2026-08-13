/**
 * App-wide constants. Centralised so values stay consistent across
 * the codebase (spec §58 visual hierarchy, commitment palette).
 */
export const APP_NAME = "Personal Time OS";

/**
 * Commitment palette — index by `Commitment.colorIndex`.
 * Mirrors AppTheme.commitmentColors from the original spec.
 */
export const COMMITMENT_COLORS = [
  "#6366f1", // 0 Indigo
  "#22c55e", // 1 Green
  "#f59e0b", // 2 Amber
  "#ec4899", // 3 Pink
  "#14b8a6", // 4 Teal
  "#f97316", // 5 Orange
  "#8b5cf6", // 6 Violet
  "#06b6d4", // 7 Cyan
] as const;

export const MAX_COMMITMENT_COLOR_INDEX = COMMITMENT_COLORS.length - 1;

export const DEFAULT_EMOJI = "📌";

export const WEEK_START_DAY = 1; // Monday (spec §23)
