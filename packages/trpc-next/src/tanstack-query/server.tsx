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

import type { MaybePromise } from "@stryke/types";
import type { QueryClientConfig } from "@tanstack/react-query";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { AnyTRPCRouter, inferRouterContext } from "@trpc/server";
import type { TRPCQueryOptions } from "@trpc/tanstack-react-query";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import defu from "defu";
import type React from "react";
import { cache } from "react";
import "server-only";
import { createQueryClient } from "../shared";

/**
 * Create a TRPC Tanstack Query server.
 *
 * @example
 * ```tsx title="app/api/trpc/route.tsx"
 * import { createTRPCTanstackQueryServer } from "@trpc-next/tanstack-query/server";
 * import { z } from "zod";
 * import { createRouter } from "@trpc/server";
 *
 * const router = createRouter().query("hello", {
 *   input: z.object({
 *     name: z.string()
 *   }),
 *   resolve({ input }) {
 *     return `Hello, ${input.name}!`;
 *   }
 * });
 *
 * const { trpc, HydrateClient } = createTRPCTanstackQueryServer({
 *   router,
 *   headers: async () => new Headers()
 * });
 * ```
 *
 * @param headers - A function that returns the headers for the TRPC context.
 * @param router - The TRPC router to use for the server.
 * @param createContext - A function that creates the context for the TRPC server.
 * @param queryClientConfig - Optional configuration for the Tanstack Query client.
 * @returns An object containing the TRPC context and a component to hydrate the client state.
 */
export function createTRPCTanstackQueryServer<
  TRouter extends AnyTRPCRouter,
  TContext extends inferRouterContext<TRouter> = inferRouterContext<TRouter>
>(
  headers: () => Promise<Headers>,
  router: TRouter,
  createContext: () => MaybePromise<TContext> = () => ({}) as TContext,
  queryClientConfig: Partial<QueryClientConfig> = {}
) {
  const _createContext = cache(async (): Promise<TContext> => {
    const context = await Promise.resolve(createContext());

    const _headers = new Headers(await headers());
    _headers.set("x-trpc-source", "rsc");

    return defu(
      {
        headers: Object.fromEntries(_headers)
      },
      context
    ) as TContext;
  });

  /**
   * Create a stable getter for the query client that
   * will return the same client during the same request.
   */
  const getQueryClient = cache(() => createQueryClient(queryClientConfig));

  const trpc = createTRPCOptionsProxy({
    router,
    queryClient: getQueryClient,
    ctx: _createContext
  });

  return {
    trpc,
    HydrateClient: (props: { children: React.ReactNode }) => {
      const dehydratedState = dehydrate(getQueryClient());

      return (
        <HydrationBoundary state={dehydratedState}>
          {props.children}
        </HydrationBoundary>
      );
    },
    prefetch: <T extends ReturnType<TRPCQueryOptions<any>>>(
      queryOptions: T
    ) => {
      const queryClient = getQueryClient();
      if (queryOptions.queryKey[1]?.type === "infinite") {
        void queryClient.prefetchInfiniteQuery(queryOptions as any);
      } else {
        void queryClient.prefetchQuery(queryOptions);
      }
    }
  };
}
