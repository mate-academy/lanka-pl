#!/usr/bin/env node
// Builds evidence/<ticket>/report.html from spec.md, raw.json (collect) and links.json (agent).
// Every test name and smoke id in links.json is looked up in raw.json: what is not in the run shows in red.
// Usage: node .claude/skills/spec-evidence/scripts/render.mjs docs/LN-214
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const ticketDir = process.argv[2];
if (!ticketDir) {
  console.error("Usage: render.mjs <ticket dir>, e.g. docs/LN-214");
  process.exit(2);
}
const root = process.cwd();
const ticket = basename(resolve(ticketDir));
const outDir = join(root, "evidence", ticket);
const raw = JSON.parse(readFileSync(join(outDir, "raw.json"), "utf8"));
const links = JSON.parse(readFileSync(join(outDir, "links.json"), "utf8"));
const specMd = readFileSync(join(ticketDir, "spec.md"), "utf8");

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

// Small Markdown subset: # and ## headings, "- " lists, paragraphs, inline code.
function markdown(md) {
  const html = [];
  let list = false;
  for (const line of md.split("\n")) {
    if (line.startsWith("- ")) {
      if (!list) html.push("<ul>");
      list = true;
      html.push(`<li>${inline(line.slice(2))}</li>`);
      continue;
    }
    if (list) html.push("</ul>");
    list = false;
    if (line.startsWith("## ")) html.push(`<h3>${inline(line.slice(3))}</h3>`);
    else if (line.startsWith("# ")) html.push(`<h2>${inline(line.slice(2))}</h2>`);
    else if (line.trim()) html.push(`<p>${inline(line)}</p>`);
  }
  if (list) html.push("</ul>");
  return html.join("\n");
}

const requirementText = Object.fromEntries(
  [...specMd.matchAll(/^- (R\d+)\. (.+)$/gm)].map((m) => [m[1], m[2]]),
);
const testsById = new Map(raw.tests.map((t) => [t.id, t]));
const smokeById = new Map(raw.smoke.map((s) => [s.id, s]));
const verdictById = new Map((links.smoke ?? []).map((v) => [v.id, v]));

const testOk = (id) => testsById.get(id)?.status === "passed" && Boolean(testsById.get(id)?.runLine);
const smokeOk = (id) => verdictById.get(id)?.verdict === "zgodne" && smokeById.get(id)?.status !== undefined;

function testBlock(id, kind) {
  const t = testsById.get(id);
  if (!t) {
    return `<div class="item bad"><div class="name">${kind}: ${esc(id)}</div><div class="note">Brak tego testu w przebiegu.</div></div>`;
  }
  const href = `vscode://file/${encodeURI(join(raw.root, t.file))}${t.line ? `:${t.line}` : ""}`;
  return `<div class="item ${testOk(id) ? "ok" : "bad"}">
  <div class="name">${kind}: ${esc(id)} <a href="${href}">otwórz w edytorze</a></div>
  <div class="label">Linia z przebiegu</div>
  <pre>${esc(t.runLine ?? "brak linii w wyjściu vitest")}</pre>
  <div class="meta">status: ${esc(t.status)}${t.durationMs !== null ? `, ${Math.round(t.durationMs)} ms` : ""}</div>
</div>`;
}

function logLine(line) {
  try {
    const entry = JSON.parse(line);
    if (entry.sql) return `sql: ${entry.sql}\nparams: ${JSON.stringify(entry.params)}`;
    if (entry.req) return `${entry.msg}: ${entry.req.method} ${entry.req.url} (reqId ${entry.reqId})`;
    if (entry.res) return `${entry.msg}: status ${entry.res.statusCode}, ${Math.round(entry.responseTime)} ms (reqId ${entry.reqId})`;
    return `${entry.msg ?? line}`;
  } catch {
    return line;
  }
}

function smokeBlock(id) {
  const s = smokeById.get(id);
  const v = verdictById.get(id);
  if (!s) return `<div class="item bad"><div class="name">smoke ${esc(id)}</div><div class="note">Brak tego scenariusza w raw.json.</div></div>`;
  const body = s.json === null || s.json === undefined ? s.body : JSON.stringify(s.json, null, 2);
  return `<div class="item ${smokeOk(id) ? "ok" : "bad"}">
  <div class="name">smoke ${esc(id)}: ${esc(s.request)}</div>
  <div class="label">Oczekiwanie (${esc(s.requirement)}), zapisane przed uruchomieniem</div>
  <p>${esc(s.expectation)}</p>
  <div class="label">Odpowiedź API: status ${esc(s.status ?? s.error)}</div>
  <pre>${esc(body ?? "")}</pre>
  <div class="label">Logi tego żądania (${(s.logLines ?? []).length})</div>
  <pre class="log">${esc((s.logLines ?? []).map(logLine).join("\n"))}</pre>
  <div class="label">Porównanie agenta</div>
  <p class="verdict">${esc(v?.verdict ?? "brak porównania")}${v?.comment ? `: ${esc(v.comment)}` : ""}</p>
</div>`;
}

const rows = links.requirements.map((r) => {
  const all = [...r.unit, ...r.integration];
  const ok = all.length > 0 && r.smoke.length > 0 && all.every(testOk) && r.smoke.every(smokeOk) && r.unit.length > 0 && r.integration.length > 0;
  return { ...r, ok };
});

