import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "{packages,tools}/*/vite.config.{mjs,js,ts,mts}",
      "{packages,tools}/*/vitest.config.{mjs,js,ts,mts}"
    ]
  }
});
