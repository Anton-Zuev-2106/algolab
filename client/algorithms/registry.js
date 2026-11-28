import {bubble} from './bubble.js';
import {selection} from './selection.js';
import {linear} from './linear.js';
import {binary} from './binary.js';
import {validateArray,validateTarget} from '../services/input.js';
export const algorithms = [
  {id:'bubble',name:'Сортировка пузырьком',category:'sort',complexity:'O(n²)',memory:'O(1)',description:'Соседние элементы сравниваются и меняются местами. После прохода максимум занимает место справа. Реализация без раннего выхода.',code:'для i от 0 до n − 2:\n  для j от 0 до n − 2 − i:\n    сравнить A[j] и A[j + 1]\n    если A[j] > A[j + 1]: обменять\n  отметить правую границу'},
  {id:'selection',name:'Сортировка выбором',category:'sort',complexity:'O(n²)',memory:'O(1)',description:'На каждом проходе выбирается минимальный элемент оставшейся части и переносится в начало. Число обменов не превышает n − 1.',code:'для i от 0 до n − 2:\n  min = i\n  для j от i + 1 до n − 1:\n    если A[j] < A[min]: min = j\n  обменять A[i] и A[min] при min ≠ i'},
  {id:'linear',name:'Линейный поиск',category:'search',complexity:'O(n)',memory:'O(1)',description:'Последовательно проверяет элементы. Подходит для любого порядка. При повторениях возвращает первое совпадение.',code:'для i от 0 до n − 1:\n  проверить A[i]\n  если A[i] = цель: вернуть i\nвернуть «не найдено»'},
  {id:'binary',name:'Двоичный поиск',category:'search',complexity:'O(log n)',memory:'O(1)',description:'Делит диапазон пополам. Требует упорядоченного массива. При повторениях возвращает одно из совпадений. Проверка упорядоченности до запуска занимает O(n).',code:'left = 0; right = n − 1\nпока left ≤ right:\n  mid = floor((left + right) / 2)\n  если A[mid] = цель: вернуть mid\n  если A[mid] < цель: left = mid + 1\n  иначе: right = mid − 1\nвернуть «не найдено»'}
].map(a=>({...a,version:1}));
const generators={bubble,selection,linear,binary};
export function createIterator(id,values,target=null) {
  const a=validateArray(values);
  if(!generators[id]) throw new Error('Неизвестный алгоритм.');
  if(id==='binary' && a.some((v,i)=>i && a[i-1]>v)) throw new Error('Упорядочьте массив по возрастанию для двоичного поиска.');
  return generators[id](a, ['linear','binary'].includes(id) ? validateTarget(target) : null);
}
