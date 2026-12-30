import js from "@eslint/js";
import playwright from "eslint-plugin-playwright";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      ".auth/**",
      "dist/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "no-console": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-non-null-assertion": "warn",
    },
  },
  {
    files: ["tests/**/*.spec.ts", "specs/**/*.spec.ts"],
    ...playwright.configs["flat/recommended"],
    rules: {
      ...playwright.configs["flat/recommended"].rules,
      "playwright/expect-expect": [
        "warn",
        { assertFunctionPatterns: ["^expect[A-Z]"] },
      ],
      "playwright/no-conditional-in-test": "warn",
      "playwright/no-focused-test": "error",
      "playwright/no-skipped-test": "warn",
      "playwright/valid-expect": "error",
      "playwright/no-wait-for-timeout": "error",
      "playwright/no-useless-await": "warn",
      "playwright/prefer-web-first-assertions": "warn",
      "playwright/no-networkidle": "error",
    },
  },
  {
    files: ["tests/e2e/**/*.spec.ts", "tests/e2e/**/*.data.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@pages",
              message:
                "Take page objects from @fixtures; import UI texts from @texts.",
            },
            {
              name: "@components",
              message:
                "Take page objects from @fixtures; import UI texts from @texts.",
            },
          ],
          patterns: [
            {
              group: ["**/app/ui/pages/**", "**/app/ui/components/**"],
              message:
                "Take page objects from @fixtures; import UI texts from @texts.",
            },
          ],
        },
      ],
    },
  },
);
