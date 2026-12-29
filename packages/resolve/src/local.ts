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

import { resolve as resolveFile } from "@stryke/fs/resolve";
import { isValidPath } from "@stryke/path/is-valid-path";
import type { FileSystemInterfaceOptions } from "@stryke/types/fs";
import { stat as statFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { VALID_OBJECT_SOURCE_EXTENSIONS } from "./constants";

const RELATIVE_PATH_REGEX = /^\.{1,2}(?:[/\\]|$)/;

/**
 * Checks if a string is an absolute path, a package name, or a path that starts with `./` or `../`.
 */
export function isLocalPath(input: string): boolean {
  return RELATIVE_PATH_REGEX.test(input) || isValidPath(input);
}

export interface ResolveLocalFileOptions {
  paths: string[];
  extensions?: string[];
  conditions?: string[];
  fs?: FileSystemInterfaceOptions;
}

/**
 * Resolves a file path or package name to the path of a file.
 *
 * @remarks
 * Files are looked up here instead of with `mlly`, which resolves a relative path from the parent of a directory that has no trailing slash. The asynchronous methods of a custom file system are preferred, because one that is backed by asynchronous storage can not support the synchronous ones.
 *
 * @param reference - The file path or package name to resolve.
 * @param options - The options used to resolve the file.
 * @returns A promise that resolves to the path of the file.
 */
export async function resolveLocalFile(
  reference: string,
  options: ResolveLocalFileOptions
): Promise<string> {
  const { paths, extensions, conditions, fs } = options;

  if (!isAbsolute(reference) && !RELATIVE_PATH_REGEX.test(reference)) {
    return resolveFile(reference, {
      paths: [...paths],
      extensions,
      conditions,
      fs
    });
  }

  const stat = fs?.promises?.stat ?? fs?.statSync ?? statFile;
  const suffixes = (extensions ?? VALID_OBJECT_SOURCE_EXTENSIONS).map(
    extension => `.${extension.replace(/^\./, "")}`
  );

  for (const path of new Set(paths.map(base => resolve(base, reference)))) {
    for (const candidate of [
      path,
      ...suffixes.map(suffix => `${path}${suffix}`),
      ...suffixes.map(suffix => `${path}/index${suffix}`)
    ]) {
      try {
        if ((await stat(candidate)).isFile()) {
          return candidate;
        }
      } catch {
        // Try the next candidate
      }
    }
  }

  throw new Error(
    `Unable to find the file "${reference}". The following directories were searched: \n${paths.join("\n")}`
  );
}
