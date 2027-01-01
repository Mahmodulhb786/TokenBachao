# Validation report · 1 January 2027

40 automated tests passed on Linux with Node 24.24.0, including 250 generated JSON round trips. TypeScript and Prettier passed. Offline Chromium checks covered the sample, original export, log folding, stale result handling, literal text and overflow at three viewport widths. The Windows launcher was not run on this host.

## Paired model test

Using local Qwen2.5-0.5B-Instruct Q4_K_M on CPU, greedy generation, 18 output tokens, fresh history and strict trimmed string equality, 14 of 20 original and 17 of 20 compressed answers matched. Three gains, zero losses, three misses in both conditions. The incorrect cases concerned a path, zero seats and a comparison. Model outputs sometimes changed. Counts across these inputs went from 1,939 to 1,350 using o200k_base, a 30.4% reduction. This tokenizer is a comparison metric, not the local model's tokenizer or a provider bill.

This small synthetic JSON test includes 12 fields of one object plus eight additional cases. It does not cover general coding, creativity, reasoning, model variability or lossy modes. No hosted model quality guarantee follows. Both actual CLI programs passed transport checks against local simulated responses. See INTEGRATIONS.md.

Raw answers are in eval/results.json. To repeat the optional quality test, build the project, install node-llama-cpp 3.22.5 separately under eval and run node eval/quality.mjs with the path to qwen2.5-0.5b-instruct-q4_k_m.gguf from Qwen/Qwen2.5-0.5B-Instruct-GGUF on Hugging Face. The weights are not included. Browser testing uses Python Playwright with TB_CHROME set to a Chromium executable.

## Offline token fixtures

Run node dist/tokenbachao.cjs benchmark. Rows are synthetic, including a deliberately repetitive 50-line example. Time in milliseconds varies by machine.

```
┌─────────┬──────────────────────┬────────┬───────┬───────┬─────────┬──────┐
│ (index) │ name                 │ before │ after │ saved │ percent │ ms   │
├─────────┼──────────────────────┼────────┼───────┼───────┼─────────┼──────┤
│ 0       │ 'Pretty JSON'        │ 257    │ 138   │ 119   │ 46.3    │ 0.42 │
│ 1       │ 'Repeated INFO'      │ 405    │ 19    │ 386   │ 95.3    │ 0.39 │
│ 2       │ 'Plain instructions' │ 11     │ 11    │ 0     │ 0       │ 2.1  │
│ 3       │ 'Compact data'       │ 5      │ 5     │ 0     │ 0       │ 0.03 │
│ 4       │ 'Mixed log'          │ 9      │ 9     │ 0     │ 0       │ 0.09 │
│ 5       │ 'Mixed prompt'       │ 274    │ 155   │ 119   │ 43.4    │ 0.69 │
│ 6       │ 'Shared context'     │ 146    │ 91    │ 55    │ 37.7    │ 0.14 │
│ 7       │ 'Protected'          │ 278    │ 278   │ 0     │ 0       │ 0.07 │
└─────────┴──────────────────────┴────────┴───────┴───────┴─────────┴──────┘
Peak RSS KiB 104484
```
