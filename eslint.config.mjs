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

import { defineConfig } from "@storm-software/eslint";

Error.stackTraceLimit = Number.POSITIVE_INFINITY;

const config = defineConfig(
  {
    name: "stryke",
    nx: {
      moduleBoundaries: false
    },
    ignores: ["packages/capnp/schemas/**", "**/*.{spec,test}.ts"]
  },
  {
    // The project service is created once per run, so this must cover every TS
    // file for the tsdown configs (which no tsconfig includes) to be parsed.
    name: "stryke/tsdown-configs",
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            "*.?([cm])[jt]s?(x)",
            "packages/*/tsdown*.config.ts"
          ],
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 32
        }
      }
    }
  }
);

export default config;
