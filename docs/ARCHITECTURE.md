# Design

src/core.ts owns text counting, format-specific rules and the smaller-output guard. One shared pure function backs src/web.ts and src/cli.ts. The browser keeps state in memory. The CLI reads UTF-8 and optionally saves counts. build.mjs bundles the tokenizer and UI into the offline HTML document. TypeScript emits the CLI separately.

JSON parsing checks syntax only. Lexical filtering retains key order, literal number spellings, duplicate keys and quoted whitespace. Log folding compares adjacent full lines and preserves their first occurrence with a count. Prose, code and YAML pass through. The caller declares the type to avoid guessing at semantics.

Version 0.2 adds prompt.ts for conservative format-aware parsing and agent.ts for direct process forwarding. The CLI and UI share the same logic. The esbuild Node bundle in dist/tokenbachao.cjs is standalone apart from the Node runtime and optional external clients.
