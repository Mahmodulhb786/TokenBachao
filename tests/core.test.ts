import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { count, optimize, cases, modes, sample } from "../src/core.js";
it("known count", () => expect(count("Hello")).toBe(1));
it("retains JSON values and escapes", () => {
  const obj = {
    s: '  न बदलें  "  text  🟢 ',
    nested: [false, null, 2],
    code: "\t  \n",
  };
  const r = optimize(JSON.stringify(obj, null, 4), "json");
  expect(JSON.parse(r.output)).toEqual(obj);
  expect(r.saved).toBeGreaterThan(0);
});
it("avoids number rounding, key loss or reordering", () =>
  expect(
    optimize('{    "n":  9999999999999999999,   "n":   1e99    }', "json")
      .output,
  ).toBe('{"n":9999999999999999999,"n":1e99}'));
for (const s of [
  "",
  "[broken",
  "if(a) {\n  return false;\n}",
  "a: |\n  hi\n  there",
  "NEVER edit /tmp/file: 9",
  "<|endoftext|>",
  "中文 বাংলা हिन्दी",
])
  it("preserves " + s, () => {
    for (const m of modes) expect(optimize(s, "json", m).output).toBe(s);
  });
it("does not change protected log lines", () => {
  for (const l of [
    "INFO ERROR 42",
    "DEBUG do not change",
    "WARN /src/test",
    "ERROR test failed",
  ]) {
    const s = (l + "\n").repeat(20);
    expect(optimize(s, "log", "aggressive").output).toBe(s);
  }
});
it("folds only when allowed", () => {
  const s = cases[1][1];
  expect(optimize(s, "log").output).toBe(s);
  expect(optimize(s, "log", "balanced").output).toContain(
    "ERROR worker 8 offline",
  );
  expect(optimize(s, "log", "aggressive", ["repeat"]).output).toBe(s);
  expect(optimize(sample, "json", "safe", ["json"]).output).toBe(sample);
});
it("never increases token counts", () => {
  for (const [, s, f] of cases)
    for (const m of modes)
      expect(optimize(s, f, m).after).toBeLessThanOrEqual(count(s));
});
it("processes long repeated data", () => {
  expect(
    optimize("INFO health check successful\n".repeat(4000), "log", "balanced")
      .saved,
  ).toBeGreaterThan(1000);
});
it("CLI handles stdin, files, and local history", () => {
  const d = mkdtempSync(join(tmpdir(), "tb-"));
  try {
    const file = join(d, "sample.json");
    writeFileSync(file, sample);
    const run = (...args: string[]) =>
      execFileSync(process.execPath, ["dist/cli.js", ...args], {
        input: sample,
        encoding: "utf8",
        env: { ...process.env, HOME: d, USERPROFILE: d },
      });
    expect(+run("count")).toBe(257);
    expect(run("optimize", file, "--format", "json", "--record")).toBe(
      optimize(sample, "json").output,
    );
    expect(readFileSync(file, "utf8")).toBe(sample);
    expect(run("stats")).toContain("119");
    expect(JSON.parse(run("diff")).original).toBe(sample);
    expect(run("doctor")).toContain("OK");
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}, 15000);
