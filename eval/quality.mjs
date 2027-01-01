import { getLlama, LlamaChatSession } from "node-llama-cpp";
import { optimize } from "../dist/core.js";
const llama = await getLlama({ gpu: false, build: "never" });
const model = await llama.loadModel({ modelPath: process.argv[2] });
const ctx = await model.createContext({ contextSize: 2048, threads: 3 });
const seq = ctx.getSequence();
const data = {
  project: {
    name: "Orchid",
    owner: "Mira",
    region: "Delhi",
    port: 8127,
    backup: "Pune",
    version: "3.14",
    status: "pending",
    color: "green",
    language: "Hindi",
    priority: 8,
    deadline: "Friday",
    branch: "staging",
  },
};
const results = [];
const tasks = Object.entries(data.project).map(([key, value]) => [
  key,
  value,
  "What is the value of project." + key + "?",
  data,
]);
tasks.push(
  [
    "negative",
    "blue",
    "Which color is not disabled?",
    { disabled: ["green", "red"], choices: ["red", "blue", "green"] },
  ],
  [
    "path",
    "/src/main.ts",
    "Give the path for entry 2.",
    {
      items: [
        { id: 1, path: "/tmp/other" },
        { id: 2, path: "/src/main.ts" },
      ],
    },
  ],
  [
    "zero",
    "0",
    "Give the remaining seats for room B.",
    { A: { remaining: 22 }, B: { remaining: 0 } },
  ],
  ["comparison", "Mira", "Who scored more points?", { Mira: 42, Ali: 39 }],
  [
    "code",
    "007",
    "What is the value of code? Keep leading zeros.",
    { code: "007", id: 7 },
  ],
  [
    "city",
    "東京",
    "Give city in the original language.",
    { city: "東京", country: "Japan" },
  ],
  [
    "bool",
    "false",
    "What is the boolean value of enabled?",
    { enabled: false, active: true },
  ],
  [
    "array",
    "lime",
    "Give the second element of fruits.",
    { fruits: ["pear", "lime", "plum"] },
  ],
);
for (const [key, value, question, payload] of tasks) {
  const p =
    "Read this JSON. " +
    question +
    " Reply with only the value, without quotes or explanation.\n```json\n" +
    JSON.stringify(payload, null, 4) +
    "\n```";
  const r = optimize(p, "prompt");
  async function ask(x) {
    await seq.clearHistory();
    const session = new LlamaChatSession({ contextSequence: seq });
    const answer = await session.prompt(x, { temperature: 0, maxTokens: 18 });
    session.dispose();
    return answer.trim();
  }
  const original = await ask(p),
    compressed = await ask(r.output);
  const row = {
    key,
    value,
    original,
    compressed,
    baselinePass: original === String(value),
    optimizedPass: compressed === String(value),
    before: r.before,
    after: r.after,
  };
  console.error(JSON.stringify(row));
  results.push(row);
}
console.log(JSON.stringify(results, null, 2));
await ctx.dispose();
await model.dispose();
await llama.dispose();
