import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {digest} from './security';
import {fail} from './chain';
export interface DocumentStorage {put(bytes:Buffer):Promise<string>;get(id:string):Promise<Buffer>;}
export class LocalDocumentStorage implements DocumentStorage {
 constructor(private root:string){this.root=path.resolve(root);}
 private filename(id:string){if(!/^[0-9a-f]{64}$/.test(id))fail('INVALID_DOCUMENT_ID',400);return path.join(this.root,id);}
 async get(id:string){let bytes:Buffer;try{bytes=await readFile(this.filename(id));}catch(e:any){if(e.statusCode)throw e;fail('DOCUMENT_UNAVAILABLE',409);}if(digest(bytes)!==id)fail('DOCUMENT_INTEGRITY_FAILURE',409);return bytes;}
 async put(bytes:Buffer){if(bytes.length<1||bytes.length>1048576)fail('FILE_SIZE',413);const id=digest(bytes);await mkdir(this.root,{recursive:true});try{await writeFile(this.filename(id),bytes,{flag:'wx'});}catch(e:any){if(e.code!=='EEXIST')throw e;await this.get(id);}return id;}
}
