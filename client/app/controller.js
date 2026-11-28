import { Player } from './player.js';
import { algorithms, createIterator } from '../algorithms/registry.js';
import { parseArray, validateTarget, generate } from '../services/input.js';
import { api } from '../services/api.js';
import { renderPlayer, renderTheory, showNotice, renderComparison } from '../ui/renderer.js';
import { $, on, fillAlgorithms } from '../ui/controls.js';
export class AppController {
  constructor() { this.catalog = algorithms.map(a => ({ ...a })); this.mode = 'sort'; this.user = null; this.key = ''; this.sessionsRequest = 0; this.player = new Player(renderPlayer); }
  selected() { return this.catalog.find(a => a.id === $('algorithm').value); }
  readField(id, read) { try { return read(); } catch (error) { error.field = id; throw error; } }
  clearErrors() { document.querySelectorAll('[aria-invalid="true"]').forEach(field => field.removeAttribute('aria-invalid')); }
  spec() { const algorithm = this.selected(), values = this.readField('array', () => parseArray($('array').value)), target = algorithm.category === 'search' ? this.readField('target', () => validateTarget($('target').value)) : null; return { algorithmId: algorithm.id, version: algorithm.version, values, target }; }
  prepare(force = false) { const spec = this.spec(), key = JSON.stringify(spec); if (force || this.key !== key) { const factory = () => createIterator(spec.algorithmId, spec.values, spec.target); this.readField('array', () => factory()); this.specification = spec; this.key = key; this.player.load(spec.values, factory); } renderTheory(this.selected()); showNotice(''); }
  attempt(fn) { this.clearErrors(); try { fn(); } catch (e) { showNotice('Ошибка: ' + e.message + ' Данные не применены.', 'error'); if (e.field) { $(e.field).setAttribute('aria-invalid', 'true'); $(e.field).focus(); } } }
  setMode(mode) {
    this.player.pause(); this.clearErrors(); this.mode = mode; document.querySelectorAll('[data-mode]').forEach(b => { const active = b.dataset.mode === mode; b.classList.toggle('active', active); if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('lab').hidden = !['sort', 'search'].includes(mode); $('comparison-view').hidden = mode !== 'compare'; $('sessions-view').hidden = mode !== 'sessions';
    const titles = { sort: ['Сортировка', 'Визуализация сортировки', 'Задайте массив и проследите, как алгоритм меняет данные.'], search: ['Поиск элемента', 'Визуализация поиска', 'Наблюдайте за проверками и сужением области поиска.'], compare: ['Сравнение', 'Сравнение алгоритмов', 'Одинаковые исходные данные. Разные способы решения.'], sessions: ['Мои сеансы', 'Ваши учебные сеансы', 'Сохраните демонстрацию и вернитесь к нужному шагу.'] };
    $('breadcrumb').textContent = 'Практикум / ' + titles[mode][0]; $('page-title').textContent = titles[mode][1]; $('subtitle').textContent = titles[mode][2]; showNotice('');
    if (mode === 'sort' || mode === 'search') {
      fillAlgorithms($('algorithm'), this.catalog.filter(a => a.category === mode)); $('target-label').hidden = mode !== 'search'; this.attempt(() => this.prepare(true));
    }
    if (mode === 'sessions') this.loadSessions();
  }
  updateAccount() { const logged = !!this.user; $('user-label').textContent = this.user ? this.user.login : 'Гостевой режим'; $('account').hidden = logged; $('logout').hidden = !logged; $('admin-edit').hidden = this.user?.role !== 'admin'; }
  async loadSessions() {
    const request = ++this.sessionsRequest, list = $('sessions-list'), refresh = $('refresh-sessions'); list.replaceChildren(); list.setAttribute('aria-busy', 'false'); refresh.disabled = false;
    if (!this.user) { const text = document.createElement('p'); text.textContent = 'Войдите, чтобы сохранять и открывать личные сеансы. Визуализация доступна без входа.'; const button = document.createElement('button'); button.className = 'primary'; button.textContent = 'Войти в аккаунт'; button.addEventListener('click', () => $('account').click()); list.append(text, button); return; }
    list.textContent = 'Загрузка сеансов…'; list.setAttribute('aria-busy', 'true'); refresh.disabled = true;
    try {
      const sessions = await api('/sessions'); if (request !== this.sessionsRequest) return; list.replaceChildren(); if (!sessions.length) { list.textContent = 'Сеансов пока нет. Вернитесь к сортировке или поиску и нажмите «Сохранить сеанс».'; return; }
      for (const s of sessions) { const row = document.createElement('div'); row.className = 'session-row'; const text = document.createElement('div'), title = document.createElement('strong'), meta = document.createElement('p'); title.textContent = s.title; meta.textContent = `${this.catalog.find(a => a.id === s.algorithmId)?.name || s.algorithmId} · шаг ${s.stepIndex} · ${s.createdAt} UTC`; text.append(title, meta); const button = document.createElement('button'); button.className = 'secondary'; button.textContent = 'Открыть'; button.addEventListener('click', () => this.restore(s.id)); row.append(text, button); list.append(row); }
    } catch (e) { if (request === this.sessionsRequest) list.textContent = e.message + ' Нажмите «Обновить», чтобы повторить запрос.'; } finally { if (request === this.sessionsRequest) { list.setAttribute('aria-busy', 'false'); refresh.disabled = false; } }
  }
  async restore(id) { try { const dto = await api('/sessions/' + id), algorithm = this.catalog.find(a => a.id === dto.algorithmId); if (!algorithm || algorithm.version !== dto.version) throw new Error('Версия алгоритма изменилась. Продолжение невозможно.'); this.setMode(algorithm.category); $('algorithm').value = dto.algorithmId; $('array').value = dto.values.join(', '); $('target').value = dto.target ?? ''; this.prepare(true); this.player.setDelay(dto.delay); $('delay').value = dto.delay; $('delay-value').textContent = dto.delay + ' мс'; this.player.restore(dto.values, () => createIterator(dto.algorithmId, dto.values, dto.target), dto.stepIndex); $('session-title').value = dto.title; renderTheory(algorithm); showNotice('Сеанс загружен. Можно продолжить с сохранённого шага.'); } catch (e) { showNotice(e.message); } }
  async init() {
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => this.setMode(b.dataset.mode)));
    on('apply', 'click', () => this.attempt(() => this.prepare(true))); on('algorithm', 'change', () => this.attempt(() => this.prepare(true)));
    on('generate', 'click', () => this.attempt(() => { $('array').value = this.readField('size', () => generate(Number($('size').value), $('distribution').value)).join(', '); this.prepare(true); }));
    on('play', 'click', () => this.attempt(() => { this.prepare(); if (this.player.status === 'completed') this.player.reset(); this.player.play(); }));
    on('pause', 'click', () => this.player.pause()); on('next', 'click', () => this.attempt(() => { this.prepare(); this.player.next(); }));
    on('reset', 'click', () => { this.clearErrors(); this.player.reset(); $('array').value = this.player.originalArray.join(', '); if (this.specification) $('target').value = this.specification.target ?? ''; showNotice(''); });
    on('delay', 'input', () => { const delay = Number($('delay').value); this.player.setDelay(delay); $('delay-value').textContent = delay + ' мс'; });
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => $(b.dataset.close).close()));
    on('account', 'click', () => { $('auth-error').textContent = ''; $('auth-dialog').showModal(); });
    on('auth-form', 'submit', async e => { e.preventDefault(); const buttons = e.currentTarget.querySelectorAll('button[name]'); buttons.forEach(b => b.disabled = true); try { const data = await api('/auth/' + e.submitter.value, 'POST', { login: $('login').value, password: $('password').value }); this.user = data.user; this.updateAccount(); if (this.mode === 'sessions') this.loadSessions(); $('password').value = ''; $('auth-dialog').close(); showNotice('Вы вошли. Теперь можно сохранять личные сеансы.'); } catch (err) { $('auth-error').textContent = err.message; } finally { buttons.forEach(b => b.disabled = false); } });
    on('logout', 'click', async () => { try { await api('/auth/logout', 'POST', {}); this.user = null; this.updateAccount(); if (this.mode === 'sessions') this.loadSessions(); showNotice('Вы вышли из аккаунта.'); } catch (e) { showNotice(e.message, 'error'); } });
    on('save', 'click', () => { this.player.pause(); if (!this.user) { $('auth-dialog').showModal(); return; } $('save-error').textContent = ''; $('save-dialog').showModal(); });
    on('save-form', 'submit', async e => { e.preventDefault(); const button = e.currentTarget.querySelector('.primary'); button.disabled = true; try { await api('/sessions', 'POST', { ...this.specification, stepIndex: this.player.stepIndex, delay: this.player.delay, title: $('session-title').value }); $('save-dialog').close(); showNotice('Сеанс сохранён. Он доступен в разделе «Мои сеансы».'); } catch (err) { $('save-error').textContent = err.message; } finally { button.disabled = false; } });
    on('refresh-sessions', 'click', () => this.loadSessions());
    fillAlgorithms($('compare-a'), this.catalog.filter(a => a.category === 'sort')); fillAlgorithms($('compare-b'), this.catalog.filter(a => a.category === 'sort')); $('compare-b').value = 'selection';
    on('compare-run', 'click', () => this.attempt(() => { const values = this.readField('compare-array', () => parseArray($('compare-array').value)); const rows = [$('compare-a').value, $('compare-b').value].map(id => { const steps = [...createIterator(id, values)], last = steps.at(-1); return { name: this.catalog.find(a => a.id === id).name, metrics: last.metrics, steps: steps.length, result: last.result }; }); renderComparison(rows); showNotice(''); }));
    for (const id of ['compare-a', 'compare-b']) on(id, 'change', () => { $('comparison-result').textContent = 'Алгоритмы изменены. Нажмите «Сравнить», чтобы обновить результат.'; });
    on('compare-array', 'input', () => { $('comparison-result').textContent = 'Данные изменены. Нажмите «Сравнить», чтобы обновить результат.'; });
    on('admin-edit', 'click', () => { $('admin-name').value = this.selected().name; $('admin-description').value = this.selected().description; $('admin-error').textContent = ''; $('admin-dialog').showModal(); });
    on('admin-form', 'submit', async e => { e.preventDefault(); try { const id = this.selected().id; await api('/admin/algorithms/' + id, 'PATCH', { name: $('admin-name').value, description: $('admin-description').value }); Object.assign(this.selected(), { name: $('admin-name').value.trim(), description: $('admin-description').value.trim() }); renderTheory(this.selected()); const option = $('algorithm').selectedOptions[0]; option.textContent = this.selected().name; $('admin-dialog').close(); showNotice('Описание в каталоге обновлено.'); } catch (err) { $('admin-error').textContent = err.message; } });
    this.setMode('sort'); this.updateAccount();
    try {
      const [catalog, me] = await Promise.all([api('/algorithms'), api('/me')]);
      for (const a of catalog) {
        const local = this.catalog.find(x => x.id === a.id);
        if (local) Object.assign(local, a);
      }
      this.user = me.user;
      this.updateAccount();
      // Ответ сервера может прийти после перехода пользователя в другой раздел.
      if (this.mode === 'sort' || this.mode === 'search') {
        const selected = $('algorithm').value;
        const available = this.catalog.filter(a => a.category === this.mode);
        fillAlgorithms($('algorithm'), available);
        $('algorithm').value = available.some(a => a.id === selected) ? selected : available[0]?.id;
        if (this.selected()) renderTheory(this.selected());
      }
      if (this.mode === 'sessions') await this.loadSessions();
    } catch {
      showNotice('Сервер недоступен. Локальная визуализация работает, сохранение временно недоступно.', 'warning');
    }
  }
}
