import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../client/app/player.js';
import {createIterator} from '../client/algorithms/registry.js';
function setup(){let id=0;const pending=new Map();const clock={setTimeout(fn){pending.set(++id,fn);return id;},clearTimeout(id){pending.delete(id);}};const p=new Player(()=>{},clock);p.load([5,2,4,1],()=>createIterator('bubble',[5,2,4,1]));return {p,pending};}
test('Один шаг сохраняет паузу; продолжение не перезапускает алгоритм',()=>{
  const {p,pending}=setup();p.next();assert.equal(p.stepIndex,1);assert.equal(p.status,'paused');p.play();assert.equal(p.stepIndex,2);assert.deepEqual(p.currentStep.values,[2,5,4,1]);assert.equal(pending.size,1);p.pause();assert.equal(pending.size,0);assert.equal(p.status,'paused');
});
test('Повторный запуск не создаёт второй таймер',()=>{const {p,pending}=setup();p.play();p.play();assert.equal(pending.size,1);assert.equal(p.stepIndex,1);});
test('Старый обработчик не меняет состояние после сброса',()=>{const {p,pending}=setup();p.play();const stale=[...pending.values()][0];p.reset();stale();assert.equal(p.status,'idle');assert.equal(p.stepIndex,0);assert.deepEqual(p.currentStep.values,[5,2,4,1]);assert.equal(pending.size,0);});
test('Изменение скорости оставляет один активный таймер',()=>{const {p,pending}=setup();p.play();p.setDelay(100);assert.equal(pending.size,1);assert.equal(p.delay,100);assert.throws(()=>p.setDelay(-1));});
test('Восстановление выдаёт то же состояние и завершение прекращает показ',()=>{
  const {p,pending}=setup();p.restore([5,2,4,1],()=>createIterator('bubble',[5,2,4,1]),2);assert.deepEqual(p.currentStep.values,[2,5,4,1]);assert.equal(p.stepIndex,2);
  while(p.status!=='completed')p.next();assert.deepEqual(p.currentStep.result,[1,2,4,5]);assert.equal(pending.size,0);const count=p.stepIndex;p.next();assert.equal(p.stepIndex,count);
});
