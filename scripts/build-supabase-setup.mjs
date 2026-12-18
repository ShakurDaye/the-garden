// Builds one SQL file to paste into the Supabase SQL editor for a new project:
// the schema migration, the reference data (seed) and the environment this database serves.
// Usage: node scripts/build-supabase-setup.mjs staging > the-garden-setup.sql
// It contains no data about people and no credentials.
import { readFileSync } from 'node:fs';
import process from 'node:process';

const ENVIRONMENTS = ['development', 'qa', 'staging', 'production'];
const env = process.argv[2];
if (!ENVIRONMENTS.includes(env)) {
  process.stderr.write(`Usage: node scripts/build-supabase-setup.mjs <${ENVIRONMENTS.join('|')}>\n`);
  process.exit(1);
}
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
process.stdout.write(
  [
    `-- The Garden: database setup for the ${env} environment.`,
    '-- Paste into Supabase → SQL Editor → New query, then Run. Run it once, on an empty project.',
    '',
    read('supabase/migrations/0001_initial_schema.sql'),
    read('supabase/seed.sql'),
    `insert into deployment_settings (environment) values ('${env}');`,
    '',
  ].join('\n'),
);
