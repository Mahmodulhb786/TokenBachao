import { build } from "esbuild";
import { readFileSync, writeFileSync, chmodSync } from "node:fs";
const r = await build({
  entryPoints: ["src/web.ts"],
  bundle: true,
  write: false,
  minify: true,
  platform: "browser",
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const license = readFileSync("node_modules/gpt-tokenizer/LICENSE", "utf8");
writeFileSync(
  "TokenBachao.html",
  readFileSync("index.html", "utf8").replace("/*BUNDLE*/", () => js) +
    "\n<!-- gpt-tokenizer\n" +
    license +
    "-->",
);
chmodSync("dist/cli.js", 0o755);
await build({
  entryPoints: ["src/cli.ts"],
  bundle: true,
  platform: "node",
  target: "node22",
  outfile: "dist/tokenbachao.cjs",
  format: "cjs",
  minify: true,
});
