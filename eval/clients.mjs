import { createServer } from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { promptSample, optimize } from "../dist/core.js";

const d = mkdtempSync(join(tmpdir(), "tb-"));
execFileSync("git", ["init", "-q"], { cwd: d });
const requests = [];
const server = createServer(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;
  const obj = JSON.parse(body || "{}");
  requests.push(obj);
  const message = "LOCAL_TEST_OK";
  if (req.url.includes("responses")) {
    const item = {
      id: "msg_123",
      type: "message",
      role: "assistant",
      status: "completed",
      content: [{ type: "output_text", text: message, annotations: [] }],
    };
    const response = {
      id: "resp_123",
      object: "response",
      created_at: 1700000000,
      status: "completed",
      model: "gpt-5",
      output: [item],
      usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
    };
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const e of [
      {
        type: "response.created",
        response: { ...response, status: "in_progress", output: [] },
      },
      {
        type: "response.output_item.added",
        output_index: 0,
        item: { ...item, content: [] },
      },
      {
        type: "response.output_text.delta",
        output_index: 0,
        content_index: 0,
        item_id: item.id,
        delta: message,
      },
      { type: "response.output_item.done", output_index: 0, item },
      { type: "response.completed", response },
    ])
      res.write("event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n");
    res.end();
    return;
  }
  const msg = {
    type: "message",
    role: "assistant",
    id: "msg_123",
    model: "claude-sonnet-4-5",
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  };
  if (obj.stream) {
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const e of [
      { type: "message_start", message: msg },
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "text", text: "" },
      },
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "text_delta", text: message },
      },
      { type: "content_block_stop", index: 0 },
      {
        type: "message_delta",
        delta: { stop_reason: "end_turn", stop_sequence: null },
        usage: { output_tokens: 1 },
      },
      { type: "message_stop" },
    ])
      res.write("event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n");
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      ...msg,
      content: [{ type: "text", text: message }],
      stop_reason: "end_turn",
    }),
  );
});
server.listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = "http://127.0.0.1:" + server.address().port;
writeFileSync(
  join(d, "config.toml"),
  'model_provider="fixture"\nmodel="gpt-5"\n[model_providers.fixture]\nname="local fixture"\nbase_url="' +
    url +
    '/v1"\nwire_api="responses"\n',
);
try {
  for (const client of ["claude", "codex"]) {
    requests.length = 0;
    const child = spawn(
      process.execPath,
      [resolve("dist/tokenbachao.cjs"), client],
      {
        cwd: d,
        timeout: 25000,
        env: {
          PATH: process.env.PATH,
          HOME: d,
          CODEX_HOME: d,
          CLAUDE_CONFIG_DIR: d,
          ANTHROPIC_BASE_URL: url,
          ANTHROPIC_API_KEY: "test-only",
          CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
          DISABLE_AUTOUPDATER: "1",
        },
      },
    );
    let out = "",
      err = "";
    child.stdout.on("data", (b) => (out += b));
    child.stderr.on("data", (b) => (err += b));
    child.stdin.end(promptSample);
    const code = await new Promise((r) => child.once("close", r));
    const expected = optimize(promptSample, "prompt").output;
    const wire = JSON.stringify(requests);
    const sent = wire.includes(JSON.stringify(expected).slice(1, -1));
    console.log(client, {
      code,
      sent,
      requests: requests.length,
      reply: out.trim().slice(-80),
    });
    if (code !== 0 || !sent) console.log(err.slice(-650));
    if (
      code !== 0 ||
      !sent ||
      !out.includes("LOCAL_TEST_OK") ||
      wire.includes(JSON.stringify(promptSample).slice(1, -1))
    )
      process.exitCode = 1;
  }
} finally {
  server.close();
  rmSync(d, { recursive: true, force: true });
}
