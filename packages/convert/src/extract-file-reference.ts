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

import { isSetObject } from "@stryke/type-checks/is-set-object";
import { isSetString } from "@stryke/type-checks/is-set-string";
import type {
  FileReference,
  FileReferenceInput
} from "@stryke/types/configuration";

const URL_REGEX = /^[a-z][a-z\d+.-]*:\/\//i;

// A URL can contain ":" and ";", so only a fragment can name the export.
const URL_EXPORT_REGEX = /^([^#]+)#(.*)$/;

// An export name can not contain a path separator, which keeps drive letters and references such as "github:owner/repo/file.ts" intact.
const EXPORT_REGEX = /^(.+?)[:#;]([^:#;/\\]*)$/;

/**
 * Parse a file reference input into a {@link FileReference} object
 *
 * @example
 * ```ts
 * extractFileReference("./src/types/env.ts#EnvConfiguration"); // Returns: { file: "./src/types/env.ts", export: "EnvConfiguration" }
 * extractFileReference({ file: "./src/types/env.ts", export: "EnvConfiguration" }); // Returns: { file: "./src/types/env.ts", export: "EnvConfiguration" }
 * extractFileReference("./src/types/env.ts"); // Returns: { file: "./src/types/env.ts" }
 * extractFileReference("https://example.com/env.ts#EnvConfiguration"); // Returns: { file: "https://example.com/env.ts", export: "EnvConfiguration" }
 * extractFileReference({ file: "./src/types/env.ts" }); // Returns: { file: "./src/types/env.ts" }
 * extractFileReference(123); // Returns: undefined
 * extractFileReference({}); // Returns: undefined
 * extractFileReference(""); // Returns: undefined
 * ```
 *
 * @param input - The file reference input to parse, which can be either a string or an object
 * @returns The parsed file reference object, or `undefined` if the parameter is not a valid file reference
 */
export function extractFileReference(
  input: FileReferenceInput
): FileReference | undefined {
  if (isSetString(input)) {
    const match = (
      URL_REGEX.test(input) ? URL_EXPORT_REGEX : EXPORT_REGEX
    ).exec(input);
    if (match) {
      return {
        file: match[1]!,
        export: match[2]!
      };
    }

    return {
      file: input
    };
  }

  if (isSetObject(input)) {
    return {
      file: input.file,
      export: input.export
    };
  }

  return undefined;
}
