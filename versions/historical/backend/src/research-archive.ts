import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
export async function loadResearchArchive(){
 const root=path.resolve('backend/data/research');
 const manifest=JSON.parse(await readFile(path.join(root,'manifest.json'),'utf8'));
 if(manifest.file!=='phase10.json'||!/^\w{64}$/.test(manifest.sha256))throw Error('ARCHIVE_MANIFEST_INVALID');
 const bytes=await readFile(path.join(root,'phase10.json'));
 if(createHash('sha256').update(bytes).digest('hex')!==manifest.sha256)throw Error('ARCHIVE_INTEGRITY_FAILED');
 return {...JSON.parse(bytes.toString('utf8')),archiveSha256:manifest.sha256};
}
