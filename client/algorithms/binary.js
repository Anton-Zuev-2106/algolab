import {step} from './step.js';
export function* binary(input,target) {
  if(input.some((v,i)=>i>0 && input[i-1]>v)) throw new Error('Для двоичного поиска нужен массив по возрастанию.');
  const m={comparisons:0,swaps:0};let left=0,right=input.length-1;
  while(left<=right) {
    const mid=Math.floor((left+right)/2);m.comparisons++;
    yield step(input,'check',[mid],`Диапазон [${left}, ${right}]. Проверяем A[${mid}] = ${input[mid]}.`,m,null,{left,right,mid});
    if(input[mid]===target) {
      yield step(input,'found',[mid],`Значение ${target} найдено. Индекс: ${mid}.`,m,{found:true,index:mid},{left,right,mid});return;
    }
    if(input[mid]<target) left=mid+1;else right=mid-1;
  }
  yield step(input,'notFound',[],`Значение ${target} отсутствует в массиве.`,m,{found:false,index:-1});
}
