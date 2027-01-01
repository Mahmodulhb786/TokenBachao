import { compressPrompt } from "./prompt.js";
import { encode } from "gpt-tokenizer/encoding/o200k_base";
export const count = (s: string) =>
  encode(s, { disallowedSpecial: new Set<string>() }).length;
export const modes = ["safe", "balanced", "aggressive"] as const;
export type Mode = (typeof modes)[number];
export const formats = ["text", "json", "log", "prompt"] as const;
export type Format = (typeof formats)[number];
export const sample = JSON.stringify(
  Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    project: "Atlas",
    checks: { build: true, lint: true, test: i !== 4 },
    message: i === 4 ? "Do not deploy until tests pass." : "Ready",
  })),
  null,
  4,
);
export function optimize(
  input: string,
  format: Format = "text",
  mode: Mode = "safe",
  disabled: string[] = [],
) {
  const before = count(input);
  let output = input,
    reason =
      "Original preserved. Choose JSON for structured data or Logs for terminal output.";
  if (format === "prompt") {
    const r = compressPrompt(
      input,
      mode,
      disabled,
      (s, f) => optimize(s, f, mode, disabled).output,
    );
    output = r.output;
    reason = r.reason;
  }
  if (format === "json" && !disabled.includes("json")) {
    try {
      JSON.parse(input);
      // Strip only JSON whitespace outside strings. Preserve duplicate keys and numeric lexemes.
      output = input.replace(/"(?:[^"\\]|\\.)*"|[ \t\n\r]+/g, (m) =>
        m.startsWith('"') ? m : "",
      );
      reason = "JSON whitespace removed. All literal values retained.";
    } catch {
      reason = "Invalid JSON. Original preserved.";
    }
  }
  if (format === "log") {
    reason =
      "Safe mode preserves raw logs. Balanced can fold repeated status lines.";
    if (mode !== "safe" && !disabled.includes("repeat")) {
      const lines = input.split("\n"),
        result: string[] = [];
      let folded = 0;
      for (let i = 0; i < lines.length;) {
        const line = lines[i];
        let j = i + 1;
        while (j < lines.length && lines[j] === line) j++;
        const eligible =
          /^(?:\[INFO\]|INFO|DEBUG|TRACE)\s/i.test(line) &&
          !/error|warn|fail|fatal|exception|panic|denied|timeout|must|never|\bno[t]?\b/i.test(
            line,
          );
        if (eligible && j - i >= (mode === "balanced" ? 4 : 2)) {
          result.push("[×" + (j - i) + " consecutive copies] " + line);
          folded++;
        } else for (let k = i; k < j; k++) result.push(line);
        i = j;
      }
      output = result.join("\n");
      reason = folded
        ? folded +
          " repeated status groups folded. Lossy layout. Review before use."
        : "No eligible repeats. Original preserved.";
    }
  }
  let after = output === input ? before : count(output);
  if (
    after >= before &&
    (reason.startsWith("JSON whitespace") || output !== input)
  ) {
    output = input;
    after = before;
    reason = "No token savings. Original preserved.";
  }
  return {
    output,
    before,
    after,
    saved: before - after,
    percent: before ? Math.round((1000 * (before - after)) / before) / 10 : 0,
    reason,
  };
}
export const cases: [string, string, Format, Mode][] = [
  ["Pretty JSON", sample, "json", "safe"],
  [
    "Repeated INFO",
    "INFO health check passed in worker pool\n".repeat(50) +
      "ERROR worker 8 offline",
    "log",
    "balanced",
  ],
  ["Plain instructions", "Do not change this.  इसे मत बदलो।", "text", "safe"],
  ["Compact data", '{"key":123}', "json", "safe"],
  [
    "Mixed log",
    "INFO ready\nERROR timed out\nDEBUG starting",
    "log",
    "balanced",
  ],
];

export const promptSample =
  "Which project failed its test? Return the ID and message only.\n```json\n" +
  sample +
  "\n```";
const ref =
  "```context\n" +
  "The north region uses the Atlas staging cluster. Requests go through the blue gateway. ".repeat(
    4,
  ) +
  "\n```";
cases.push(
  ["Mixed prompt", promptSample, "prompt", "safe"],
  [
    "Shared context",
    "Identify the gateway.\n" + ref + "\nSecond source:\n" + ref,
    "prompt",
    "balanced",
  ],
  ["Protected", "Copy verbatim.\n" + promptSample, "prompt", "safe"],
);
