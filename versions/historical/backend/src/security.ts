import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
export function digest(value:string|Buffer){return createHash('sha256').update(value).digest('hex');}
export function passwordHash(password:string){if(password.length<12||password.length>128)throw Error('Password length');const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64,{N:16384,r:8,p:1}).toString('hex');}
export function passwordValid(password:string,stored:string){if(password.length>128)return false;const [salt,hex]=stored.split(':');if(!salt||!hex||hex.length!==128)return false;const expected=Buffer.from(hex,'hex'),actual=scryptSync(password,salt,64,{N:16384,r:8,p:1});return timingSafeEqual(expected,actual);}
export const token=()=>randomBytes(32).toString('base64url');
