const $=id=>document.getElementById(id);
const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs,text){const element=document.createElementNS(svgNS,tag);for(const [key,value]of Object.entries(attrs))element.setAttribute(key,value);if(text!==undefined)element.textContent=text;return element;}
export function renderPlayer(player){
  const step=player.currentStep;if(!step)return;
  $('state').textContent={idle:'Готов к запуску',running:'Выполняется',paused:'Пауза',completed:'Завершено'}[player.status];
  $('action-type').textContent={ready:'ИСХОДНЫЕ ДАННЫЕ',compare:'СРАВНЕНИЕ',swap:'ПЕРЕСТАНОВКА',mark:'ПОЗИЦИЯ ОПРЕДЕЛЕНА',check:'ПРОВЕРКА',found:'ЗНАЧЕНИЕ НАЙДЕНО',notFound:'НЕ НАЙДЕНО',complete:'ГОТОВО'}[step.type];
  $('explanation').textContent=step.description;$('metric-step').textContent=player.stepIndex;
  $('metric-comparisons').textContent=step.metrics.comparisons;$('metric-swaps').textContent=step.metrics.swaps;
  $('array-text').textContent='A = ['+step.values.join(', ')+']';
  $('play').textContent=player.status==='paused'?'Продолжить':player.status==='completed'?'Повторить':'Запуск';
  $('play').disabled=player.status==='running';$('pause').disabled=player.status!=='running';$('next').disabled=player.status==='running'||player.status==='completed';
  for(const id of ['array','algorithm','target','size','distribution','generate','apply'])$(id).disabled=player.status==='running';
  const chart=$('chart');chart.replaceChildren();chart.setAttribute('aria-label',step.description+' Массив: '+step.values.join(', '));
  const values=step.values,n=values.length,max=Math.max(0,...values),min=Math.min(0,...values),range=max-min||1;
  const top=32,height=155,baseline=top+height*max/range,cell=850/n;
  chart.append(svg('line',{x1:25,y1:baseline,x2:875,y2:baseline,stroke:'#9ca79e','stroke-width':1}));
  values.forEach((value,i)=>{
    const active=step.indices.includes(i),done=step.payload?.sortedFrom<=i||step.payload?.sortedUntil>=i;
    const yValue=top+(max-value)/range*height,h=Math.abs(yValue-baseline),x=25+i*cell+Math.min(6,cell*.12),w=Math.max(2,cell-Math.min(12,cell*.24));
    const fill=active?'#2c4332':done?'#94a697':'#cbd6cd';
    chart.append(svg('rect',{x,y:Math.min(yValue,baseline),width:w,height:Math.max(2,h),rx:Math.min(3,w*.1),fill,stroke:active?'#1d3022':'#637368','stroke-width':2}));
    if(n<=32)chart.append(svg('text',{x:x+w/2,y:value>=0?yValue-8:yValue+17,'text-anchor':'middle','font-size':n<18?16:11,fill:'#263a2b','font-family':'Arial'},value));
    if(n<=32)chart.append(svg('text',{x:x+w/2,y:219,'text-anchor':'middle','font-size':11,fill:'#68756c','font-family':'Arial'},i));
  });
}
export function renderTheory(algorithm){
  $('theory-title').textContent=algorithm.name;$('theory-description').textContent=algorithm.description;$('complexity').textContent=algorithm.complexity;$('memory').textContent=algorithm.memory||'O(1)';$('pseudocode').textContent=algorithm.code;
  $('comparisons-label').textContent=algorithm.category==='search'?'Проверки':'Сравнения';
}
export function showNotice(message,tone='status'){const notice=$('notice');notice.setAttribute('role',tone==='error'?'alert':'status');notice.setAttribute('aria-live',tone==='error'?'assertive':'polite');notice.classList.toggle('notice-error',tone==='error');notice.classList.toggle('notice-warning',tone==='warning');notice.textContent=message;notice.hidden=!message;}
export function renderComparison(rows){
  const table=document.createElement('table'),head=table.createTHead().insertRow();
  for(const name of ['Алгоритм','Сравнения','Перестановки','Шаги','Результат']){const th=document.createElement('th');th.textContent=name;head.append(th);}
  const body=table.createTBody();for(const r of rows){const row=body.insertRow();for(const v of [r.name,r.metrics.comparisons,r.metrics.swaps,r.steps,JSON.stringify(r.result)])row.insertCell().textContent=v;}
  $('comparison-result').replaceChildren(table);
}
