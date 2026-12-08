import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Готовые компоненты-шаблоны из components/ui взяты как есть: строгие правила
  // React Compiler к ним не применяем, чтобы не менять их проверенную логику.
  {
    files: ["components/ui/glass-folder-cards.tsx"],
    rules: { "react-hooks/refs": "off", "react-hooks/set-state-in-effect": "off" },
  },
  {
    files: ["components/ui/liquid-glass-tab-bar.tsx"],
    rules: { "react-hooks/exhaustive-deps": "off" },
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
