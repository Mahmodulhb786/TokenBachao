import type { Mode } from "./core.js";
export type Rewrite = (s: string, kind: "json" | "log") => string;
export const layoutSensitive =
  /\b(?:verbatim|exact(?:ly)?|formatting|indent(?:ation)?|pretty[- ]?print|spaces?|whitespace|line[s]?|columns?|offsets?|hash|checksum|signature|byte[s]?|raw|literal|positions?|occurrences?|repetitions?|duplicates?|repeated|unchanged|diff|character[s]?|layout|preserve|count|reproduce|word[- ]for[- ]word)\b|जस का तस|हूबहू|पंक्ति|অপরিবর্তিত/i;
// Only rewrite complete, unambiguous Markdown data fences. Unknown markup fails closed.
export function compressPrompt(
  input: string,
  mode: Mode,
  disabled: string[],
  rewrite: Rewrite,
) {
  const keep = (reason: string) => ({ output: input, reason });
  if (disabled.includes("prompt")) return keep("Prompt rules disabled.");
  if (layoutSensitive.test(input))
    return keep(
      "Possible formatting or repetition requirement. Original preserved.",
    );
  if (/^[ \t]*[\[{]/.test(input.trimStart())) {
    const output = rewrite(input, "json");
    if (output !== input)
      return { output, reason: "Standalone JSON compacted." };
  }
  // A final standalone data payload can follow an explicit JSON label.
  if (!/^[ \t]*(?:```|~~~)/m.test(input)) {
    const match =
      /^(?:input json|json data|json|json input|json payload):[ \t]*(?:\r?\n)?(?=[ \t]*[\[{])/im.exec(
        input,
      );
    if (match) {
      const pos = match.index + match[0].length,
        body = input.slice(pos);
      const next = rewrite(body, "json");
      if (next !== body)
        return {
          output: input.slice(0, pos) + next,
          reason: "Labeled JSON compacted. Leading instructions retained.",
        };
    }
  }
  const lines = input.split(/(?<=\n)/);
  const out: string[] = [],
    seen = new Map<string, number>();
  let start = -1,
    kind = "",
    blocks = 0,
    json = 0,
    logs = 0,
    refs = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\r?\n$/, "");
    if (start < 0) {
      if (!/^\s*(?:```|~~~)/.test(line)) {
        out.push(lines[i]);
        continue;
      }
      const open = /^```([a-zA-Z0-9_+.#-]*)[ \t]*$/.exec(line);
      if (!open) return keep("Ambiguous Markdown. Original preserved.");
      kind = open[1].toLowerCase();
      start = i;
      continue;
    }
    if (!/^```[ \t]*$/.test(line)) {
      if (/^\s*(?:```|~~~)/.test(line))
        return keep("Ambiguous Markdown. Original preserved.");
      continue;
    }
    blocks++;
    const body = lines.slice(start + 1, i).join("");
    const ending = body.endsWith("\r\n")
      ? "\r\n"
      : body.endsWith("\n")
        ? "\n"
        : "";
    const data = body.slice(0, body.length - ending.length);
    const key = kind + "\n" + data;
    let next = data;
    if (kind === "json") {
      next = rewrite(data, "json");
      if (data !== next) json++;
    }
    if (mode !== "safe" && (kind === "log" || kind === "logs")) {
      next = rewrite(data, "log");
      if (next !== data) logs++;
    }
    const prior = seen.get(key);
    if (
      mode !== "safe" &&
      prior &&
      ["context", "reference"].includes(kind) &&
      data.length >= 160 &&
      !disabled.includes("dedup")
    ) {
      next = "[Same " + kind + " as fenced block " + prior + " above.]";
      refs++;
    }
    if (!prior) seen.set(key, blocks);
    out.push(lines[start], next, ending, lines[i]);
    start = -1;
  }
  if (start !== -1) return keep("Unclosed fence. Original preserved.");
  if (!json && !logs && !refs)
    return keep("No eligible data blocks. Instructions and code kept intact.");
  return {
    output: out.join(""),
    reason:
      json +
      " JSON compacted · " +
      logs +
      " logs folded · " +
      refs +
      " contexts referenced. " +
      (logs || refs ? "Review lossy changes." : "Surrounding text retained."),
  };
}
