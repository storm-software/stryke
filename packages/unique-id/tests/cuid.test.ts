import { describe, expect, it } from "vitest";
import { cuid } from "../src/cuid.ts";

describe("cuid.ts", () => {
  it("returns a url-safe id starting with a lowercase letter", () => {
    const value = cuid();

    expect(value).toMatch(/^[a-z][\w-]+$/);
    expect(value.length).toBeGreaterThan(20);
  });
});
