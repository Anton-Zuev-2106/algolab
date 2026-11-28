import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {algorithms} from '../../client/algorithms/registry.js';
export function openDatabase(path){
  if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));db.exec('PRAGMA journal_mode=WAL');
  for(const [id,name] of [['sort','Сортировка'],['search','Поиск']]) db.prepare('INSERT OR IGNORE INTO AlgorithmCategory VALUES (?,?)').run(id,name);
  for(const a of algorithms){
    db.prepare('INSERT OR IGNORE INTO Algorithm VALUES (?,?,?,?,?,?)').run(a.id,a.category,a.name,a.description,a.complexity,a.version);
    db.prepare('INSERT OR IGNORE INTO AlgorithmCode(algorithm_id,source) VALUES (?,?)').run(a.id,a.code);
  }
  for(const type of ['compare','swap','mark','check','found','notFound','complete'])db.prepare('INSERT OR IGNORE INTO ActionType VALUES (?)').run(type);
  return db;
}
