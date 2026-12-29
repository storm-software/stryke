import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { load, loadSafe } from "../src/load";
import { isLoadReference } from "../src/type-checks";

let cwd: string;

beforeAll(async () => {
  cwd = await mkdtemp(join(tmpdir(), "stryke-load-"));
  const packagePath = join(cwd, "node_modules/@fixture/pkg");
  await mkdir(packagePath, { recursive: true });
  await mkdir(join(cwd, "nested"));

  await Promise.all([
    writeFile(
      join(packagePath, "package.json"),
      JSON.stringify({
        name: "@fixture/pkg",
        type: "module",
        exports: { ".": "./index.js", "./sub": "./sub.js" }
      })
    ),
    writeFile(
      join(packagePath, "index.js"),
      'import { basename } from "node:path";\nimport { value } from "./sub.js";\nexport default basename("/a/default");\nexport const named = value;'
    ),
    writeFile(
      join(packagePath, "sub.js"),
      'export const value = "named";\nexport default "sub";'
    ),
    writeFile(join(cwd, "spec.json"), '{"from":"json"}'),
    writeFile(join(cwd, "spec.yaml"), "from: yaml"),
    writeFile(join(cwd, "spec.toml"), 'from = "toml"'),
    writeFile(join(cwd, "value.ts"), 'export const value = "wrong directory";'),
    writeFile(
      join(cwd, "nested/value.ts"),
      'import { basename } from "node:path";\nexport const value: string = basename("/a/script");'
    ),
    writeFile(
      join(cwd, "nested/entry.ts"),
      'import { value } from "./value";\nexport default value;\nexport const named = `${value} named`;'
    )
  ]);
});

afterAll(async () => rm(cwd, { recursive: true, force: true }));

describe("load", () => {
  it.each([
    ["@fixture/pkg", "default"],
    ["@fixture/pkg#named", "named"],
    [{ file: "@fixture/pkg", export: "named" }, "named"],
    ["@fixture/pkg/sub", "sub"]
  ])("loads the package %j", async (reference, expected) => {
    expect(isLoadReference(reference)).toBe(true);
    await expect(load(reference, { cwd })).resolves.toBe(expected);
  });

  it.each([
    ["./spec.json", { from: "json" }],
    ["./spec.yaml", { from: "yaml" }],
    ["./spec.toml", { from: "toml" }],
    ["./nested/entry.ts", "script"],
    ["./nested/entry", "script"],
    ["./nested/entry.ts#named", "script named"]
  ])("loads the relative path %s", async (reference, expected) => {
    expect(isLoadReference(reference)).toBe(true);
    await expect(load(reference, { cwd })).resolves.toEqual(expected);
  });

  it("loads absolute paths and file URLs", async () => {
    const path = join(cwd, "nested/entry.ts");
    const url = pathToFileURL(path);

    for (const reference of [path, url, url.href]) {
      await expect(load(reference, { cwd })).resolves.toBe("script");
    }
  });

  it.each([
    "https://example.com:8080/spec.json",
    "https://example.com/spec.json?a=1;b=2",
    new URL("https://example.com/spec.json"),
    "github:main:owner/repo/spec.json",
    "github:owner/repo/spec.json@main"
  ])("loads the remote file %s", async reference => {
    const fetch = async () => new Response('{"from":"remote"}');

    await expect(load(reference, { cwd, fetch })).resolves.toEqual({
      from: "remote"
    });
  });

  it.each([
    "https://example.com/a.ts#named",
    new URL("https://example.com/a.ts#named")
  ])("loads remote scripts and their imports from %o", async reference => {
    const files: Record<string, string> = {
      "/a.ts": 'export { value as named } from "./b.ts";',
      "/b.ts": 'export const value: string = "remote";'
    };
    const fetch = async (input: string | URL | Request) =>
      new Response(files[new URL(String(input)).pathname]);

    await expect(load(reference, { cwd, fetch })).resolves.toBe("remote");
  });

  it("loads files and their imports from an asynchronous file system", async () => {
    const files: Record<string, string> = {
      "/virtual/spec.json": '{"from":"virtual"}',
      "/virtual/entry.ts":
        'import { value } from "./value";\nexport default value;',
      "/virtual/value.ts": 'export const value: string = "virtual";'
    };
    const unsupported = () => {
      throw new Error("Storage operation did not complete.");
    };
    const fs = {
      statSync: unsupported,
      promises: {
        stat: async (path: string) => {
          if (!files[path]) {
            throw new Error("ENOENT");
          }
          return { isFile: () => true };
        },
        readFile: async (path: string) => files[path]
      }
    } as any;

    await expect(load("/virtual/spec.json", { cwd, fs })).resolves.toEqual({
      from: "virtual"
    });
    await expect(load("/virtual/entry.ts", { cwd, fs })).resolves.toBe(
      "virtual"
    );
    await expect(load("./entry.ts", { cwd: "/virtual", fs })).resolves.toBe(
      "virtual"
    );
    await expect(load("/virtual/missing.ts", { cwd, fs })).rejects.toThrow(
      "missing.ts"
    );
  });

  it("reports missing modules and exports", async () => {
    await expect(load("@fixture/missing", { cwd })).rejects.toThrow(
      "@fixture/missing"
    );
    await expect(load("./missing.ts", { cwd })).rejects.toThrow("missing.ts");
    await expect(load("@fixture/pkg#missing", { cwd })).rejects.toThrow(
      'The export "missing" could not be resolved'
    );
    await expect(loadSafe("./missing.ts", { cwd })).resolves.toBeUndefined();
  });
});
