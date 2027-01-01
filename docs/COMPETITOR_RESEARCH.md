# Comparison for the first release

The following projects informed the scope. Licenses reflect GitHub metadata at review. No source code from them is bundled.

| Project | Approach | Setup and audience | License | What to test |
|---|---|---|---|---|
| [RTK](https://github.com/rtk-ai/rtk) | Command filters | CLI for coding agents | Apache-2.0 | Keep failure details and compare with quiet flags |
| [Headroom](https://github.com/headroomlabs-ai/headroom) | Context compression and retrieval | Python library and proxy for model clients | Apache-2.0 | Measure second reads and cache effects |
| [LLMLingua](https://github.com/microsoft/LLMLingua) | Learned text selection | Python with model dependencies | MIT | Check rare names and negative requirements |
| [TOON](https://github.com/toon-format/toon) | Alternative structured representation | TypeScript package and CLI | MIT | Compare nested and tabular inputs with minified JSON |

[RTK issue 2727](https://github.com/rtk-ai/rtk/issues/2727) and [Headroom issue 853](https://github.com/headroomlabs-ai/headroom/issues/853) informed the failure-detail and retrieval-cost checks. These reports are leads, not confirmed current defects. No comparative runtime, full compatibility matrix or current issue status was established. The initial differentiator is a single offline file with an explicit preview.
