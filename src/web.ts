import {
  optimize,
  promptSample,
  sample,
  cases,
  type Format,
  type Mode,
} from "./core.js";
const el = (id: string) => document.getElementById(id)!;
const input = el("input") as HTMLTextAreaElement,
  output = el("output") as HTMLTextAreaElement,
  format = el("format") as HTMLSelectElement,
  mode = el("mode") as HTMLSelectElement,
  copy = el("copy") as HTMLButtonElement;
const status = (s: string) => (el("status").textContent = s);
const keys = ["before", "after", "saved", "percent"] as const;
function reset() {
  output.value = "";
  copy.disabled = true;
  copy.textContent = "Copy result";
  for (const key of keys) el(key).textContent = "—";
  mode.disabled = !["log", "prompt"].includes(format.value);
  status(
    format.value === "prompt"
      ? "Safe keeps prose and code intact. Use a fenced JSON block or end your prompt with JSON: followed by data."
      : mode.disabled
        ? "Choose Optimize to count your input."
        : "Balanced folds 4+ identical status lines. Aggressive folds 2+. Safe keeps every line.",
  );
}
function run() {
  reset();
  if (!input.value) return status("Paste some content first.");
  if (input.value.length > 200000)
    return status("Use the CLI for inputs over 200,000 characters.");
  try {
    const r = optimize(input.value, format.value as Format, mode.value as Mode);
    for (const key of keys)
      el(key).textContent =
        r[key].toLocaleString("en") + (key === "percent" ? "%" : "");
    output.value = r.output;
    copy.disabled = false;
    status(r.reason);
  } catch {
    status("Could not process this input. Try a smaller selection.");
  }
}
input.oninput = reset;
format.onchange = reset;
mode.onchange = reset;
el("run").onclick = run;
el("clear").onclick = () => {
  input.value = "";
  reset();
  input.focus();
};
el("demo").onclick = () => {
  if (input.value && !confirm("Replace the original with sample data?")) return;
  input.value =
    format.value === "prompt"
      ? promptSample
      : format.value === "log"
        ? cases[1][1]
        : format.value === "text"
          ? cases[2][1]
          : sample;
  run();
};
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    copy.textContent = "Copied";
  } catch {
    output.select();
    status("Result selected. Press Ctrl+C or Command+C to copy.");
  }
};
el("save").onclick = () => {
  if (!input.value) return status("Paste a prompt first.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([input.value], { type: "text/plain" }));
  a.download = "prompt.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  status(
    "Original prompt saved for the Safe launcher. Review it before sending.",
  );
};
input.value = promptSample;
run();
