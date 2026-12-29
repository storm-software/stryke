import { describe, expect, it, vi } from "vitest";
import * as moduleExports from "../src/index.ts";

// server-only throws unless imported from a React Server Component
vi.mock("server-only", () => ({}));

describe("index.ts exports", () => {
  it("loads module exports", () => {
    expect(moduleExports).toBeDefined();
    expect(typeof moduleExports).toBe("object");
  });
});
