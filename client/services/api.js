export async function api(path,method='GET',body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
    const response=await fetch('/api'+path,{method,credentials:'same-origin',signal:controller.signal,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось выполнить запрос.');return data;
  }catch(error){
    if(error.name==='AbortError')throw new Error('Сервер не ответил за 8 секунд. Повторите действие.');
    if(error instanceof TypeError)throw new Error('Нет связи с сервером. Проверьте его запуск и повторите действие.');
    throw error;
  }finally{clearTimeout(timer);}
}
