# TokenBachao

![TokenBachao: Stop wasting AI tokens. Free, open source and runs locally.](https://github.com/user-attachments/assets/8366d19c-5560-463b-b527-a6a46eaf21f9)

If you’ve ever pasted a long API response into Claude Code or Codex just to ask about one field, you know how quickly the tokens add up. I built TokenBachao so you can see what’s taking up space and decide what to send.

In the built-in sample, the question stays the same. Removing extra spaces and line breaks from the JSON takes the prompt from **274 tokens to 155**. You can compare both versions side by side, offline.

Built by Er Mahmodul · [AI Spotlight website](https://getaispotlight.com/) · [AI Spotlight newsletter](https://getaispotlight.substack.com/) · [X](https://x.com/ermahmodul)

**[Follow the step-by-step guide with screenshots](docs/USER_GUIDE.md)** · [Try the example](docs/example.txt) · [Troubleshooting](docs/USER_GUIDE.md#8-troubleshooting)

[![TokenBachao running offline with the sample prompt reduced from 274 to 155 tokens](docs/images/first-run.png)](docs/USER_GUIDE.md)

## Try it with your own prompt

1. Open [GitHub Actions](https://github.com/Mahmodulhb786/TokenBachao/actions/workflows/test.yml) and choose a successful push. Download **TokenBachao-Windows** under **Artifacts** and unzip it. You’ll need to sign in to GitHub for the download.
2. Open `TokenBachao.html` in Chrome or Edge. The browser app also works on macOS and Linux. The sample runs as soon as you open it.
3. Click **Clear**, paste your prompt, choose **Smart prompt** and click **Optimize**.
4. Compare the two panels. **Copy result** copies the shorter version. **Save prompt** saves the original for the command-line tools.

The browser app runs on your device. It doesn’t need an API key or an internet connection.

## What changes?

**Safe** is the default. It removes whitespace outside JSON strings and leaves your prose and source code alone. For a mixed prompt, put the data in a fenced `json` block or end the prompt with `JSON:` on its own line followed by the data.

**Balanced** and **Aggressive** can fold repeated log messages and replace identical context blocks with a reference to the first copy. Read the result before using it, especially when the order or frequency of events matters.

| Example | Original tokens | After optimization |
| --- | ---: | ---: |
| Question with formatted JSON | 274 | 155 |
| Repeated context with Balanced selected | 146 | 91 |
| Request to copy text verbatim | 278 | 278 |

These examples use the `o200k_base` tokenizer. Your AI service may count tokens differently. [See the test results and limitations](docs/BENCHMARKS.md).

<details>
<summary>Which inputs does TokenBachao recognize?</summary>

- **Smart prompt** also accepts standalone JSON. It skips some requests that mention formatting or repetition. If every byte matters, keep the original.
- **JSON data** compacts valid JSON even when you care about its layout.
- **Logs** keeps the original in Safe mode. Balanced folds four or more identical consecutive status messages. Aggressive starts at two.
- In Smart prompt, use fenced `log` or `logs` blocks for logs. For repeated material, use `context` or `reference` blocks of at least 160 UTF-16 units. References count all fenced blocks in order.
- **Text / code** only counts tokens. The browser accepts up to 200,000 UTF-16 units and normalizes line endings.

</details>

## Use Claude Code or Codex on Windows

Double-click `Start.cmd`. Choose **1** to open the offline app or **4** to check which tools are installed.

Choose **2** for Claude Code or **3** for Codex. You’ll need Node.js 22 or newer and the corresponding CLI installed and signed in. Select a UTF-8 prompt file. For Codex, also select a trusted Git repository.

Review the preview and type `YES` to send the prompt through your account. The answer appears in the terminal. Normal usage limits and charges apply. Only prompts sent through this launcher or the CLI go through TokenBachao.

## Build from source

With Node.js 22 or newer, run these commands in the project folder to build the app and run the tests.

```sh
npm ci
npm run lint
npm test
```

Open `TokenBachao.html` or try the commands below. Replace `prompt.txt` with your file.

```sh
node dist/tokenbachao.cjs doctor
node dist/tokenbachao.cjs optimize prompt.txt --format prompt
node dist/tokenbachao.cjs diff prompt.txt --format prompt --mode balanced
node dist/tokenbachao.cjs claude prompt.txt --dry-run
node dist/tokenbachao.cjs codex prompt.txt --dry-run
node dist/tokenbachao.cjs benchmark
```

Both client examples use `--dry-run` so you can preview the prompt without sending it. Remove that flag to send it, or use `--confirm` with a file to review it first. Automatic forwarding uses Safe mode. Run Codex from a trusted Git checkout, using the full path to the script if needed.

- Leave out the filename to read UTF-8 input from stdin.
- Use `--model ID` to choose a model or `--disable prompt` to send the original.
- For local optimization, turn off individual rules with `--disable json`, `--disable repeat` or `--disable dedup`.
- Add `--record` to `optimize` or `diff` to save local counts. Run `node dist/tokenbachao.cjs stats` to see the totals.

Write output to a separate file so you keep your original.

## Feedback

Found a prompt that gets worse after compression? [Open an issue](https://github.com/Mahmodulhb786/TokenBachao/issues) with a small example and what changed. Please remove any private data first.


[MIT license](LICENSE) · [Third-party license](THIRD_PARTY_LICENSE.txt)
