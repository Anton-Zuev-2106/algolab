import {step} from './step.js';
export function* linear(input,target) {
  const m={comparisons:0,swaps:0};
  for(let i=0;i<input.length;i++) {
    m.comparisons++;
    yield step(input,'check',[i],`Проверяем A[${i}] = ${input[i]}. Ищем ${target}.`,m);
    if(input[i]===target) {
      yield step(input,'found',[i],`Значение ${target} найдено. Индекс: ${i}.`,m,{found:true,index:i});return;
    }
  }
  yield step(input,'notFound',[],`Значение ${target} отсутствует в массиве.`,m,{found:false,index:-1});
}
