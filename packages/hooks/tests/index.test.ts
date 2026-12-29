import { describe, expect, it, vi } from "vitest";
import * as moduleExports from "../src/index.ts";

// react-native ships Flow source, which Vite cannot parse
vi.mock("react-native", () => ({ Keyboard: {} }));

describe("index.ts exports", () => {
  it("loads module exports", () => {
    expect(moduleExports).toBeDefined();
    expect(typeof moduleExports).toBe("object");
  });
});
