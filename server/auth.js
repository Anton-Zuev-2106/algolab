import {scrypt,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return salt+':'+(await derive(password,salt,64)).toString('hex');}
export async function verifyPassword(password,stored){const [salt,hash]=stored.split(':');const actual=await derive(password,salt,64);const expected=Buffer.from(hash,'hex');return expected.length===actual.length && timingSafeEqual(expected,actual);}
export function validateCredentials(login,password){
  if(typeof login!=='string'||!/^[a-zA-Z0-9_\-]{3,32}$/.test(login))throw Object.assign(new Error('Логин: 3–32 латинских буквы, цифры, дефис или подчёркивание.'),{status:400});
  if(typeof password!=='string'||password.length<8||password.length>128)throw Object.assign(new Error('Пароль: от 8 до 128 символов.'),{status:400});
}
export class Auth {
  constructor(){this.tokens=new Map();}
  issue(user){this.prune();const token=randomBytes(32).toString('hex');this.tokens.set(this.key(token),{user,expires:Date.now()+8*3600000});return token;}
  key(token){return createHash('sha256').update(token).digest('hex');}
  token(req){return /(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];}
  get(req){const token=this.token(req);if(!token)return null;const session=this.tokens.get(this.key(token));if(!session||session.expires<Date.now())return null;return session.user;}
  logout(req){const token=this.token(req);if(token)this.tokens.delete(this.key(token));}
  prune(){for(const [k,v] of this.tokens)if(v.expires<Date.now())this.tokens.delete(k);}
}
