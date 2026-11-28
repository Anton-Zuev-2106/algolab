import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {request as httpRequest} from 'node:http';
import {createApplication} from '../server/app.js';

async function setup(t) {
  const {server, db} = createApplication(':memory:');
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(() => {db.close(); resolve();})));
  return {base: 'http://127.0.0.1:' + server.address().port, server};
}
test('[TC-25] D03: непрозрачный Origin null получает 403 вместо 500', async t => {
  const {base} = await setup(t);
  const response = await fetch(base + '/api/auth/logout', {method: 'POST', headers: {'Content-Type': 'application/json', Origin: 'null'}, body: '{}'});
  assert.equal(response.status, 403);
  assert.match((await response.json()).error, /другого сайта/);
});
test('[TC-26] D03: повреждённый процентный адрес получает 400', async t => {
  const {server} = await setup(t);
  const status = await new Promise((resolve, reject) => {
    const request = httpRequest({host: '127.0.0.1', port: server.address().port, path: '/%E0%A4%A', method: 'GET'}, response => {response.resume(); response.on('end', () => resolve(response.statusCode));});
    request.on('error', reject); request.end();
  });
  assert.equal(status, 400);
});
test('[TC-27] Неверный JSON и неверный Content-Type отклоняются', async t => {
  const {base} = await setup(t);
  const invalid = await fetch(base + '/api/auth/logout', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{broken'});
  assert.equal(invalid.status, 400);
  const type = await fetch(base + '/api/auth/logout', {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: '{}'});
  assert.equal(type.status, 415);
});
test('[TC-28] Чужой Origin и неподдерживаемый метод запрещены', async t => {
  const {base} = await setup(t);
  const origin = await fetch(base + '/api/auth/logout', {method: 'POST', headers: {'Content-Type': 'application/json', Origin: 'https://example.invalid'}, body: '{}'});
  assert.equal(origin.status, 403);
  assert.equal((await fetch(base + '/api/algorithms', {method: 'DELETE'})).status, 405);
});
test('[TC-29] Гость не читает личные сеансы и не редактирует каталог', async t => {
  const {base} = await setup(t);
  assert.equal((await fetch(base + '/api/sessions')).status, 401);
  const admin = await fetch(base + '/api/admin/algorithms/bubble', {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: '{"name":"Test","description":"Test"}'});
  assert.equal(admin.status, 403);
  assert.equal((await fetch(base + '/server/auth.js')).status, 404);
});
test('[TC-30] Лимит тела запроса и заголовки защиты', async t => {
  const {base} = await setup(t);
  const large = await fetch(base + '/api/auth/logout', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text: 'x'.repeat(66000)})});
  assert.equal(large.status, 413);
  const page = await fetch(base + '/');
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
});
