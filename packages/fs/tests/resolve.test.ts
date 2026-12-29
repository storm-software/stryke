import { describe, expect, it } from "vitest";
import * as moduleExports from "../src/resolve.ts";

describe("resolve.ts exports", () => {
  it("loads module exports", () => {
    expect(moduleExports).toBeDefined();
    expect(typeof moduleExports).toBe("object");
  });
});

describe("resolve", () => {
  it.each([undefined, ["ts"], [".ts"]])(
    "resolves a path without its extension using extensions %j",
    async extensions => {
      const options = { paths: [import.meta.dirname], extensions };
      const expected = expect.stringMatching(/fs\/tests\/resolve\.test\.ts$/);

      await expect(
        moduleExports.resolve("./resolve.test", options)
      ).resolves.toEqual(expected);
      expect(moduleExports.resolveSync("./resolve.test", options)).toEqual(
        expected
      );
    }
  );
});
