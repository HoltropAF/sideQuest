import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default tseslint.config(
  { ignores: ["dist", "e2e/.output"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Stored rows and map data are untyped; typing them is separate work.
      "@typescript-eslint/no-explicit-any": "off",
      // Effects here deliberately list the values that should re-run them.
      "react-hooks/exhaustive-deps": "off",
    },
  },
  { files: ["e2e/**/*.cjs"], extends: [js.configs.recommended], languageOptions: { sourceType: "commonjs", globals: { ...globals.node, ...globals.browser } } },
  { files: ["public/sw.js"], extends: [js.configs.recommended], languageOptions: { globals: globals.serviceworker } },
  { files: ["public/boot.js"], extends: [js.configs.recommended], languageOptions: { globals: globals.browser } },
);
