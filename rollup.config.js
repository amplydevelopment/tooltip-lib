import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import postcss from "rollup-plugin-postcss";

export default [
  // Main ESM bundle
  {
    input: "src/index.ts",
    output: {
      file: "dist/tooltip.js",
      format: "esm",
      sourcemap: true,
    },
    plugins: [
      resolve(),
      typescript({
        tsconfig: "./tsconfig.json",
      }),
      postcss({
        extract: "tooltip.css",
        minimize: false,
      }),
    ],
  },
  // Minified ESM bundle
  {
    input: "src/index.ts",
    output: {
      file: "dist/tooltip.min.js",
      format: "esm",
      sourcemap: true,
    },
    plugins: [
      resolve(),
      typescript({
        tsconfig: "./tsconfig.json",
        declaration: false,
        declarationDir: undefined,
      }),
      postcss({
        extract: "tooltip.min.css",
        minimize: true,
      }),
      terser(),
    ],
  },
];
