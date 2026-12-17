// Fails if the feature registry points at anything that does not exist.
import { existsSync, readFileSync } from 'node:fs';
import { FEATURE_REGISTRY } from '../src/config/feature-registry.js';
import { ROUTES } from '../src/config/routes.js';
import { FLAG_DEFINITIONS } from '../src/config/feature-flags.js';
import { PERMISSIONS } from '../src/config/permissions.js';

const sql = readFileSync('supabase/migrations/0001_initial_schema.sql', 'utf8');
const flagKeys = new Set(FLAG_DEFINITIONS.map((f) => f.key));
const keys = new Set(FEATURE_REGISTRY.map((f) => f.key));
const problems = [];
for (const f of FEATURE_REGISTRY) {
  if (!existsSync(f.source)) problems.push(`${f.key}: source ${f.source} missing`);
  for (const s of f.services) if (!existsSync(s)) problems.push(`${f.key}: service ${s} missing`);
  for (const t of f.tests) if (!existsSync(t)) problems.push(`${f.key}: test ${t} missing`);
  for (const r of f.routes) if (!ROUTES[r]) problems.push(`${f.key}: route ${r} not in config/routes.js`);
  for (const fl of f.flags) if (!flagKeys.has(fl)) problems.push(`${f.key}: flag ${fl} not defined`);
  for (const p of f.permissions) if (!PERMISSIONS[p]) problems.push(`${f.key}: permission ${p} not defined`);
  for (const d of f.dependsOn) if (!keys.has(d)) problems.push(`${f.key}: depends on unknown feature ${d}`);
  for (const t of f.tables)
    if (!new RegExp(`create table ${t} \\(`).test(sql)) problems.push(`${f.key}: table ${t} not in migration`);
}
for (const fl of flagKeys)
  if (!FEATURE_REGISTRY.some((f) => f.flags.includes(fl))) problems.push(`flag ${fl} is not owned by any feature`);
if (problems.length) {
  console.error('Feature registry problems:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Feature registry OK: ${FEATURE_REGISTRY.length} features checked.`);
