import {step} from './step.js';
export function* selection(input) {
  const a=[...input], m={comparisons:0,swaps:0};
  for(let i=0;i<a.length-1;i++) {
    let min=i;
    for(let j=i+1;j<a.length;j++) {
      m.comparisons++;
      yield step(a,'compare',[min,j],`Ищем минимум: сравниваем ${a[min]} и ${a[j]}.`,m,null,{sortedUntil:i-1});
      if(a[j]<a[min]) min=j;
    }
    if(min!==i) {
      [a[i],a[min]]=[a[min],a[i]];m.swaps++;
      yield step(a,'swap',[i,min],`Переносим минимум в позицию ${i}.`,m,null,{sortedUntil:i-1});
    }
    yield step(a,'mark',[i],`Элемент в позиции ${i} окончательно размещён.`,m,null,{sortedUntil:i});
  }
  yield step(a,'complete',[],'Сортировка выбором завершена.',m,[...a],{sortedFrom:0});
}
