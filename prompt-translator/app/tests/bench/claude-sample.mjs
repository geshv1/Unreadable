// A real `sample` for running the engine outside the artifact: every call is a headless Claude Code call (`claude -p`)
// with no tools, no plugins and no settings, so the model sees only what the page would send. webSearch:true enables
// Claude's WebSearch tool, and `sources` are the links that search actually returned (read from the event stream).
// Images are not passed (the benchmark notes this where it matters).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-cwd-'));
const SYSTEM = 'Follow the instructions in the user message exactly. When asked for JSON, reply with only the JSON object.';

function transcript(input) {
  if (typeof input === 'string') return input;
  if (input.length === 1) return input[0].content;
  return input.map((m, i) => (i === 0 ? m.content : (m.role === 'assistant' ? 'YOUR EARLIER ANSWER:\n' : 'USER:\n') + m.content)).join('\n\n');
}

function run(args, prompt, signal) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', args, { cwd: EMPTY, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    const kill = () => { p.kill('SIGTERM'); reject({ code: 'cancelled' }); };
    signal?.addEventListener('abort', kill, { once: true });
    const timer = setTimeout(() => { p.kill('SIGTERM'); reject({ code: 'timeout' }); }, 300000);
    p.on('close', code => { clearTimeout(timer); signal?.removeEventListener('abort', kill); code === 0 ? resolve(out) : reject({ code: 'upstream_error', message: err.slice(0, 500) || out.slice(0, 500) }); });
    p.stdin.end(prompt);
  });
}

export const usage = { calls: 0, cost: 0, inTok: 0, outTok: 0, searches: 0 };

export function makeSample({ model = 'sonnet' } = {}) {
  async function sample(input, opts = {}) {
    const base = ['-p', '--model', model, '--system-prompt', SYSTEM, '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--setting-sources', '', '--disable-slash-commands'];
    const prompt = transcript(input);
    usage.calls++;
    if (opts.webSearch) {
      const out = await run([...base, '--tools', 'WebSearch', '--allowedTools', 'WebSearch', '--output-format', 'stream-json', '--verbose'], prompt, opts.signal);
      const sources = []; let text = '';
      for (const line of out.split('\n')) {
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'user') {
          for (const c of ev.message?.content || []) {
            const body = typeof c.content === 'string' ? c.content : (c.content || []).map(x => x.text || '').join('\n');
            const m = body && body.match(/Links: (\[[\s\S]*?\])\n/);
            if (m) { try { for (const l of JSON.parse(m[1])) sources.push({ url: l.url, title: l.title }); } catch { /* ignore */ } }
          }
        }
        if (ev.type === 'result') { text = ev.result || ''; usage.cost += ev.total_cost_usd || 0; usage.searches += ev.usage?.server_tool_use?.web_search_requests || 0; }
      }
      return { text, sources, truncated: false };
    }
    const out = await run([...base, '--tools', '', '--output-format', 'json'], prompt, opts.signal);
    const d = JSON.parse(out.split('\n').find(l => l.startsWith('{')));
    usage.cost += d.total_cost_usd || 0; usage.inTok += (d.usage?.input_tokens || 0) + (d.usage?.cache_creation_input_tokens || 0) + (d.usage?.cache_read_input_tokens || 0); usage.outTok += d.usage?.output_tokens || 0;
    return { text: d.result || '', truncated: false };
  }
  sample.json = async (input, opts = {}) => {
    const { text } = await sample(input, opts);
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    try { return JSON.parse(text.slice(a, b + 1)); } catch { throw { code: 'invalid_json', text }; }
  };
  sample.limits = async () => ({ webSearch: true, images: null });
  return sample;
}
