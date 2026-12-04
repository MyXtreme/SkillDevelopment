import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

/** Packages must never reach into an app. */
const NO_APP_IMPORTS = {
  group: ["**/apps/**", "@myx/myx*"],
  message: "Packages must not depend on apps.",
};

/** Pure packages (domain logic, utils) stay framework-free. */
const NO_REACT = {
  group: ["react", "react-dom", "react/*", "react-redux", "@reduxjs/*"],
  message: "This package is framework-free: no React or Redux.",
};

/**
 * Shared flat config for every MyX workspace.
 * - kind "app":      React app (Vite fast refresh rules).
 * - kind "react":    React package (ui, hooks, shell, input).
 * - kind "pure":     framework-free package (typing-core, utils).
 */
export function myxConfig({ kind = "react", ignores = [] } = {}) {
  const isReact = kind !== "pure";
  const restricted = kind === "app" ? [] : [NO_APP_IMPORTS];
  if (kind === "pure") restricted.push(NO_REACT);

  return defineConfig([
    globalIgnores(["dist", "node_modules", "coverage", ...ignores]),
    {
      files: ["**/*.{ts,tsx}"],
      extends: [
        js.configs.recommended,
        tseslint.configs.recommended,
        ...(isReact ? [reactHooks.configs.flat.recommended] : []),
        ...(kind === "app" ? [reactRefresh.configs.vite] : []),
      ],
      languageOptions: {
        globals: isReact ? globals.browser : globals["shared-node-browser"],
      },
      rules: {
        ...(restricted.length > 0 && {
          "no-restricted-imports": ["error", { patterns: restricted }],
        }),
      },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/__tests__/**"],
      rules: { "no-restricted-imports": "off" },
    },
  ]);
}

export default myxConfig;
