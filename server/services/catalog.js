export function updateCatalog(repo,id,body){
  const {name,description}=body;
  if(typeof name!=='string'||!name.trim()||name.length>80||typeof description!=='string'||!description.trim()||description.length>1000)throw Object.assign(new Error('Название — до 80 символов, описание — до 1000.'),{status:400});
  if(!repo.updateAlgorithm(id,name.trim(),description.trim()))throw Object.assign(new Error('Алгоритм не найден.'),{status:404});
  return {ok:true};
}
