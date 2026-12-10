import preset from "@hobby-maxxing/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...preset,
  globalIgnores(["output/**", ".playwright-cli/**"]),
]);
