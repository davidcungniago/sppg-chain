export type QrReader={kind:'native'|'local';read:(video:HTMLVideoElement)=>Promise<string|null>;close:()=>void};
export async function createQrReader():Promise<QrReader>{
 const Detector=(window as any).BarcodeDetector;
 if(Detector){try{if(!Detector.getSupportedFormats||(await Detector.getSupportedFormats()).includes('qr_code')){const detector=new Detector({formats:['qr_code']});return{kind:'native',read:async video=>{const codes=await detector.detect(video);return codes.find((code:any)=>typeof code.rawValue==='string')?.rawValue??null;},close:()=>{}};}}catch{/* A missing/broken constructor uses the local decoder below. */}}
 const {default:jsQR}=await import('jsqr');
 const canvas=document.createElement('canvas'),context=canvas.getContext('2d',{willReadFrequently:true});
 if(!context)throw Error('QR_CANVAS_UNAVAILABLE');
 return{kind:'local',read:async video=>{
  if(video.readyState<2||!video.videoWidth||!video.videoHeight)return null;
  // Bound each decoded frame; never send camera pixels to the backend.
  const scale=Math.min(1,800/Math.max(video.videoWidth,video.videoHeight),Math.sqrt(480000/(video.videoWidth*video.videoHeight))),width=Math.max(1,Math.floor(video.videoWidth*scale)),height=Math.max(1,Math.floor(video.videoHeight*scale));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  context.drawImage(video,0,0,width,height);const image=context.getImageData(0,0,width,height);
  return jsQR(image.data,width,height,{inversionAttempts:'dontInvert'})?.data??null;
 },close:()=>{canvas.width=0;canvas.height=0;}};
}
