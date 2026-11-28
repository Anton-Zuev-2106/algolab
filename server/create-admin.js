import {openDatabase} from './db/pool.js';
import {Repository} from './db/repositories.js';
import {hashPassword,validateCredentials} from './auth.js';
import {fileURLToPath} from 'node:url';
const login=process.env.ADMIN_LOGIN,password=process.env.ADMIN_PASSWORD;
validateCredentials(login,password);
const db=openDatabase(process.env.DATABASE_PATH||fileURLToPath(new URL('../data/visualizer.sqlite',import.meta.url)));
try{new Repository(db).createUser(login,await hashPassword(password),'admin');console.log('Учётная запись администратора создана.');}finally{db.close();}
