export const $=id=>document.getElementById(id);
export function on(id,event,handler){$(id).addEventListener(event,handler);}
export function fillAlgorithms(select,items){select.replaceChildren(...items.map(a=>{const option=document.createElement('option');option.value=a.id;option.textContent=a.name;return option;}));}
