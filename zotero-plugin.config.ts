import { copyFile } from "node:fs/promises";
import { defineConfig } from "zotero-plugin-scaffold";
import pkg from "./package.json";
export default defineConfig({
  source: ["src", "addon"],
  dist: ".scaffold/build",
  name: pkg.config.addonName,
  id: pkg.config.addonID,
  xpiName: pkg.name,
  namespace: pkg.config.addonRef,
  build: {
    fluent: { dts: false },
    makeManifest: { enable: false },
    assets: ["addon/**/*.*"],
    hooks: {
      "build:copyAssets": ({ config }) =>
        copyFile("LICENSE", `${config.dist}/addon/LICENSE`),
    },
    define: { ...pkg.config, buildVersion: pkg.version },
    esbuildOptions: [
      {
        entryPoints: ["src/index.ts"],
        bundle: true,
        target: "firefox140",
        format: "iife",
        outfile: ".scaffold/build/addon/content/scripts/magpie.js",
      },
    ],
  },
});
