// Prints the fixture world as JSON for the browser tests (tests/e2e/conftest.py loads it into
// the test browser's storage). Test-only: it never runs against a real deployment.
import process from 'node:process';
import { fixtureWorld } from './state.js';

process.stdout.write(JSON.stringify(fixtureWorld()));
