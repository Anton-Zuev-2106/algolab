import test from 'node:test';
import assert from 'node:assert/strict';
import {createIterator} from '../client/algorithms/registry.js';
import {parseArray,generate,validateArray} from '../client/services/input.js';
for(const id of ['bubble','selection']) {
  test(id+': порядок, повторы, отрицательные и исходный массив',()=>{
    const inputs=[[5,2,4,1],[1,2,3,4],[4,3,2,1],[3,1,3,2],[7],[0,0,0],[-2,0,-9,2],[1.5,-2.5,1.5]];
    // Детерминированные наборы разной длины проверяют инварианты на каждом шаге.
    for(let n=2;n<25;n++)inputs.push(Array.from({length:n},(_,i)=>((i*19+n*7)%31)-15));
    for(const input of inputs){
      const original=[...input],expected=[...input].sort((a,b)=>a-b),steps=[...createIterator(id,input)];
      assert.deepEqual(input,original);assert.deepEqual(steps.at(-1).result,expected);
      for(const s of steps){assert.deepEqual([...s.values].sort((a,b)=>a-b),expected);assert.ok(s.indices.every(i=>i>=0&&i<input.length));}
      if(steps.length>1){const snapshot=JSON.stringify(steps[0]);steps.at(-1).values[0]=123456;assert.equal(JSON.stringify(steps[0]),snapshot);}
    }
  });
}
test('Пузырьковая: контрольный пример 6 сравнений и 5 обменов',()=>{
  const steps=[...createIterator('bubble',[5,2,4,1])];assert.deepEqual(steps.at(-1).metrics,{comparisons:6,swaps:5});
  assert.equal(steps[0].type,'compare');assert.deepEqual(steps[1].values,[2,5,4,1]);
});
test('Линейный поиск возвращает первое совпадение и не меняет массив',()=>{
  const a=[5,2,4,1,4],steps=[...createIterator('linear',a,4)];assert.deepEqual(steps.at(-1).result,{found:true,index:2});assert.equal(steps.at(-1).metrics.comparisons,3);assert.deepEqual(a,[5,2,4,1,4]);
  assert.deepEqual([...createIterator('linear',a,7)].at(-1).result,{found:false,index:-1});
});
test('Двоичный поиск: края, повторы и отсутствие',()=>{
  const a=[-3,-1,0,4,4,6,9];for(const value of [-3,0,4,9]){const r=[...createIterator('binary',a,value)].at(-1).result;assert.equal(a[r.index],value);assert.equal(r.found,true);}
  assert.equal([...createIterator('binary',a,3)].at(-1).result.found,false);
  assert.throws(()=>createIterator('binary',[2,1],1),/возрастанию/);
});
test('Ввод отклоняет пустоту, NaN, бесконечность, мусор и превышение лимитов',()=>{
  for(const text of ['', '2 x 5','Infinity, 1','1e3, 2','1000','1.2.3'])assert.throws(()=>parseArray(text));
  assert.throws(()=>validateArray(Array(101).fill(1)));assert.throws(()=>validateArray([NaN]));assert.throws(()=>validateArray(['1']));
  assert.deepEqual(parseArray('−2'.replace('−','-')+', 0; 1.5'),[-2,0,1.5]);
  assert.throws(()=>createIterator('none',[1]));assert.throws(()=>createIterator('linear',[1],''));
});
test('Генерация сохраняет размер и выбранный порядок',()=>{
  const ascending=generate(100,'ascending');assert.deepEqual(ascending,[...ascending].sort((a,b)=>a-b));
  const descending=generate(100,'descending');assert.deepEqual(descending,[...descending].sort((a,b)=>b-a));assert.throws(()=>generate(2.5));
});
