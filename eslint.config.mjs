import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  // Feature structure: components call hooks, hooks call the feature's api file, and only that uses the HTTP client.
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["tests/**"],
    rules: { "no-restricted-globals": ["error", ...["fetch", "XMLHttpRequest"].map((name) => ({ name, message: "Use axios: lib/http.ts for our API." }))] },
  },
  {
    files: ["app/**", "components/**", "features/*/components/**"],
    ignores: ["components/ui/**", "components/providers.tsx"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: ["axios", "@/lib/http", "@tanstack/react-query"].map((name) => ({ name, message: "Call the API through a hook in the feature's hooks folder." })),
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
