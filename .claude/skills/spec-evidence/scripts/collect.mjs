#!/usr/bin/env node
// Collects raw evidence for one ticket: lint, typecheck, the test run with each test name,
// and the smoke requests against the live API on lanka_test. Judges nothing.
// Usage: node .claude/skills/spec-evidence/scripts/collect.mjs docs/LN-214
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";

const ticketDir = process.argv[2];
if (!ticketDir) {
  console.error("Usage: collect.mjs <ticket dir>, e.g. docs/LN-214");
  process.exit(2);
}
const root = process.cwd();
const ticket = basename(resolve(ticketDir));
const outDir = join(root, "evidence", ticket);
mkdirSync(outDir, { recursive: true });

const pgPort = process.env.POSTGRES_PORT ?? "5432";
const apiPort = process.env.SMOKE_API_PORT ?? "3000";
const databaseUrl = process.env.DATABASE_URL ?? `postgres://localhost:${pgPort}/lanka_test`;
const env = { ...process.env, POSTGRES_PORT: pgPort, DATABASE_URL: databaseUrl, FORCE_COLOR: "0", NO_COLOR: "1" };

const commands = [];
const stripAnsi = (text) => text.replace(/\x1b\[[0-9;]*m/g, "");

function run(cmd, args) {
  const started = Date.now();
  const result = spawnSync(cmd, args, { cwd: root, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const entry = {
    command: [cmd, ...args].join(" "),
    exitCode: result.status ?? 1,
    durationMs: Date.now() - started,
    stdout: stripAnsi(result.stdout ?? ""),
    stderr: stripAnsi(result.stderr ?? (result.error ? String(result.error) : "")),
  };
  commands.push(entry);
  console.log(`$ ${entry.command}  -> exit ${entry.exitCode} (${entry.durationMs} ms)`);
  return entry;
}

// 1. Static checks and tests. The verbose reporter prints one line per test.
run("npm", ["run", "lint"]);
run("npm", ["run", "typecheck"]);
const vitestJson = join(outDir, "vitest.json");
const testRun = run("npx", [
  "vitest", "run", "--reporter=verbose", "--reporter=json",
  `--outputFile.json=${relative(root, vitestJson)}`, "--includeTaskLocation",
]);

let tests = [];
try {
  const report = JSON.parse(readFileSync(vitestJson, "utf8"));
  const runLines = testRun.stdout.split("\n");
  tests = report.testResults.flatMap((file) =>
    file.assertionResults.map((t) => {
      const path = relative(root, file.name);
      const id = [path, ...t.ancestorTitles, t.title].join(" > ");
      return {
        id,
        file: path,
        line: t.location?.line ?? null,
        status: t.status,
        durationMs: t.duration ?? null,
        runLine: runLines.find((l) => l.includes(id))?.trim() ?? null,
      };
    }),
  );
} catch (err) {
  console.error(`could not read ${vitestJson}: ${err.message}`);
}

// 2. Smoke scenarios from smoke.md.
const smokeMd = readFileSync(join(ticketDir, "smoke.md"), "utf8");
const seed = smokeMd.match(/`(packages\/db\/test\/seed\/[^`]+\.sql)`/)?.[1];
const scenarios = smokeMd
  .split(/^## /m)
  .slice(1)
  .filter((block) => /^S\d+/.test(block))
  .map((block) => {
    const id = block.match(/^(S\d+)/)[1];
    const request = block.match(/^GET \S+/m)?.[0] ?? null;
    const expectation = block.match(/^Oczekiwanie \((R\d+)\): (.+)$/m);
    return { id, request, requirement: expectation?.[1] ?? null, expectation: expectation?.[2] ?? null };
  });

// Lines of one request: from its "incoming request" to its "request completed" (same reqId).
// SQL lines have no reqId; requests go one at a time, so the SQL between the two belongs to this request.
function requestLines(lines, path) {
  const parsed = lines.map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      return {};
    }
  });
  const start = parsed.findIndex((e) => e.msg === "incoming request" && e.req?.url === path);
  if (start === -1) return lines;
  const reqId = parsed[start].reqId;
  const end = parsed.findIndex((e, i) => i > start && e.reqId === reqId && e.msg === "request completed");
  return lines
    .slice(start, end === -1 ? undefined : end + 1)
    .filter((_, i) => parsed[start + i].reqId === undefined || parsed[start + i].reqId === reqId);
}

const smoke = [];
let apiLog = [];
const db = [
  run("docker", ["compose", "up", "-d", "--wait"]),
  run("npm", ["run", "db:reset:test", "--", "--database-url", databaseUrl]),
  seed ? run("npm", ["run", "db:seed:test", "--", "--database-url", databaseUrl, seed]) : null,
  run("npm", ["run", "db:migrate", "--", "--database-url", databaseUrl]),
];

if (db.every((c) => c && c.exitCode === 0)) {
  const apiCommand = { command: "npx tsx apps/api/src/server.ts", exitCode: null, durationMs: 0, stdout: "", stderr: "" };
  commands.push(apiCommand);
  const started = Date.now();
  const api = spawn("npx", ["tsx", "apps/api/src/server.ts"], {
    cwd: root, env: { ...env, PORT: apiPort }, detached: true, stdio: ["ignore", "pipe", "pipe"],
  });
  let buffer = "";
  api.stdout.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop();
    apiLog.push(...lines.filter(Boolean));
  });
  api.stderr.on("data", (chunk) => (apiCommand.stderr += chunk));
  const exited = new Promise((done) => api.on("exit", (code, signal) => done({ code, signal })));
  const base = `http://localhost:${apiPort}`;
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await fetch(`${base}/health`).then((r) => r.ok, () => false);
    if (!ready) await sleep(500);
  }
  console.log(`API ${ready ? "ready" : "did not start"} on ${base}`);

  for (const scenario of scenarios) {
    if (!ready || !scenario.request) {
      smoke.push({ ...scenario, error: ready ? "no GET line in smoke.md" : "API did not start" });
      continue;
    }
    const path = scenario.request.slice("GET ".length);
    const from = apiLog.length;
    const sentAt = new Date().toISOString();
    const response = await fetch(base + path);
    const body = await response.text();
    await sleep(300); // the API writes the "request completed" line after the response
    const logLines = requestLines(apiLog.slice(from), path);
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {
      // the raw body stays in body
    }
    smoke.push({
      ...scenario,
      url: base + path,
      sentAt,
      status: response.status,
      contentType: response.headers.get("content-type"),
      body,
      json,
      logLines,
    });
    console.log(`${scenario.id} ${scenario.request} -> ${response.status}, ${logLines.length} log lines`);
  }

  process.kill(-api.pid, "SIGTERM");
  const { code, signal } = await exited;
  // npm passes SIGTERM on to tsx: 143 = 128 + 15, the stop that collect sent itself.
  apiCommand.exitCode = code ?? (signal === "SIGTERM" ? 143 : 1);
  apiCommand.expectedExitCode = 143;
  apiCommand.durationMs = Date.now() - started;
  apiCommand.stdout = apiLog.join("\n");
  apiCommand.note = "collect zatrzymał API sygnałem SIGTERM po żądaniach smoke, oczekiwany kod 143";
}

const raw = {
  ticket,
  ticketDir: relative(root, resolve(ticketDir)),
  collectedAt: new Date().toISOString(),
  root,
  databaseUrl,
  seed: seed ?? null,
  commands,
  tests,
  smoke,
};
const rawPath = join(outDir, "raw.json");
writeFileSync(rawPath, JSON.stringify(raw, null, 2));
console.log(`\n${tests.length} tests, ${smoke.length} smoke scenarios -> ${relative(root, rawPath)}`);
const failed = (c) => c.exitCode !== 0 && c.exitCode !== c.expectedExitCode;
process.exit(commands.some(failed) ? 1 : 0);
