import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const esbuildPath = require.resolve("esbuild", { paths: [process.env.PI_HERDR_BUILD_TOOLS || fileURLToPath(new URL("..", import.meta.url))] });
const { build } = require(esbuildPath);
await build({
  entryPoints: [fileURLToPath(new URL("../src/index.ts", import.meta.url))],
  outfile: fileURLToPath(new URL("../dist/index.ts", import.meta.url)),
  bundle: true, platform: "node", format: "esm", target: "node22",
  nodePaths: [dirname(dirname(dirname(esbuildPath)))],
  external: ["@earendil-works/*"], legalComments: "inline",
  banner: { js: "// Generated from local source by scripts/build.mjs. Do not edit." }
});
