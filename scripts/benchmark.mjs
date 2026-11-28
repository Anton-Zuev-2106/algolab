import { performance } from 'node:perf_hooks';
import { cpus, totalmem, release } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createIterator } from '../client/algorithms/registry.js';
const rows = [], repeats = 50, warmup = 5;
for (const size of [10, 25, 50, 100]) {
  for (const id of ['bubble', 'selection', 'linear', 'binary']) {
    const values = Array.from({ length: size }, (_, i) => id === 'bubble' || id === 'selection' ? size - i : i);
    const samples = []; let count;
    for (let i = -warmup; i < repeats; i++) {
      const start = performance.now();
      count = 0;
      for (const step of createIterator(id, values, size - 1)) { count++; }
      if (i >= 0) samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    rows.push({ size, algorithm: id, steps: count, median_ms: (samples[24] + samples[25]) / 2, p95_ms: samples[47] });
  }
}
const result = { date: new Date().toISOString(), node: process.version, os: process.platform + ' ' + release(),
  cpu: cpus()[0].model, logicalCPUs: cpus().length, ramGiB: +(totalmem() / 2 ** 30).toFixed(1), warmup, repeats,
  scope: 'Генерация Step; без DOM, сети, SQLite и задержек анимации', rows };
mkdirSync('coverage', { recursive: true });
writeFileSync('coverage/benchmark.json', JSON.stringify(result, null, 2));
console.table(rows.map(r => ({ ...r, median_ms: r.median_ms.toFixed(3), p95_ms: r.p95_ms.toFixed(3) })));
