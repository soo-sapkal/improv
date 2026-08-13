import { describe, expect, it } from "vitest";
import {
  COMMITMENT_COLORS,
  MAX_COMMITMENT_COLOR_INDEX,
} from "../core/constants/app_constants";

describe("app constants", () => {
  it("exposes the 8-colour commitment palette", () => {
    expect(COMMITMENT_COLORS).toHaveLength(8);
  });

  it("MAX_COMMITMENT_COLOR_INDEX matches the palette length", () => {
    expect(MAX_COMMITMENT_COLOR_INDEX).toBe(COMMITMENT_COLORS.length - 1);
  });
});
