// Tests use generated synthetic pixels only; no supplied photograph is modified.
const assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs');
const {decodeDocument}=require('../versions/demo/backend/build/document-upload');
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const x=Buffer.alloc(data.length+12);x.writeUInt32BE(data.length);x.write(type,4);data.copy(x,8);x.writeUInt32BE(crc(x.subarray(4,-4)),x.length-4);return x;}
function png(){const h=Buffer.alloc(13);h.writeUInt32BE(64);h.writeUInt32BE(64,4);h[8]=8;h[9]=2;const pixels=Buffer.alloc(64*(64*3+1));for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=y*193+x*3+1;pixels[i]=180+x;pixels[i+1]=100+y;pixels[i+2]=60;}return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);}
const photo=png(),input={content:photo.toString('base64'),encoding:'base64',mediaType:'image/png'},checks=[];
function pass(name,f){f();checks.push({name,status:'PASS'});}
pass('legacy UTF8 bytes including BOM/CRLF',()=>assert.equal(decodeDocument({content:'\ufeffdemo\r\n'}).bytes.toString(),'\ufeffdemo\r\n'));
pass('PNG binary round trip',()=>assert.deepEqual(decodeDocument(input).bytes,photo));
for(const [name,b] of [['SVG MIME',{...input,mediaType:'image/svg+xml'}],['HTML pretending PNG',{...input,content:Buffer.from('<script>x</script>').toString('base64')}],['base64 noncanonical',{...input,content:input.content+'\n'}],['PNG truncated',{...input,content:photo.subarray(0,-1).toString('base64')}],['PNG CRC changed',{...input,content:Buffer.from(photo.map((v,i)=>i===45?v^1:v)).toString('base64')}],['encoding mismatch',{...input,encoding:'utf8'}],['empty text',{content:''}],['oversize text',{content:'x'.repeat(1048577)}],['JPEG disguised PNG',{...input,mediaType:'image/jpeg'}]])pass('reject '+name,()=>assert.throws(()=>decodeDocument(b)));
const out='.runtime/presentation/photo';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/synthetic-meal.png',photo);fs.writeFileSync(out+'/decoder-tests.json',JSON.stringify(checks,null,2));console.log(JSON.stringify({status:'PASS',checks:checks.length}));
module.exports={png};
