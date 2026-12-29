import { describe, expect, it } from "vitest";
import * as moduleExports from "../src/extract-file-reference.ts";

describe("extract-file-reference.ts exports", () => {
  it("loads module exports", () => {
    expect(moduleExports).toBeDefined();
    expect(typeof moduleExports).toBe("object");
  });
});

describe("extractFileReference", () => {
  it.each([
    ["./src/env.ts", { file: "./src/env.ts" }],
    ["./src/env.ts#Env", { file: "./src/env.ts", export: "Env" }],
    ["./src/env.ts:Env", { file: "./src/env.ts", export: "Env" }],
    ["./src/env.ts;Env", { file: "./src/env.ts", export: "Env" }],
    ["@scope/pkg#named", { file: "@scope/pkg", export: "named" }],
    ["C:/src/env.ts", { file: "C:/src/env.ts" }],
    ["C:\\src\\env.ts:Env", { file: "C:\\src\\env.ts", export: "Env" }],
    [
      "https://example.com:8080/env.json?a=1;b=2",
      { file: "https://example.com:8080/env.json?a=1;b=2" }
    ],
    [
      "https://example.com/env.ts#Env",
      { file: "https://example.com/env.ts", export: "Env" }
    ],
    ["file:///src/env.ts#Env", { file: "file:///src/env.ts", export: "Env" }],
    [
      "github:main:owner/repo/env.ts",
      { file: "github:main:owner/repo/env.ts" }
    ],
    [
      "github:owner/repo/env.ts@main#Env",
      { file: "github:owner/repo/env.ts@main", export: "Env" }
    ]
  ])("parses %s", (input, expected) => {
    expect(moduleExports.extractFileReference(input)).toEqual(expected);
  });
});
