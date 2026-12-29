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
import { fetchRequest } from "@stryke/http/fetch";
import { isSetString } from "@stryke/type-checks/is-set-string";
import { isURL } from "@stryke/type-checks/is-url";
import { isURLString, isValidURL } from "@stryke/url/helpers";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { bundle } from "./bundle";
import { BUNDLE_EXTENSIONS } from "./constants";
import {
  extractGitHubReference,
  extractGitLabReference,
  findReferenceExtension
} from "./helpers";
import { isLocalPath, resolveLocalFile } from "./local";
import {
  isFileReference,
  isGitHubReference,
  isGitLabReference
} from "./type-checks";
import type {
  FilePathResolveOptions,
  GitHubReference,
  GitLabReference,
  InferResolveOptions,
  ResolveReference,
  URLReference,
  URLResolveOptions
} from "./types";

/**
 * Fetches the content of a URL and returns it as a string.
 *
 * @param reference - The URL to fetch. This can be either a string or a {@link URL} object.
 * @returns A promise that resolves to the content of the URL as a string.
 */
export async function resolveURL(
  reference: URLReference | URL,
  options: URLResolveOptions = {}
): Promise<string> {
  let value!: string;
  if (isSetString(reference)) {
    if (!isValidURL(reference)) {
      throw new Error(
        `The provided input "${reference}" is not a valid URL. Please provide a valid URL to fetch the file.`
      );
    }
    if (reference.startsWith("file://")) {
      throw new Error(
        `The provided input "${reference}" is a file URL. Please provide a valid HTTP or HTTPS URL to fetch the file.`
      );
    }

    value = reference;
  } else if (isURL(reference)) {
    value = reference.toString();
  } else {
    throw new Error(
      `The provided input "${String(reference)}" is not a valid string or URL. Please provide a valid URL to fetch the file.`
    );
  }

  const response = await (options.fetch ?? fetchRequest)(value, {
    headers: options.headers
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch the file from the URL "${value}". HTTP status: ${response.status} ${response.statusText}`
    );
  }

  return response.text();
}

/**
 * Resolve a file in a GitHub repository via a {@link GitHubReference} string.
 *
 * @remarks
 * A GitHub repository reference string, starting with either `"github:"` or `"gh:"`, an optional branch or tag, and optionally including a specific file path within the repository (for example: `"github:main:storm-software/stryke/packages/base/resolve/src/types.ts"`). It is also valid to provide the branch or tag after the file path (for example: `"github:storm-software/stryke/packages/resolve/src/types.ts@main"`).
 *
 * @param reference - The {@link GitHubReference} string to resolve.
 * @param options - Optional overrides for the fetch configuration.
 * @returns A promise that resolves to the content of the file as a string.
 */
export async function resolveGitHub(
  reference: GitHubReference,
  options: URLResolveOptions = {}
): Promise<string> {
  const { owner, repo, branch, filePath } = extractGitHubReference(reference);

  return resolveURL(
    `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(
      branch
    )}${
      filePath
        ? `/${filePath
            .split("/")
            .filter(Boolean)
            .map(segment => encodeURIComponent(segment))
            .join("/")}`
        : ""
    }`,
    options
  );
}

/**
 * Resolves a file in a GitLab repository via a {@link GitLabReference} string.
 *
 * @remarks
 * A GitLab repository reference string, starting with either `"gitlab:"` or `"gl:"`, an optional branch or tag, and optionally including a specific file path within the repository (for example: `"gitlab:master:storm-software/stryke/packages/resolve/src/types.ts"`). It is also valid to provide the branch or tag after the file path (for example: `"gitlab:storm-software/stryke/packages/resolve/src/types.ts@master"`).
 *
 * @param reference - The {@link GitLabReference} string to resolve.
 * @param options - Optional overrides for the fetch configuration.
 * @returns A promise that resolves to the content of the file as a string.
 */
export async function resolveGitLab(
  reference: GitLabReference,
  options: URLResolveOptions = {}
): Promise<string> {
  const { owner, repo, branch, filePath } = extractGitLabReference(reference);

  return resolveURL(
    `https://gitlab.com/${owner}/${repo}/-/raw/${encodeURIComponent(branch)}${
      filePath
        ? `/${filePath
            .split("/")
            .filter(Boolean)
            .map(segment => encodeURIComponent(segment))
            .join("/")}`
        : ""
    }`,
    options
  );
}

/**
 * Resolves a file path to its content as a string.
 *
 * @remarks
 * Valid inputs include the following two options:
 * 1. A file path string (for example: `"./src/types.ts"`).
 * 2. A TypeScript module name string (for example: `"@stryke/resolve"`), and optionally a specific module export from the package (for example: `"@stryke/resolve/some-module"`).
 *
 * @param reference - The file path or module name string to resolve.
 * @param options - Optional overrides for the file path resolution.
 */
export async function resolveFilePath(
  reference: string,
  options: FilePathResolveOptions = {}
): Promise<string> {
  return readLocalFile(await findLocalFile(reference, options), options);
}

async function findLocalFile(
  reference: string,
  options: FilePathResolveOptions
): Promise<string> {
  if (!isLocalPath(reference)) {
    throw new Error(
      `The provided input "${String(reference)}" is not a valid file path. Please provide a valid file path to resolve.`
    );
  }

  return resolveLocalFile(reference, {
    paths: [options.cwd ?? process.cwd()],
    extensions: options.resolveExtensions,
    conditions: options.conditions,
    fs: options.fs
  });
}

async function readLocalFile(
  path: string,
  options: FilePathResolveOptions
): Promise<string> {
  return options.fs?.promises?.readFile
    ? options.fs.promises.readFile(path, "utf8")
    : readFile(path, "utf8");
}

/**
 * Resolves a file reference to its content as a string.
 *
 * @remarks
 * The `ResolveReference` type can be one of the following variants:
 * - A file path string (for example: `"./src/types.ts"`).
 * - A URL string (for example: `"https://example.com/config.json"`).
 * - A GitHub repository reference string, starting with either `"github:"` or `"gh:"`, an optional branch or tag, and optionally including a specific file path within the repository (for example: `"github:main:storm-software/stryke/packages/base/resolve/src/types.ts"`). It is also valid to provide the branch or tag after the file path (for example: `"github:storm-software/stryke/packages/resolve/src/types.ts@main"`).
 * - A GitLab repository reference string, starting with either `"gitlab:"` or `"gl:"`, an optional branch or tag, and optionally including a specific file path within the repository (for example: `"gitlab:master:storm-software/stryke/packages/resolve/src/types.ts"`). It is also valid to provide the branch or tag after the file path (for example: `"gitlab:storm-software/stryke/packages/resolve/src/types.ts@master"`).
 * - A TypeScript module name string (for example: `"@stryke/resolve"`), and optionally a specific module export from the package (for example: `"@stryke/resolve/some-module"`).
 * - A {@link URL} object, which represents a URL to fetch the file from.
 *
 * @param reference - The file reference to resolve. This can be either a string or a {@link FileReference} object.
 * @param options - Optional overrides for the file resolution.
 * @returns A promise that resolves to the content of the file as a string.
 */
export async function resolve(
  reference: ResolveReference,
  options: InferResolveOptions<typeof reference> = {}
): Promise<string> {
  let file!: string;
  if (isFileReference(reference)) {
    file = reference.file;
  } else if (isSetString(reference) || isURL(reference)) {
    file = reference.toString();
  } else {
    throw new Error(
      `The provided input "${String(reference)}" is not a valid string, URL, or FileReference. Please provide a valid input to resolve.`
    );
  }

  if (file.startsWith("file:")) {
    file = fileURLToPath(file);
  }

  let content!: string;
  let originalInput: ResolveReference = file;
  if (isValidURL(file) || isURLString(file)) {
    originalInput = new URL(file);
    content = await resolveURL(originalInput, options);
  } else if (isGitHubReference(file)) {
    content = await resolveGitHub(file, options);
  } else if (isGitLabReference(file)) {
    content = await resolveGitLab(file, options);
  } else if (isLocalPath(file)) {
    originalInput = await findLocalFile(file, options);
    content = await readLocalFile(originalInput, options);
  } else {
    throw new Error(
      `The provided input "${String(reference)}" could not be resolved. Please provide a valid input to resolve.`
    );
  }

  if (
    !options.skipBundle &&
    BUNDLE_EXTENSIONS.includes(
      options.extension ?? findReferenceExtension(file)
    )
  ) {
    return bundle(content, {
      ...omit(options, ["extension", "skipBundle"]),
      originalInput
    }).then(result => result.text);
  }

  return content;
}

/**
 * Safely resolves a file reference to its content as a string.
 *
 * @param reference - The file reference to resolve. This can be either a string or a {@link FileReference} object.
 * @param options - Optional overrides for the ESBuild configuration.
 * @returns A promise that resolves to the content of the file as a string, or `undefined` if the resolution fails.
 */
export async function resolveSafe(
  reference: ResolveReference,
  options?: InferResolveOptions<typeof reference>
): Promise<string | undefined> {
  try {
    return await resolve(reference, options);
  } catch {
    return undefined;
  }
}