const summary = rows
  .map((r) => `<tr class="${r.ok ? "ok" : "bad"}"><td><a href="#${r.id}">${r.id}</a></td><td>${inline(requirementText[r.id] ?? "")}</td><td>${r.unit.filter(testOk).length}/${r.unit.length}</td><td>${r.integration.filter(testOk).length}/${r.integration.length}</td><td>${r.smoke.filter(smokeOk).length}/${r.smoke.length}</td><td>${r.ok ? "sprawdzone" : "nie sprawdzone"}</td></tr>`)
  .join("\n");

const details = rows
  .map((r) => `<details id="${r.id}" ${r.ok ? "" : "open"}>
<summary><span class="badge ${r.ok ? "ok" : "bad"}">${r.ok ? "sprawdzone" : "nie sprawdzone"}</span> ${r.id}. ${inline(requirementText[r.id] ?? "")}</summary>
${r.unit.map((id) => testBlock(id, "unit")).join("\n")}
${r.integration.map((id) => testBlock(id, "integracja")).join("\n")}
${r.smoke.map(smokeBlock).join("\n")}
</details>`)
  .join("\n");

const commandRows = raw.commands
  .map((c) => `<tr class="${c.exitCode === 0 || c.exitCode === c.expectedExitCode ? "ok" : "bad"}"><td><code>${esc(c.command)}</code>${c.note ? `<div class="meta">${esc(c.note)}</div>` : ""}</td><td>${esc(c.exitCode)}</td><td>${esc(c.durationMs)} ms</td></tr>`)
  .join("\n");

const testRun = raw.commands.find((c) => c.command.startsWith("npx vitest"));
const totals = testRun?.stdout.split("\n").filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).map((l) => l.trim()).join("\n") ?? "";
const notChecked = (links.notChecked ?? []).map((n) => `<li>${inline(n)}</li>`).join("\n");

const html = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(ticket)}: dowody</title>
<style>
:root { --bg: #fff; --fg: #1b1f24; --muted: #5b6470; --line: #d9dee4; --ok: #1a7f37; --ok-bg: #e9f6ec; --bad: #c62828; --bad-bg: #fdecec; --code: #f4f6f8; }
@media (prefers-color-scheme: dark) { :root { --bg: #15181c; --fg: #e6e9ed; --muted: #9aa4af; --line: #313840; --ok: #4cc06b; --ok-bg: #14301d; --bad: #ff6b6b; --bad-bg: #3a1a1a; --code: #1e2328; } }
body { background: var(--bg); color: var(--fg); font: 15px/1.5 system-ui, sans-serif; max-width: 1000px; margin: 0 auto; padding: 24px 16px 64px; }
h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 19px; } h3 { font-size: 16px; margin-top: 18px; }
.meta, .label { color: var(--muted); font-size: 13px; } .label { margin-top: 10px; }
section { border-top: 1px solid var(--line); margin-top: 24px; padding-top: 8px; }
.spec { background: var(--code); border-radius: 8px; padding: 4px 16px 12px; }
table { border-collapse: collapse; width: 100%; } th, td { border-bottom: 1px solid var(--line); padding: 6px 8px; text-align: left; vertical-align: top; }
tr.ok td:last-child { color: var(--ok); } tr.bad td:last-child { color: var(--bad); font-weight: 600; }
details { border: 1px solid var(--line); border-radius: 8px; margin: 12px 0; padding: 8px 12px; } summary { cursor: pointer; font-weight: 600; }
.badge { font-size: 12px; padding: 1px 8px; border-radius: 10px; } .badge.ok { background: var(--ok-bg); color: var(--ok); } .badge.bad { background: var(--bad-bg); color: var(--bad); }
.item { border-left: 3px solid var(--line); margin: 12px 0; padding: 2px 0 2px 12px; } .item.ok { border-color: var(--ok); } .item.bad { border-color: var(--bad); }
.name { font-weight: 600; word-break: break-word; } .name a { font-weight: 400; font-size: 13px; margin-left: 8px; }
pre { background: var(--code); border-radius: 6px; padding: 8px 10px; overflow-x: auto; font-size: 13px; white-space: pre-wrap; word-break: break-word; }
code { background: var(--code); border-radius: 4px; padding: 0 4px; font-size: 13px; }
.note { color: var(--bad); }
</style>
</head>
<body>
<h1>${esc(ticket)}: dowody z przebiegu</h1>
<div class="meta">Zebrane ${esc(raw.collectedAt)} przez collect, baza ${esc(raw.databaseUrl)}, seed ${esc(raw.seed ?? "brak")}. Agent tylko powiązał wymagania z testami i porównał odpowiedzi z oczekiwaniami.</div>

<section class="spec">${markdown(specMd)}</section>

<section>
<h2>Wymagania</h2>
<table>
<thead><tr><th>Wymaganie</th><th>Treść</th><th>Unit</th><th>Integracja</th><th>Smoke</th><th>Wynik</th></tr></thead>
<tbody>${summary}</tbody>
</table>
<pre>${esc(totals)}</pre>
</section>

<section>
<h2>Szczegóły</h2>
${details}
</section>

${notChecked ? `<section><h2>Nie sprawdzone</h2><ul>${notChecked}</ul></section>` : ""}

<section>
<h2>Komendy</h2>
<table>
<thead><tr><th>Komenda</th><th>Kod wyjścia</th><th>Czas</th></tr></thead>
<tbody>${commandRows}</tbody>
</table>
<div class="meta">Pełne wyjście każdej komendy jest w evidence/${esc(ticket)}/raw.json.</div>
</section>
</body>
</html>
`;

const outPath = join(outDir, "report.html");
writeFileSync(outPath, html);
const checked = rows.filter((r) => r.ok).length;
console.log(`${checked}/${rows.length} requirements checked -> evidence/${ticket}/report.html`);
process.exit(checked === rows.length ? 0 : 1);
