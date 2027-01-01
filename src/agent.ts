import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, join, isAbsolute } from "node:path";
export type Target = "claude" | "codex";
export function resolveClient(
  target: Target,
  windows = process.platform === "win32",
  path = process.env.PATH ?? "",
) {
  const args =
    target === "claude"
      ? ["-p", "--no-session-persistence", "--tools", ""]
      : ["exec", "--ephemeral", "--sandbox", "read-only", "-"];
  if (windows) {
    for (const dir of path.split(";")) {
      if (!/^(?:[A-Za-z]:[\\/]|\\\\)/.test(dir)) continue;
      const native = join(dir, target + ".exe");
      if (existsSync(native)) return { bin: native, args };
      const installed = join(
        dir,
        "node_modules",
        "@anthropic-ai",
        "claude-code",
        "bin",
        "claude.exe",
      );
      if (target === "claude" && existsSync(installed))
        return { bin: installed, args };
      const entry = join(
        dir,
        "node_modules",
        target === "claude"
          ? "@anthropic-ai/claude-code/cli.js"
          : "@openai/codex/bin/codex.js",
      );
      if (existsSync(entry))
        return { bin: process.execPath, args: [entry, ...args] };
    }
  } else
    for (const dir of path.split(delimiter)) {
      const bin = join(dir, target);
      if (isAbsolute(dir) && existsSync(bin)) return { bin, args };
    }
  throw Error(
    target + " CLI missing. Install the official CLI and sign in first.",
  );
}
export async function forward(target: Target, prompt: string, model?: string) {
  if (!prompt.trim() || prompt.includes("\0"))
    throw Error("Expected non-empty text without NUL.");
  const { bin, args } = resolveClient(target);
  if (model) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/.test(model))
      throw Error("Invalid model name");
    args.splice(
      target === "codex" ? args.length - 1 : args.length,
      0,
      "--model",
      model,
    );
  }
  return new Promise<number>((resolve, reject) => {
    const p = spawn(bin, args, {
      stdio: ["pipe", "inherit", "inherit"],
      shell: false,
    });
    let failed = false;
    p.once("error", reject);
    p.stdin.on("error", () => {
      failed = true;
    });
    p.once("close", (code) =>
      resolve(code || (failed || code === null ? 1 : 0)),
    );
    p.stdin.end(prompt);
  });
}
