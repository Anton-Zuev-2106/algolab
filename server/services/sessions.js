import {createIterator,algorithms} from '../../client/algorithms/registry.js';
import {validateArray,validateTarget} from '../../client/services/input.js';
export function saveSession(repo,userId,body){
  const algorithm=algorithms.find(a=>a.id===body.algorithmId);
  if(!algorithm||body.version!==algorithm.version)throw new Error('Неизвестный алгоритм или несовместимая версия.');
  const values=validateArray(body.values),target=algorithm.category==='search'?validateTarget(body.target):null;
  if(!Number.isInteger(body.stepIndex)||body.stepIndex<0||body.stepIndex>21000)throw new Error('Недопустимая позиция сеанса.');
  if(!Number.isInteger(body.delay)||body.delay<20||body.delay>2000)throw new Error('Недопустимая скорость.');
  if(typeof body.title!=='string'||!body.title.trim()||body.title.length>100)throw new Error('Название сеанса — от 1 до 100 символов.');
  const iterator=createIterator(algorithm.id,values,target),steps=[];
  // Журнал строится сервером: пользователь не может подменить результат вычисления.
  for(let i=0;i<body.stepIndex;i++){const next=iterator.next();if(next.done)throw new Error('Позиция превышает число шагов.');steps.push(next.value);}
  return repo.saveSession(userId,{values,target,title:body.title.trim(),algorithmId:algorithm.id,version:algorithm.version,stepIndex:body.stepIndex,delay:body.delay},steps);
}
