import coreWebVitals from "eslint-config-next/core-web-vitals"
import nextTypescript from "eslint-config-next/typescript"

// eslint-config-next v16 ships flat config arrays; spread them directly.
export default [
  ...coreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // The codebase passes query results around as `any`; converting 300+
      // call sites is out of scope. Tracked as warnings on purpose.
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/ban-ts-comment": "warn",
      // French copy contains unescaped apostrophes throughout the UI text.
      "react/no-unescaped-entities": "warn",
      // The React Compiler-era hook rules flag pre-compiler patterns; keep
      // them visible until the components are revisited.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/error-boundaries": "warn",
      "react-hooks/incompatible-library": "warn",
    },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "scripts/**",
      "next-env.d.ts",
      "vitest.shims.d.ts",
    ],
  },
]
