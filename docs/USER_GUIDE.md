# How to use TokenBachao

Start with the browser app. You can compare both versions of a prompt without signing in to an AI service or spending any tokens. The five screenshots here come from the running app in offline Chromium.

[Download](#1-get-the-app) · [Try a prompt](#2-try-a-prompt) · [Read the results](#3-check-what-changed) · [Logs](#4-shorten-a-log) · [Windows](#6-send-a-prompt-from-windows) · [Command line](#7-use-the-command-line) · [Troubleshooting](#8-troubleshooting)

## 1. Get the app

1. Sign in to GitHub and open [Test and build](https://github.com/Mahmodulhb786/TokenBachao/actions/workflows/test.yml).
2. Choose a recent **push** to **main** with a green check. On the run’s **Summary** page, scroll down to **Artifacts**.
3. Download **TokenBachao-Windows**. On Windows, right-click the ZIP and choose **Extract All**. On macOS or Linux, use your usual archive tool.
4. Open **TokenBachao.html** in Chrome or Edge. The same HTML file works on all three systems. You can disconnect from the internet now.

The sample opens automatically. Look for **274** under Original and **155** under Optimized. If you see a list of source files instead, you downloaded the source ZIP. Follow [Build from source](../README.md#build-from-source) or download the artifact above.

![First launch with Smart prompt and Safe selected. The sample saves 119 tokens.](images/first-run.png)

## 2. Try a prompt

Click **Clear**. Select **Smart prompt** and **Safe**, then paste this example into **Original**. Keep the question above the data and put `JSON:` on a line of its own.

```text
Which test failed? Reply with its name only.
JSON:
[
    {
        "name": "login",
        "passed": true
    },
    {
        "name": "checkout",
        "passed": false
    }
]
```

The right panel stays empty until you click **Optimize**. Editing the input clears the old result so you won’t accidentally copy it.

![The checkout example in Original before optimization. The result panel is empty.](images/paste.png)

## 3. Check what changed

Click **Optimize**. In this example, **48** tokens become **30**. That saves **18 tokens**, or **37.5%** of the input. A trailing newline can change your count slightly.

![The shorter prompt keeps the question, login result and failed checkout result.](images/compare.png)

Before you copy, check that the question still asks for the name only and that `checkout` still has `"passed":false`. TokenBachao prepares the prompt. The AI service you choose answers it.

- **Copy result** copies the optimized text. Paste it into your preferred chat and review it before sending.
- **Save prompt** downloads the original as `prompt.txt`. Use this for the Windows launcher, which applies Safe mode itself.
- **Load sample** replaces your input with a demo for the selected format. Save your own text first.

The estimates use `o200k_base` for the visible input. Model instructions, history, tools and replies can all affect actual usage. A 37.5% reduction here doesn’t mean 37.5% more messages on your plan.

## 4. Shorten a log

Click **Clear**, choose **Logs**, select **Balanced**, then click **Load sample**. The demo runs automatically. For your own log, paste it and click **Optimize**.

![Fifty identical health checks become one labeled entry. ERROR worker 8 offline stays visible.](images/logs.png)

The sample repeats the same health check 50 times. The result shows the repeat count and keeps `ERROR worker 8 offline`. This deliberately repetitive example saves 95.3%. A short log with different messages may save nothing.

| Choose | What happens |
| --- | --- |
| Safe | Keeps every log line. Start here when debugging. |
| Balanced | Folds runs of four or more identical eligible status lines. |
| Aggressive | Starts at two identical eligible lines. Check the result carefully. |

Only certain status prefixes qualify, including INFO, DEBUG and TRACE. Keep the original for timing, precise locations or incident reports.

## 5. Choose the right format

| Your input | Select | What to expect |
| --- | --- | --- |
| A question with data | Smart prompt | Compacts labeled or fenced JSON while keeping surrounding text. |
| A valid JSON object or array alone | JSON data | Removes extra whitespace outside strings. Formatting changes even if whitespace matters to you. |
| Terminal output | Logs | Choose Balanced or Aggressive to fold repeats. |
| A paragraph, code or YAML | Text / code | Counts tokens and keeps the text intact. |

For mixed prompts, wrap data with three backticks and a label. The closing backticks go on their own line.

````text
Which task needs attention?
```json
{
    "task": "backup",
    "status": "failed"
}
```
Keep the answer under ten words.
````

Use `log` for a log block. In Balanced or Aggressive mode, identical `context` or `reference` blocks of at least 160 UTF-16 units can also be shortened. The first copy stays in place. Later copies point back to its block number. Check references before sending.

### Why you might see 0%

Try adding `Copy verbatim.` above the checkout example. Smart prompt detects a possible formatting requirement and leaves all 52 tokens alone.

![A request to copy verbatim keeps all 52 tokens and displays a preservation notice.](images/protected.png)

The check can miss unusual wording. If you need the exact bytes, spacing or a digital signature, use the original file. Browser text boxes can normalize line endings.

## 6. Send a prompt from Windows

Skip this section if you only want to copy and paste. To use the launcher, install [Node.js](https://nodejs.org/) 22 or newer and sign in to [Claude Code](https://code.claude.com/docs/en/quickstart) or [Codex CLI](https://developers.openai.com/codex/cli/).

1. In the browser app, click **Save prompt**. Remember where you saved `prompt.txt`.
2. In the extracted folder, double-click **Start.cmd**. Press **4** to check which clients it can find. Reopen the launcher after the check.
3. Press **2** for Claude Code or **3** for Codex. Select your original UTF-8 text, Markdown or JSON file. For Codex, also choose a trusted Git project.
4. Read the preview. A displayed `\n` represents a line break. Type **YES** and press Enter to send. Press Enter without typing YES to cancel.
5. Read the answer in the terminal. Your provider’s normal quota, privacy settings and charges apply.

The launcher uses Safe mode even if you selected another mode in the browser. It starts a separate request. It cannot change your existing chat history or automatically process other chats. Claude launches without built-in tools and Codex uses a read-only sandbox.

## 7. Use the command line

Open a terminal in the extracted folder. These examples use [example.txt](example.txt) from the repository. If you downloaded the build artifact, save the example as `prompt.txt` in the extracted folder first.

```sh
node dist/tokenbachao.cjs doctor
node dist/tokenbachao.cjs count prompt.txt
node dist/tokenbachao.cjs optimize prompt.txt --format prompt
node dist/tokenbachao.cjs diff prompt.txt --format prompt
```

To preview what each client would receive without contacting either service, use these commands.

```sh
node dist/tokenbachao.cjs claude prompt.txt --dry-run
node dist/tokenbachao.cjs codex prompt.txt --dry-run
```

Both previews returned the same 30-token prompt in the checkout example. To send, replace `--dry-run` with `--confirm` and review the prompt. Without either flag the client sends immediately. Run Codex from a trusted Git project and use the full paths to the script and prompt if they live elsewhere.

These commands show how to process a log, check local history and run the benchmarks.

```sh
node dist/tokenbachao.cjs optimize build.log --format log --mode balanced --record
node dist/tokenbachao.cjs stats
node dist/tokenbachao.cjs benchmark
```

Replace `build.log` with your file. Only `--record` saves counts to `~/.tokenbachao/counts.ndjson`. The history contains token totals. The browser keeps no history. Never redirect output to your original file.

## 8. Troubleshooting

| Problem | What to try |
| --- | --- |
| No download link | Sign in to GitHub and open a recent successful push. Older artifacts can expire. |
| The browser shows source code | Extract the ZIP and open the built TokenBachao.html file locally. |
| The counters show dots | Click Optimize after editing the input or changing a setting. |
| Copy fails | Select the right panel’s text and press Ctrl+C or Command+C. |
| The JSON stays unchanged | Check for trailing commas, missing quotes or an unclosed fence. Try JSON data for a standalone object. |
| The input is too long | Use the CLI for more than 200,000 UTF-16 units or split the data at complete record boundaries. |
| A client says unavailable | Check the client installation and PATH, reopen the terminal, and run doctor again. |
| A result looks wrong | Keep the original. [Report a small example](https://github.com/Mahmodulhb786/TokenBachao/issues) with the selected format and mode. Remove private data first. |

[Back to the README](../README.md) · [How we tested](BENCHMARKS.md) · [Privacy](SECURITY.md)
