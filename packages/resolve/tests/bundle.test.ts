import { describe, expect, it } from "vitest";
import { bundle, toLoader } from "../src/bundle";

describe("toLoader", () => {
  it.each([
    ["js", "js"],
    ["cjs", "js"],
    ["mjs", "js"],
    ["jsx", "jsx"],
    ["ts", "ts"],
    ["cts", "ts"],
    ["mts", "ts"],
    ["tsx", "tsx"],
    ["json", "json"],
    ["css", "css"],
    ["", "ts"],
    ["unknown", "ts"]
  ] as const)("maps %s to %s", (extension, loader) => {
    expect(toLoader(extension)).toBe(loader);
  });
});

describe("bundle", () => {
  it("bundles TypeScript module contents", async () => {
    const output = await bundle("export const answer: number = 42;\n", {
      originalInput: "entry.ts"
    });

    expect(output.text).toContain("answer");
    expect(output.text).toContain("42");
    expect(output.text).not.toContain(": number");
  });

  it("throws when the original input is not provided", async () => {
    await expect(bundle("export const answer = 42;")).rejects.toThrow(
      "The 'originalInput' option is required for bundling"
    );
  });
});
