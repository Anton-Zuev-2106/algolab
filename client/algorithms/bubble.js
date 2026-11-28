import {step} from './step.js';
// Без раннего выхода: число сравнений всегда n(n−1)/2.
export function* bubble(input) {
  const a = [...input], m = {comparisons:0, swaps:0};
  for (let i=0;i<a.length-1;i++) {
    for (let j=0;j<a.length-1-i;j++) {
      m.comparisons++;
      yield step(a,'compare',[j,j+1],`Сравниваем A[${j}] = ${a[j]} и A[${j+1}] = ${a[j+1]}.`,m,null,{sortedFrom:a.length-i});
      if(a[j]>a[j+1]) {
        [a[j],a[j+1]]=[a[j+1],a[j]];m.swaps++;
        yield step(a,'swap',[j,j+1],'Левый элемент больше правого. Меняем их местами.',m,null,{sortedFrom:a.length-i});
      }
    }
    yield step(a,'mark',[a.length-1-i],'Наибольший элемент прохода занял окончательную позицию.',m,null,{sortedFrom:a.length-1-i});
  }
  yield step(a,'complete',[],'Сортировка завершена. Все элементы расположены по возрастанию.',m,[...a],{sortedFrom:0});
}
