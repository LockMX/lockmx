import { describe, expect, test } from "vitest";
import { stepIndex } from "@/lib/site/step-index";

// Moving between the photos of the viewer (spec 007, T5), which wraps around.
describe("stepIndex", () => {
  test("moves forward and back by one", () => {
    expect(stepIndex(1, 1, 4)).toBe(2);
    expect(stepIndex(2, -1, 4)).toBe(1);
  });

  test("goes from the last to the first, and from the first to the last", () => {
    expect(stepIndex(3, 1, 4)).toBe(0);
    expect(stepIndex(0, -1, 4)).toBe(3);
  });

  test("stays on the only one", () => {
    expect(stepIndex(0, 1, 1)).toBe(0);
    expect(stepIndex(0, -1, 1)).toBe(0);
  });
});
