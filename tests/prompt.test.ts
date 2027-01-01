import { it, expect } from "vitest";
import { optimize, promptSample, sample, cases } from "../src/core.js";
import { execFileSync, spawnSync } from "node:child_process";
const compact = JSON.stringify(JSON.parse(sample));
const safe = (s: string) => optimize(s, "prompt");
it("preserves every byte outside the JSON body", () => {
  const mixed =
    "Do not ship 10.50 to /etc/a. हिंदी\r\n```ts\nlet x = '  ';\n```\n" +
    promptSample +
    "\nReturn one ID.";
  expect(safe(mixed).output).toBe(mixed.replace(sample, compact));
  expect(safe(safe(mixed).output).saved).toBe(0);
});
it("retains Windows fence separators", () => {
  const s = promptSample.replaceAll("\n", "\r\n");
  expect(safe(s).output).toBe(
    s.split("\r\n").slice(0, 2).join("\r\n") + "\r\n" + compact + "\r\n```",
  );
});
for (const p of [
  "Copy verbatim",
  "Check indentation",
  "What is on line 3?",
  "Return the raw bytes",
  "Count spaces",
  "Compute checksum",
  "हूबहू",
])
  it("guards " + p, () => {
    const s = p + "\n" + promptSample;
    expect(safe(s).output).toBe(s);
  });
for (const suffix of ["\n```", "\n~~~", "\n  ```json\n[]", "\n```js\n```json"])
  it("fails closed for ambiguous boundaries " + suffix, () => {
    expect(safe(promptSample + suffix).output).toBe(promptSample + suffix);
  });
it("preserves arbitrary prose and prompts that include source code", () => {
  for (const x of [
    "Never omit numbers. ".repeat(200),
    "\n```python\n" + sample + "\n```",
    "JSON:\n" + sample + "\nDo not remove.",
    "```json\n{invalid}\n```",
  ])
    expect(safe(x).output).toBe(x);
});
it("handles labeled data", () => {
  const label = "Analyze.\nInput JSON:\n";
  expect(safe(label + sample).output).toBe(label + compact);
});
it("references exact repeated context only when requested", () => {
  const s = cases.find((c) => c[0] === "Shared context")![1];
  expect(safe(s).output).toBe(s);
  expect(optimize(s, "prompt", "balanced").output).toContain("block 1 above");
  expect(optimize(s, "prompt", "balanced", ["dedup"]).output).toBe(s);
  expect(
    optimize(s.replace("Atlas", "Jupiter"), "prompt", "balanced").output,
  ).not.toContain("block 1 above");
});
it("folds fenced logs only on request", () => {
  const s = "```log\n" + cases[1][1] + "\n```";
  expect(safe(s).output).toBe(s);
  const r = optimize(s, "prompt", "balanced");
  expect(r.output).toContain("ERROR worker 8 offline");
  expect(r.saved).toBeGreaterThan(0);
});
it("round trips 250 structured payloads", () => {
  for (let i = 0; i < 250; i++) {
    const obj = {
      id: i,
      name: "\\n  /नमस्ते/" + i,
      text: 'a " b \\ c 💚',
      ok: i % 2 === 0,
      data: [null, [i, 1e-9]],
    };
    const o = JSON.stringify(obj, null, 2);
    expect(JSON.parse(safe("JSON:\n" + o).output.slice(6))).toEqual(obj);
  }
});
for (const agent of ["claude", "codex"]) {
  it(agent + " dry-run works without client", () => {
    const output = execFileSync(
      process.execPath,
      ["dist/tokenbachao.cjs", agent, "--dry-run"],
      {
        input: promptSample,
        encoding: "utf8",
        env: { ...process.env, PATH: "" },
      },
    );
    expect(output).toBe(safe(promptSample).output);
  });
  it(agent + " rejects risky mode, empty inputs and missing client", () => {
    for (const [input, opts] of [
      [promptSample, ["--mode", "balanced"]],
      ["", []],
      ["hi", []],
    ] as [string, string[]][]) {
      const r = spawnSync(
        process.execPath,
        ["dist/tokenbachao.cjs", agent, ...opts],
        { input, env: { ...process.env, PATH: "" } },
      );
      expect(r.status).toBe(1);
      expect(r.stdout.length).toBe(0);
    }
  });
}
it("allows cancelling a Windows-style send before invoking any client", () => {
  const r = spawnSync(
    process.execPath,
    ["dist/tokenbachao.cjs", "codex", "README.md", "--confirm"],
    { input: "NO\n", env: { ...process.env, PATH: "" }, encoding: "utf8" },
  );
  expect(r.status).toBe(0);
  expect(r.stderr).toContain("Cancelled");
});
