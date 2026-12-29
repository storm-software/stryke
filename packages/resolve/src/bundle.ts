/* -------------------------------------------------------------------

                       🗲 Storm Software - Stryke

 This code was released as part of the Stryke project. Stryke
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/stryke.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/stryke
 Documentation:            https://docs.stormsoftware.com/projects/stryke
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

import { omit } from "@stryke/helpers/omit";
import { isRelativePath } from "@stryke/path/is-type";
import { joinPaths } from "@stryke/path/join-paths";
import { replacePath } from "@stryke/path/replace";
import { isURL } from "@stryke/type-checks/is-url";
import { isURLString, isValidURL } from "@stryke/url/helpers";
import type { Loader, OutputFile, Plugin } from "esbuild";
import { build } from "esbuild";
import { isBuiltin } from "node:module";
import { dirname, isAbsolute } from "node:path";
import { JS_EXTENSIONS, JSON_EXTENSIONS, TS_EXTENSIONS } from "./constants";
import {
  extractGitHubReference,
  extractGitLabReference,
  findReferenceExtension
} from "./helpers";
import { resolveLocalFile } from "./local";
import { resolve } from "./resolve";
import { isGitHubReference, isGitLabReference } from "./type-checks";
import type {
  BundleOptions,
  ResolveReference,
  URLResolveOptions
} from "./types";

/**
 * Maps a file extension to an esbuild {@link Loader}.
 *
 * @remarks
 * Follows esbuild's default extension → loader mapping
 * (see https://esbuild.github.io/api/#loader and https://esbuild.github.io/content-types/).
 * Extensions like `mjs`/`cjs` are not themselves loaders — they resolve to `js`;
 * `mts`/`cts` resolve to `ts`.
 *
 * @param fileExtension - Extension without a leading dot (e.g. `"ts"`, `"mjs"`).
 * @returns The matching esbuild loader, defaulting to `"ts"`.
 */
export function toLoader(fileExtension: string): Loader {
  if (JS_EXTENSIONS.includes(fileExtension)) {
    return "js";
  }
  if (fileExtension === "jsx") {
    return "jsx";
  }
  if (TS_EXTENSIONS.includes(fileExtension)) {
    return "ts";
  }
  if (fileExtension === "tsx") {
    return "tsx";
  }
  if (JSON_EXTENSIONS.includes(fileExtension)) {
    return "json";
  }
  if (fileExtension === "css") {
    return "css";
  }

  return "ts";
}

/**
 * Rewrites type-only imports/exports so esbuild still walks them while collecting the original TypeScript sources for schema generation.
 */
function rewriteTypeOnlyImports(source: string) {
  return source
    .replace(/\bimport\s+type\s+/g, "import ")
    .replace(/\bexport\s+type\s+\*\s+from/g, "export * from")
    .replace(/\bexport\s+type\s+\{/g, "export {");
}

function isLocalInput(input: ResolveReference): input is string {
  return (
    !isURL(input) &&
    !isURLString(input) &&
    !isGitHubReference(input) &&
    !isGitLabReference(input)
  );
}

export function plugin(
  options: BundleOptions & { originalInput: ResolveReference }
): Plugin {
  const isLocalFile = isLocalInput(options.originalInput);

  return {
    name: "stryke",
    setup(build) {
      build.onResolve({ filter: /.*/ }, async args => {
        let path = args.path;
        if (isBuiltin(path)) {
          return { path, external: true };
        }

        if (isLocalFile) {
          path = await resolveLocalFile(path, {
            // Imports are relative to the file that contains them, so its directory comes first.
            paths: [
              isAbsolute(args.importer) ? dirname(args.importer) : undefined,
              args.resolveDir,
              options.cwd
            ].filter(Boolean) as string[],
            extensions: options.resolveExtensions,
            conditions: options.conditions,
            fs: options.fs
          });
        } else if (isRelativePath(path)) {
          if (
            isURL(options.originalInput) ||
            isURLString(options.originalInput)
          ) {
            path = new URL(
              path,
              isValidURL(args.importer)
                ? args.importer
                : options.originalInput.toString()
            ).href;
          } else if (isGitHubReference(options.originalInput)) {
            const { owner, repo, branch, filePath } = extractGitHubReference(
              isGitHubReference(args.importer)
                ? args.importer
                : options.originalInput
            );
            const directory = filePath?.includes("/")
              ? filePath.slice(0, filePath.lastIndexOf("/"))
              : "";

            path = `github:${owner}/${repo}/${joinPaths(directory, path)}@${branch}`;
          } else if (isGitLabReference(options.originalInput)) {
            const { owner, repo, branch, filePath } = extractGitLabReference(
              isGitLabReference(args.importer)
                ? args.importer
                : options.originalInput
            );
            const directory = filePath?.includes("/")
              ? filePath.slice(0, filePath.lastIndexOf("/"))
              : "";

            path = `gitlab:${owner}/${repo}/${joinPaths(directory, path)}@${branch}`;
          }
        } else {
          return;
        }

        return { path, namespace: !options.fs ? "stryke" : undefined };
      });

      build.onLoad(
        { filter: /.*/, namespace: !options.fs ? "stryke" : undefined },
        async args => {
          const contents = await resolve(args.path, {
            ...options,
            skipBundle: true
          });

          return {
            contents: rewriteTypeOnlyImports(contents),
            loader: toLoader(findReferenceExtension(args.path))
          };
        }
      );
    }
  };
}

/**
 * Bundle a type definition to a module.
 *
 * @param file - The file path to bundle.
 * @param options - Optional overrides for the ESBuild configuration.
 * @returns A promise that resolves to the bundled module.
 */
export async function bundle(
  contents: string,
  options: BundleOptions & { originalInput?: ResolveReference } = {}
): Promise<OutputFile> {
  if (!options.originalInput) {
    throw new Error(
      "The 'originalInput' option is required for bundling. Please provide the original input to resolve."
    );
  }

  const fileExtension = findReferenceExtension(
    options.originalInput.toString()
  );
  const loader = toLoader(fileExtension);

  const result = await build({
    platform: "node",
    format: "esm",
    ...omit(options as typeof options & URLResolveOptions, [
      "cwd",
      "extension",
      "fetch",
      "fs",
      "headers",
      "originalInput",
      "plugins",
      "skipBundle"
    ]),
    logLevel: "silent",
    stdin: {
      contents: rewriteTypeOnlyImports(contents),
      resolveDir:
        isLocalInput(options.originalInput) && isAbsolute(options.originalInput)
          ? dirname(options.originalInput)
          : options.cwd,
      sourcefile: options.cwd
        ? replacePath(options.cwd, options.originalInput.toString())
        : options.originalInput.toString(),
      loader
    },
    write: false,
    sourcemap: false,
    splitting: false,
    treeShaking: true,
    bundle: true,
    packages: "bundle",
    keepNames: true,
    metafile: false,
    absWorkingDir: options.cwd,
    plugins: [
      ...(options.plugins
        ? Array.isArray(options.plugins)
          ? options.plugins
          : [options.plugins]
        : []),
      plugin({ ...options, originalInput: options.originalInput })
    ]
  });
  if (result.errors.length > 0) {
    throw new Error(
      `Failed to bundle ${String(options.originalInput)}: ${result.errors
        .map(error => error.text)
        .join(", ")}`
    );
  }

  if (!result.outputFiles || result.outputFiles.filter(Boolean).length === 0) {
    throw new Error(
      `No output files generated for ${String(
        options.originalInput
      )}. Please check the configuration and try again.`
    );
  }

  return result.outputFiles.filter(Boolean)[0]!;
}
