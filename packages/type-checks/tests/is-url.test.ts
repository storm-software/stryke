import { describe, expect, it } from "vitest";
import * as moduleExports from "../src/is-url.ts";

describe("is-url.ts exports", () => {
  it("loads module exports", () => {
    expect(moduleExports).toBeDefined();
    expect(typeof moduleExports).toBe("object");
  });
});

describe("isURL", () => {
  it.each([
    "https://example.com/config.json",
    "https://example.com/config.ts#default",
    "file:///tmp/config.json"
  ])("accepts the URL object %s", url => {
    expect(moduleExports.isURL(new URL(url))).toBe(true);
  });

  it.each(["https://example.com", {}, { href: "https://example.com" }, null])(
    "rejects %j",
    value => {
      expect(moduleExports.isURL(value)).toBe(false);
    }
  );
});
