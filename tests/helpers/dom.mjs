import {readFileSync} from 'node:fs';

// Узкий двойник DOM для проверки логики контроллера. Он не проверяет CSS и браузерную валидацию.
export function installDOM(t) {
  const elements = new Map();
  let document;
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {};
      this.attributes = new Map(); this.handlers = new Map(); this._text = ''; this._value = '';
      this.hidden = false; this.disabled = false; this.open = false;
      const classes = new Set();
      this.classList = {toggle(name, on) {if (on) classes.add(name); else classes.delete(name);}, contains: name => classes.has(name)};
    }
    get value() {return this.tagName === 'SELECT' && !this.children.some(c => c.value === this._value) ? '' : this._value;}
    set value(value) {this._value = String(value);}
    get selectedOptions() {return this.children.filter(c => c.value === this.value);}
    get textContent() {return this._text + this.children.map(c => c.textContent).join('');}
    set textContent(value) {this._text = String(value); this.children = [];}
    replaceChildren(...children) {this._text = ''; this.children = children; if (this.tagName === 'SELECT') this.value = children[0]?.value ?? '';}
    append(...children) {this.children.push(...children);}
    setAttribute(name, value) {this.attributes.set(name, String(value));}
    getAttribute(name) {return this.attributes.get(name) ?? null;}
    hasAttribute(name) {return this.attributes.has(name);}
    removeAttribute(name) {this.attributes.delete(name);}
    focus() {document.activeElement = this;}
    addEventListener(name, fn) {this.handlers.set(name, fn);}
    async dispatch(name, extra = {}) {return this.handlers.get(name)?.({currentTarget: this, preventDefault() {}, ...extra});}
    click() {return this.dispatch('click');}
    showModal() {this.open = true;}
    close() {this.open = false;}
    querySelectorAll(selector) {return this.children.filter(c => selector === 'button[name]' && c.hasAttribute('name'));}
    querySelector(selector) {return selector === '.primary' ? this.children.find(c => c.className === 'primary') : null;}
    createTHead() {const n = new Element('thead'); this.append(n); return n;}
    createTBody() {const n = new Element('tbody'); this.append(n); return n;}
    insertRow() {const n = new Element('tr'); this.append(n); return n;}
    insertCell() {const n = new Element('td'); this.append(n); return n;}
  }
  const html = readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8');
  // Путь от tests/helpers к корню содержит два подъёма.
  for (const match of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
    const element = new Element(match[1]); element.id = match[3];
    element.value = /\bvalue="([^"]*)"/.exec(match[2])?.[1] ?? '';
    elements.set(element.id, element);
  }
  const nav = ['sort', 'search', 'compare', 'sessions'].map(mode => {const e = new Element('button'); e.dataset.mode = mode; return e;});
  const close = ['auth-dialog', 'save-dialog', 'admin-dialog'].map(id => {const e = new Element('button'); e.dataset.close = id; return e;});
  document = {
    activeElement: null,
    getElementById(id) {if (!elements.has(id)) throw new Error('Нет узла ' + id); return elements.get(id);},
    createElement: tag => new Element(tag),
    createElementNS: (_, tag) => new Element(tag),
    querySelectorAll(selector) {
      if (selector === '[data-mode]') return nav;
      if (selector === '[data-close]') return close;
      if (selector === '[aria-invalid="true"]') return [...elements.values()].filter(e => e.getAttribute('aria-invalid') === 'true');
      return [];
    }
  };
  const previous = globalThis.document; globalThis.document = document;
  t.after(() => {if (previous === undefined) delete globalThis.document; else globalThis.document = previous;});
  const $ = id => document.getElementById(id);
  for (const action of ['login', 'register']) {const e = new Element('button'); e.value = action; e.setAttribute('name', 'action'); $('auth-form').append(e);}
  const save = new Element('button'); save.className = 'primary'; $('save-form').append(save);
  return {$, document, nav};
}
