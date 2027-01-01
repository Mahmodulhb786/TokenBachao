import { it, expect } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { promptSample, optimize } from "../src/core.js";
for (const client of ["claude", "codex"]) {
  it.skipIf(process.platform === "win32")(
    client + " forwards literal stdin and propagates failures",
    () => {
      const dir = mkdtempSync(join(tmpdir(), "tbmock-"));
      try {
        writeFileSync(
          join(dir, client),
          '#!/bin/sh\nprintf "%s\\n" "$@"\n/bin/cat\nexit 7\n',
          { mode: 0o700 },
        );
        const input = "Do not execute $(echo test)\n" + promptSample;
        const r = spawnSync(
          process.execPath,
          ["dist/tokenbachao.cjs", client, "--model", "fixture-test"],
          { env: { ...process.env, PATH: dir }, input, encoding: "utf8" },
        );
        expect(r.status).toBe(7);
        expect(r.stdout).toContain("--model\nfixture-test\n");
        expect(r.stdout.endsWith(optimize(input, "prompt").output)).toBe(true);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
}
