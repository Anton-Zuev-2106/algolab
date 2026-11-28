// Структурированный отчёт из событий node:test, без разбора текста консоли.
export default async function* report(source) {
  const result = { tests: [], coverage: null, summary: null };
  for await (const event of source) {
    if (event.type === 'test:pass' || event.type === 'test:fail') {
      const { name, details, file, line } = event.data;
      if (details.type !== 'suite') result.tests.push({
        name, file, line, status: event.type === 'test:pass' ? 'pass' : 'fail',
        duration_ms: details.duration_ms,
      });
    }
    if (event.type === 'test:coverage') result.coverage = event.data.summary;
    if (event.type === 'test:summary') result.summary = event.data;
  }
  yield JSON.stringify(result, null, 2) + '\n';
}
