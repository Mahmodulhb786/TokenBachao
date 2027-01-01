#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { readFileSync, appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  cases,
  optimize,
  formats,
  modes,
  count,
  type Format,
  type Mode,
} from "./core.js";
import { forward, resolveClient } from "./agent.js";
async function main() {
  const {
    values: v,
    positionals: [cmd, file, ...extra],
  } = parseArgs({
    allowPositionals: true,
    options: {
      mode: { type: "string", default: "safe" },
      format: { type: "string", default: "text" },
      disable: { type: "string", multiple: true },
      record: { type: "boolean" },
      model: { type: "string" },
      confirm: { type: "boolean" },
      "dry-run": { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (!cmd || v.help) {
    console.log(
      "tokenbachao count|optimize|diff [file] [--format text|json|log|prompt] [--mode safe|balanced|aggressive] [--disable json|repeat|dedup|prompt] [--record]\ntokenbachao claude|codex [file] [--dry-run] [--model ID] (safe prompt only)\ntokenbachao stats|benchmark|doctor\nOmit file to read UTF-8 stdin. Logs require balanced or aggressive to fold lines.",
    );
    return;
  }
  if (
    extra.length ||
    !formats.includes(v.format as Format) ||
    !modes.includes(v.mode as Mode) ||
    v.disable?.some((x) => !["json", "repeat", "dedup", "prompt"].includes(x))
  )
    throw Error("Invalid options. Use --help.");
  const dir = join(homedir(), ".tokenbachao"),
    history = join(dir, "counts.ndjson");
  if (cmd === "doctor") {
    if (count("Hello") !== 1) throw Error("Tokenizer check failed");
    for (const c of ["claude", "codex"] as const) {
      try {
        console.log(c, resolveClient(c).bin);
      } catch {
        console.log(c, "unavailable");
      }
    }
    console.log(process.platform, process.version, "o200k_base OK");
    return;
  }
  if (cmd === "stats") {
    let data = "";
    try {
      data = readFileSync(history, "utf8");
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    let before = 0,
      after = 0,
      runs = 0;
    for (const row of data.split("\n").filter(Boolean)) {
      const r = JSON.parse(row);
      before += r.before;
      after += r.after;
      runs++;
    }
    console.log({ runs, before, after, saved: before - after });
    return;
  }
  if (cmd === "benchmark") {
    count("warmup");
    console.table(
      cases.map(([name, s, f, m]) => {
        const t = performance.now();
        const { before, after, saved, percent } = optimize(s, f, m);
        return {
          name,
          before,
          after,
          saved,
          percent,
          ms: +(performance.now() - t).toFixed(2),
        };
      }),
    );
    console.log("Peak RSS KiB", process.resourceUsage().maxRSS);
    return;
  }
  if (!["count", "optimize", "diff", "claude", "codex"].includes(cmd))
    throw Error("Unknown command. Use --help.");
  const s = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    readFileSync(file ?? 0),
  );
  if (cmd === "count") {
    console.log(count(s));
    return;
  }
  if (cmd === "claude" || cmd === "codex") {
    if (!s.trim() || s.includes("\0")) throw Error("Empty or invalid prompt");
    if (v.mode !== "safe" || !["text", "prompt"].includes(v.format))
      throw Error("Automatic forwarding is restricted to safe prompts.");
    const r = optimize(s, "prompt", "safe", v.disable);
    console.error("o200k_base estimate", r.before, "→", r.after, r.reason);
    if (v["dry-run"]) {
      process.stdout.write(r.output);
      return;
    }
    if (v.record) throw Error("--record is for local optimization only.");
    if (v.confirm) {
      if (!file) throw Error("Review requires a prompt file");
      console.error(
        "Prompt for " + cmd + " (escaped for terminal safety):",
        JSON.stringify(r.output),
      );
      const rl = createInterface({
        input: process.stdin,
        output: process.stderr,
      });
      try {
        if (
          (await rl.question(
            "Send via " + cmd + " using your account quota? Type YES to send: ",
          )) !== "YES"
        ) {
          console.error("Cancelled");
          return;
        }
      } finally {
        rl.close();
      }
    }
    process.exitCode = await forward(cmd, r.output, v.model);
    return;
  }
  const { output, before, after, percent, reason } = optimize(
    s,
    v.format as Format,
    v.mode as Mode,
    v.disable,
  );
  if (v.record) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    appendFileSync(history, JSON.stringify({ before, after }) + "\n", {
      mode: 0o600,
    });
  }
  if (cmd === "diff")
    console.log(
      JSON.stringify(
        { original: s, optimized: output, before, after, percent, reason },
        null,
        2,
      ),
    );
  else {
    process.stdout.write(output);
    console.error(
      before + " → " + after + " tokens (" + percent + "% saved). " + reason,
    );
  }
}
main().catch((e) => {
  console.error((e as Error).message);
  process.exitCode = 1;
});
