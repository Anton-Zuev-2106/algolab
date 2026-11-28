import test from 'node:test';
import assert from 'node:assert/strict';
import {AppController} from '../client/app/controller.js';
import {algorithms} from '../client/algorithms/registry.js';
import {installDOM} from './helpers/dom.mjs';

function backend(t, gate, user = null) {
  return t.mock.method(globalThis, 'fetch', async path => {
    if (gate && ['/api/algorithms', '/api/me'].includes(path)) await gate.promise;
    const data = path === '/api/algorithms' ? algorithms : path === '/api/me' ? {user} : [];
    return {ok: true, json: async () => structuredClone(data)};
  });
}
test('[TC-20] D01: поздний каталог сохраняет выбранный режим поиска', async t => {
  const {$} = installDOM(t), gate = Promise.withResolvers(); backend(t, gate);
  const app = new AppController(), ready = app.init();
  app.setMode('search'); gate.resolve(); await ready;
  assert.equal(app.mode, 'search');
  assert.deepEqual($('algorithm').children.map(o => o.value), ['linear', 'binary']);
  assert.equal($('algorithm').value, 'linear');
  assert.equal($('notice').hidden, true);
});
test('[TC-21] D01: вход, полученный при загрузке, обновляет открытые сеансы', async t => {
  const {$} = installDOM(t), gate = Promise.withResolvers();
  backend(t, gate, {id: 1, login: 'student', role: 'user'});
  const app = new AppController(), ready = app.init();
  app.setMode('sessions'); gate.resolve(); await ready;
  assert.match($('sessions-list').textContent, /Сеансов пока нет/);
  assert.equal($('user-label').textContent, 'student');
});
test('[TC-22] Ошибочный массив сохраняет последний подготовленный рисунок', async t => {
  const {$, document} = installDOM(t); backend(t);
  const app = new AppController(); await app.init();
  const original = [...app.player.originalArray];
  $('array').value = '5, два, 4'; await $('apply').click();
  assert.deepEqual(app.player.originalArray, original);
  assert.equal($('array').getAttribute('aria-invalid'), 'true');
  assert.equal(document.activeElement, $('array'));
  assert.match($('notice').textContent, /Данные не применены/);
  $('array').value = '4, 1'; await $('apply').click();
  assert.deepEqual(app.player.originalArray, [4, 1]);
  assert.equal($('array').hasAttribute('aria-invalid'), false);
});
test('[TC-23] Гость видит приглашение войти без запроса личного списка', async t => {
  const {$} = installDOM(t), fetch = backend(t);
  const app = new AppController(); await app.loadSessions();
  assert.match($('sessions-list').textContent, /Войдите/);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal($('sessions-list').getAttribute('aria-busy'), 'false');
});
test('[TC-24] Старый ответ списка не заменяет результат нового обновления', async t => {
  const {$} = installDOM(t), first = Promise.withResolvers(), second = Promise.withResolvers();
  let count = 0;
  t.mock.method(globalThis, 'fetch', () => ++count === 1 ? first.promise : second.promise);
  const app = new AppController(); app.user = {id: 1, login: 'student'};
  const old = app.loadSessions(), latest = app.loadSessions();
  second.resolve({ok: true, json: async () => []}); await latest;
  first.resolve({ok: true, json: async () => [{id: 9, title: 'Устаревшая запись', algorithmId: 'bubble', stepIndex: 1, createdAt: '2026-11-26'}]}); await old;
  assert.match($('sessions-list').textContent, /Сеансов пока нет/);
  assert.doesNotMatch($('sessions-list').textContent, /Устаревшая/);
  assert.equal($('refresh-sessions').disabled, false);
});
