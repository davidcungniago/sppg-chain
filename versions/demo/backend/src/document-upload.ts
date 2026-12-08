import {inflateSync} from 'node:zlib';

// Laboratory documents only. Image structure validation is not malware scanning.
export function decodeDocument(input:{content:string;encoding?:string;mediaType?:string}){
 const mediaType=input.mediaType??'text/plain',encoding=input.encoding??'utf8';
 const reject=()=>{throw Object.assign(Error('Invalid synthetic document'),{statusCode:400,code:'INVALID_DOCUMENT'});};
 if(!['text/plain','image/png','image/jpeg'].includes(mediaType))reject();
 let bytes:Buffer;
 if(encoding==='utf8'&&mediaType==='text/plain')bytes=Buffer.from(input.content,'utf8');
 else if(encoding==='base64'&&mediaType!=='text/plain'){
  if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input.content))reject();
  bytes=Buffer.from(input.content,'base64');if(bytes.toString('base64')!==input.content)reject();
 }else return reject();
 if(!bytes!.length)reject();
 if(bytes!.length>1048576)throw Object.assign(Error('File too large'),{statusCode:413,code:'FILE_TOO_LARGE'});
 const b=bytes!;
 if(mediaType==='image/png'){
  if(b.length<57||!b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))reject();
  let offset=8,width=0,height=0,depth=0,color=0,ended=false;const data:Buffer[]=[];
  while(offset+12<=b.length){const n=b.readUInt32BE(offset),type=b.toString('ascii',offset+4,offset+8);if(n>b.length-offset-12)reject();
   // Verify every chunk CRC before interpreting its contents.
   let crc=0xffffffff;for(const byte of b.subarray(offset+4,offset+8+n)){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}if(((crc^0xffffffff)>>>0)!==b.readUInt32BE(offset+8+n))reject();
   if(offset===8&&type!=='IHDR')reject();
   if(type==='IHDR'){if(offset!==8||n!==13)reject();width=b.readUInt32BE(offset+8);height=b.readUInt32BE(offset+12);depth=b[offset+16];color=b[offset+17];if(!width||!height||width>4096||height>4096||width*height>4000000||depth!==8||![0,2,6].includes(color)||b[offset+18]||b[offset+19]||b[offset+20])reject();}
   else if(type==='IDAT')data.push(b.subarray(offset+8,offset+8+n));
   else if(type==='IEND'){if(n||offset+12!==b.length)reject();ended=true;break;}
   else if(!['sRGB','gAMA','pHYs','tEXt','iTXt','zTXt','bKGD','tRNS','cHRM'].includes(type))reject();
   offset+=n+12;
  }
  if(!ended||!data.length)reject();const stride=width*({0:1,2:3,6:4}[color]??0)+1;
  let raster:Buffer;try{raster=inflateSync(Buffer.concat(data),{maxOutputLength:stride*height});}catch{return reject();}if(raster.length!==stride*height)reject();for(let y=0;y<height;y++)if(raster[y*stride]>4)reject();
 }
 if(mediaType==='image/jpeg'){
  if(b.length<12||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9)reject();
  let pos=2,frame=false,scan=false;
  while(pos<b.length-2){if(b[pos++]!==255)reject();while(b[pos]===255)pos++;const marker=b[pos++];if(marker===0xd9)break;
   if(scan&&(marker===0||marker>=0xd0&&marker<=0xd7))continue;
   if(pos+2>b.length)reject();const n=b.readUInt16BE(pos);if(n<2||pos+n>b.length)reject();
   if(marker===0xc0||marker===0xc2){if(n<8||b[pos+2]!==8)reject();const h=b.readUInt16BE(pos+3),w=b.readUInt16BE(pos+5);if(!w||!h||w>4096||h>4096||w*h>4000000)reject();frame=true;}
   if(marker===0xda){if(!frame)reject();scan=true;pos+=n;while(pos<b.length-2){if(b[pos]===255&&b[pos+1]!==0&&!(b[pos+1]>=0xd0&&b[pos+1]<=0xd7))break;pos++;}continue;}
   pos+=n;
  }if(!frame||!scan||pos!==b.length-2)reject();
 }
 return{bytes:b,mediaType};
}
