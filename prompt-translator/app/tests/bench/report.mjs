// Builds results/<date>/report.md from raw.json and usage.json written by run.mjs.
// Usage: node report.mjs [results/<date>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, 'results', fs.readdirSync(path.join(here, 'results')).filter(d => /^\d{4}-/.test(d)).sort().at(-1));
const raw = JSON.parse(fs.readFileSync(path.join(dir, 'raw.json'), 'utf8'));
const usage = fs.existsSync(path.join(dir, 'usage.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'usage.json'), 'utf8')) : null;

const KEYS = ['intent', 'specificity', 'technical', 'natural', 'creative', 'model_fit', 'relevance', 'accuracy', 'coherence', 'usefulness'];
const NAMES = { intent: 'Intent', specificity: 'Specificity', technical: 'Technical correctness', natural: 'Natural writing', creative: 'Creative quality', model_fit: 'Model compatibility', relevance: 'Relevance of details', accuracy: 'Factual accuracy', coherence: 'No contradictions', usefulness: 'Overall usefulness' };
const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f1 = x => x.toFixed(1), f2 = x => x.toFixed(2), sec = ms => (ms / 1000).toFixed(1) + ' s';
const total = sc => KEYS.reduce((s, k) => s + (sc?.[k] || 0), 0);

const judged = raw.filter(c => c.judge?.old && c.judge?.new);
const wins = { new: 0, old: 0, tie: 0 };
for (const c of judged) wins[c.judge.better] = (wins[c.judge.better] || 0) + 1;

let md = `# Prompt Translator benchmark: old pipeline vs Intelligence Engine 3.0\n\n`;
md += `Run: ${path.basename(dir)} · ${raw.length} cases · ${judged.length} judged.\n\n`;
md += `**How it was run.** Both pipelines got the same idea and settings. "Old" = the previous single call with the old rules (snapshot in \`legacy/logic.js\`). "New" = \`engine.js\` \`generate()\` (plan → optional web research → write → check → repair). Model calls went through headless Claude Code with the Sonnet model (not the artifact's own model). A separate blind judge call (same model family, A/B order randomised per case) scored each answer 1–5 on ten criteria and picked the better one. Uploaded images were not sent (cases describe them in text). Penalties are the automatic checks from \`validate.js\` run on both outputs.\n\n`;
md += `## Result\n\n- Judge picked **new ${wins.new}**, old ${wins.old}, tie ${wins.tie} of ${judged.length}.\n`;
md += `- Mean total score (10–50): old **${f1(avg(judged.map(c => total(c.judge.old))))}**, new **${f1(avg(judged.map(c => total(c.judge.new))))}**.\n\n`;

md += `## Scores per criterion (mean 1–5)\n\n| Criterion | Old | New | Change |\n|---|---|---|---|\n`;
for (const k of KEYS) { const o = avg(judged.map(c => c.judge.old[k] || 0)), n = avg(judged.map(c => c.judge.new[k] || 0)); md += `| ${NAMES[k]} | ${f2(o)} | ${f2(n)} | ${n - o >= 0 ? '+' : ''}${f2(n - o)} |\n`; }

const errOld = raw.reduce((s, c) => s + (c.old.checks || []).filter(i => i.sev === 'error').length, 0);
const errNew = raw.reduce((s, c) => s + (c.new.checks || []).filter(i => i.sev === 'error').length, 0);
const warnOld = raw.reduce((s, c) => s + (c.old.checks || []).filter(i => i.sev === 'warn').length, 0);
const warnNew = raw.reduce((s, c) => s + (c.new.checks || []).filter(i => i.sev === 'warn').length, 0);
md += `\n## Automatic checks (validate.js)\n\n| | Old | New |\n|---|---|---|\n| Errors (contradictions, tool rules broken, no motion in image-to-video) | ${errOld} | ${errNew} |\n| Warnings (hype words, length, negation wording, tag lists) | ${warnOld} | ${warnNew} |\n| Answers repaired after a failed check | – | ${raw.filter(c => c.new.meta?.repaired).length} |\n`;

const modes = {};
for (const c of raw) { const m = c.intel || 'smart'; (modes[m] ||= { old: [], neu: [], calls: [] }); if (c.old.ms) modes[m].old.push(c.old.ms); if (c.new.ms) modes[m].neu.push(c.new.ms); if (c.new.calls) modes[m].calls.push(c.new.calls); }
md += `\n## Speed (wall time per answer)\n\n| Mode | Cases | Old median | New median | New slowest | Calls per answer (new) |\n|---|---|---|---|---|---|\n`;
for (const [m, v] of Object.entries(modes)) md += `| ${m} | ${v.neu.length} | ${sec(med(v.old))} | ${sec(med(v.neu))} | ${sec(Math.max(...v.neu))} | ${f1(avg(v.calls))} |\n`;
const stage = k => raw.map(c => c.new.meta?.timings?.[k]).filter(Boolean);
md += `\nNew pipeline, median per stage: plan ${sec(med(stage('plan')))}, write ${sec(med(stage('write')))}` + (stage('research').length ? `, research ${sec(med(stage('research')))} (${stage('research').length} case(s))` : '') + (stage('repair').length ? `, repair ${sec(med(stage('repair')))} (${stage('repair').length} case(s))` : '') + `.\n`;
if (usage) md += `\nCost of the whole run (both pipelines + judge, as reported by Claude Code): ${usage.calls} calls, ${usage.inTok} input / ${usage.outTok} output tokens, about $${usage.cost.toFixed(2)}.\n`;

md += `\n## Per case\n\n| Case | Tool | Mode | Judge | Old | New | Old words | New words | Research |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const c of raw) {
  const w = x => (x.words || []).join('+') || '–';
  const rs = c.new.meta?.research; const r = rs && rs.status !== 'none' ? `${rs.status}${rs.findings ? `, ${rs.findings.length} findings, ${rs.dropped || 0} dropped` : ''}` : '–';
  md += `| ${c.id} | ${c.settings?.tool || '–'} | ${c.intel || 'smart'} | ${c.judge?.better || '–'} | ${c.judge?.old ? total(c.judge.old) : '–'} | ${c.judge?.new ? total(c.judge.new) : '–'} | ${w(c.old)} | ${w(c.new)} | ${r} |\n`;
}

md += `\n## Judge's reasons\n\n`;
for (const c of judged) md += `- **${c.id}** (${c.judge.better}): ${c.judge.why}\n`;

const acc = { A: '18-tokyo', B: '04-i2v', C: '05-perfume-ad', D: '13-research-trends', E: '14-model-runway', F: '19-chef' };
md += `\n## Acceptance tests (section 18 of the brief)\n\n`;
for (const [k, id] of Object.entries(acc)) {
  const c = raw.find(x => x.id === id); if (!c) continue;
  md += `### ${k}. ${c.idea}\n\nSettings: ${c.settings?.niche}, ${c.settings?.size}${c.settings?.tool ? ', ' + c.settings.tool : ''}${c.mode ? ', mode ' + c.mode : ''}. Judge: ${c.judge?.better || '–'} (old ${c.judge?.old ? total(c.judge.old) : '–'}, new ${c.judge?.new ? total(c.judge.new) : '–'}).\n\n`;
  md += `**Old:**\n\n\`\`\`\n${(c.old.text || c.old.error || '').trim()}\n\`\`\`\n\n**New:**\n\n\`\`\`\n${(c.new.text || c.new.error || '').trim()}\n\`\`\`\n\n`;
  const rs = c.new.meta?.research;
  if (rs?.findings?.length) md += `Research used (${rs.status}, ${rs.dropped || 0} unsupported claim(s) dropped):\n\n` + rs.findings.map(f => `- [${f.kind}${f.date ? ', ' + f.date : ''}] ${f.point} — ${f.url}`).join('\n') + '\n\n' + (rs.trends || []).map(t => `- Trend (${t.confidence}): ${t.name} — ${t.url}`).join('\n') + '\n\n';
}

md += `## Limits of this benchmark\n\n- One run per case: model output varies between runs, so small differences are noise.\n- The judge is the same model family as the writer, and judged without seeing the images.\n- Sonnet through Claude Code is not necessarily the model the artifact gets in the Claude app.\n- Research cases depend on what the web returned that day.\n`;
fs.writeFileSync(path.join(dir, 'report.md'), md);
console.log('wrote', path.join(dir, 'report.md'));
