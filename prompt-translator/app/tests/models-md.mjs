// Regenerates .claude/skills/prompt-translator/models.md from models.js, so the chat skill and the app use the same facts.
// Usage: cd prompt-translator/app/tests && node models-md.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MODELS, REGISTRY_VERIFIED } from '../models.js';

let md = `# Model adapters\n\nGenerated from \`app/models.js\` by \`app/tests/models-md.mjs\`: edit models.js, not this file.\nLast verified against official docs: ${REGISTRY_VERIFIED}.\n\nApply only the adapter for the tool he named. Tools change fast: if a card is more than about a month old, or he asks for the newest version, check the official docs with WebSearch first. Update \`app/models.js\` (facts, date, sources), then regenerate this file.\n`;
for (const fam of ['video', 'image']) {
  md += `\n## ${fam === 'video' ? 'Video' : 'Image'} tools\n`;
  for (const [id, m] of Object.entries(MODELS)) {
    if (m.family !== fam) continue;
    md += `\n### ${id} (${m.maker})\n\n- **Current:** ${m.current} (checked ${m.verified})\n`;
    if (m.duration) md += `- **Length:** ${m.duration}\n`;
    md += `- **Ratios:** ${m.ratios}\n`;
    if (m.audio) md += `- **Audio:** ${m.audio}\n`;
    md += `- **Negatives:** ${m.negative}\n`;
    for (const g of m.guidance) md += `- ${g}\n`;
    for (const l of m.limits) md += `- Limit: ${l}\n`;
    md += `- Sources: ${m.sources.map(s => `[${s.title}](${s.url})`).join(', ')}\n`;
  }
}
md += `\n## Not named\n\nDefault structure, no tool syntax. Include NEGATIVE at Medium/Large. At Large, ask which tool first.\n\n## Image-to-video vs text-to-video\n\nWith a start image, the image already fixes subject, look, light and composition: describe only the motion (subject, then camera, then what changes), in about 20–60 words. Text-to-video must describe both what is seen and how it moves.\n`;
const out = fileURLToPath(new URL('../../.claude/skills/prompt-translator/models.md', import.meta.url));
fs.writeFileSync(out, md);
console.log('wrote', out);
