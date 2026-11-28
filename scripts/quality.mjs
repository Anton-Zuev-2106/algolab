import { mkdirSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
mkdirSync('coverage', { recursive: true });
const files = readdirSync('tests').filter(x => x.endsWith('.test.js')).map(x => 'tests/' + x);
const result = spawnSync(process.execPath, [
  '--test', '--experimental-test-coverage',
  '--test-coverage-include=client/**', '--test-coverage-include=server/**',
  '--test-reporter=spec', '--test-reporter-destination=stdout',
  '--test-reporter=./scripts/json-reporter.mjs', '--test-reporter-destination=coverage/report.json',
  ...files,
], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
