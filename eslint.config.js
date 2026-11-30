import tseslint from "typescript-eslint";

export default [
  { ignores: ["node_modules/", "coverage/", "packages/db/migrations/", "evidence/"] },
  ...tseslint.configs.recommended,
];
