// Writes docs/feature-registry.md from src/config/feature-registry.js.
import { writeFileSync } from 'node:fs';
import { FEATURE_REGISTRY } from '../src/config/feature-registry.js';

const list = (a) => (a.length ? a.map((x) => `\`${x}\``).join(', ') : '—');
let md =
  '# Feature registry\n\nGenerated from `src/config/feature-registry.js` by `npm run docs:registry`. Do not edit by hand.\n\n';
md += '| Feature | Key | Status | Source |\n|---|---|---|---|\n';
md += FEATURE_REGISTRY.map((f) => `| ${f.name} | \`${f.key}\` | ${f.status} | \`${f.source}\` |`).join('\n') + '\n';
for (const f of FEATURE_REGISTRY) {
  md += `\n## ${f.name}\n\n${f.description}\n\n`;
  md += `- **Key:** \`${f.key}\`\n- **Status:** ${f.status}\n- **Source:** \`${f.source}\`\n- **Services:** ${list(f.services)}\n- **Routes:** ${list(f.routes.map((r) => '#' + r))}\n`;
  md += `- **Feature flags:** ${list(f.flags)}\n- **Tables:** ${list(f.tables)}\n- **Permissions:** ${list(f.permissions)}\n`;
  md += `- **Depends on:** ${list(f.dependsOn)}\n- **Tests:** ${list(f.tests)}\n- **Known limitations:** ${f.limitations || '—'}\n`;
}
writeFileSync('docs/feature-registry.md', md);
console.log('Wrote docs/feature-registry.md');
