export function initialStep(values) {
  return {type:'ready',values:[...values],indices:[],description:'Данные готовы. Нажмите «Запуск» или «Следующий шаг».',metrics:{comparisons:0,swaps:0},result:null,payload:{}};
}
export const terminalTypes=new Set(['complete','found','notFound']);
