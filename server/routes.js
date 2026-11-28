import {hashPassword,verifyPassword,validateCredentials} from './auth.js';
import {saveSession} from './services/sessions.js';
import {updateCatalog} from './services/catalog.js';
const fail=(message,status)=>Object.assign(new Error(message),{status});
export function createRoutes(repo,auth){
  const attempts=new Map();
  return async function route(req,url,body){
    const p=url.pathname,user=auth.get(req),method=req.method;
    if(method==='GET'&&p==='/api/algorithms')return {data:repo.catalog()};
    if(method==='GET'&&p==='/api/me')return {data:{user}};
    if(method==='POST'&&['/api/auth/register','/api/auth/login'].includes(p)){
      const key=req.socket.remoteAddress,now=Date.now();let rate=attempts.get(key);
      if(!rate||rate.until<now){rate={count:0,until:now+60000};attempts.set(key,rate);}
      if(++rate.count>15)throw fail('Слишком много попыток. Повторите через минуту.',429);
      validateCredentials(body.login,body.password);let account;
      if(p.endsWith('register')){
        if(repo.user(body.login))throw fail('Этот логин уже занят.',409);
        const hash=await hashPassword(body.password);
        try{account=repo.createUser(body.login,hash);}catch{throw fail('Этот логин уже занят.',409);}
      }else{
        const stored=repo.user(body.login);
        const dummy='0'.repeat(32)+':'+ '0'.repeat(128);
        const valid=await verifyPassword(body.password,stored?.password_hash||dummy);
        if(!stored||!valid)throw fail('Неверный логин или пароль.',401);
        account={id:stored.id,login:stored.login,role:stored.role};
      }
      const token=auth.issue(account);
      return {data:{user:account},headers:{'Set-Cookie':`session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`}};
    }
    if(method==='POST'&&p==='/api/auth/logout'){auth.logout(req);return {data:{ok:true},headers:{'Set-Cookie':'session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'}};}
    if(p.startsWith('/api/sessions')){
      if(!user)throw fail('Войдите для сохранения и загрузки личных сеансов.',401);
      if(method==='GET'&&p==='/api/sessions')return {data:repo.listSessions(user.id)};
      if(method==='POST'&&p==='/api/sessions'){
        try{return {status:201,data:saveSession(repo,user.id,body)};}catch(e){if(e.status)throw e;throw fail(e.message,400);}
      }
      const id=/^\/api\/sessions\/(\d+)$/.exec(p)?.[1];
      if(method==='GET'&&id){const data=repo.getSession(Number(id),user.id);if(!data)throw fail('Сеанс не найден.',404);return {data};}
    }
    if(method==='PATCH'&&p.startsWith('/api/admin/algorithms/')){
      if(!user||user.role!=='admin')throw fail('Требуются права администратора.',403);
      return {data:updateCatalog(repo,p.split('/').at(-1),body)};
    }
    throw fail('Операция не найдена.',404);
  };
}
