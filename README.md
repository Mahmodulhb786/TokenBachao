# TokenBachao

A local, open-source prompt optimizer for Claude Code and Codex. Compare what changes before you send it.

| Offline example | Before | After |
| --- | ---: | ---: |
| Prompt with structured JSON | 274 | 155 |
| Repeated context, opt-in | 146 | 91 |
| Formatting-sensitive request | 278 | 278 |

These are o200k_base input estimates from the included examples. See [evaluation results](docs/BENCHMARKS.md) for limitations.

**From a source checkout** use Node.js 22 or newer and run `npm ci` followed by `npm test` to generate the browser app and CLI. For a prebuilt copy, download the TokenBachao-Windows artifact from a successful GitHub Actions push run. The standalone HTML also runs on macOS and Linux.

## Start here

Extract the whole ZIP first. Open TokenBachao.html with Chrome or Edge. No setup or network is required to optimize locally. The first example runs automatically. Clear it, paste your prompt, choose Smart prompt and click Optimize. Compare the panels before using Copy result. Save prompt exports the original text for the Safe launcher.

### Windows launch

Double-click Start.cmd and choose 1 for the offline app or 4 to find the installed clients. Options 2 and 3 require Node.js 22+ on PATH and the official signed-in Claude Code or Codex CLI respectively. Choose a UTF-8 prompt file. For Codex select an existing trusted Git repository too. Review the escaped preview and type YES only if ready to send the displayed prompt to that service. Quota or billing can apply. The terminal displays the answer. The launcher does not install software, store credentials, or modify accounts.

### What shrinks?

- Smart prompt automatically compacts JSON inside triple-backtick json fences, standalone JSON or a final JSON payload after a label such as JSON: on its own line. It leaves free prose and code alone. Prompts with recognizable formatting or repetition requirements are skipped. This is a heuristic. Never use on signed or byte-sensitive data.
- In the browser or local CLI, Balanced and Aggressive can additionally fold identical adjacent status messages in log fences and reference repeated identical context or reference fences of at least 160 UTF-16 units. The first occurrence remains. Block references count every fence. Review these lossy modes manually.
- JSON data explicitly requests compaction regardless of formatting intent. Logs use run lengths of four in Balanced and two in Aggressive. Safe leaves standalone logs intact. Text / code counts only.
- Token counts are o200k_base estimates of selected content. Model counts and full-session consumption may differ. The browser handles 200,000 UTF-16 units and normalizes line endings.

### Command line

Run these from the extracted directory. Replace prompt.txt with your file. For Codex run from a trusted Git checkout and use the full path to the bundled script. Use --dry-run to preview without sending. Omitting --dry-run on a client command sends the prompt to your configured provider. Only Safe is allowed for automatic forwarding.

```sh
node dist/tokenbachao.cjs doctor
node dist/tokenbachao.cjs optimize prompt.txt --format prompt
node dist/tokenbachao.cjs diff prompt.txt --format prompt --mode balanced
node dist/tokenbachao.cjs claude prompt.txt --dry-run
node dist/tokenbachao.cjs codex prompt.txt --dry-run
node dist/tokenbachao.cjs benchmark
```

Omit the input file for UTF-8 stdin. Use --model ID to choose an available CLI model. Use --confirm with a file to preview and confirm. Use --disable prompt to forward unchanged. Local optimization accepts --disable json, --disable repeat and --disable dedup. Never redirect onto the source file. Use --record on local optimize or diff to save counts and stats to review totals.

### Development

The ready-to-run bundle needs no npm install. To rebuild use npm ci, npm run lint and npm test. Source entry points are in src. Tests, synthetic results and integration limits are in eval and docs. MIT for original code. Third-party notice included.
