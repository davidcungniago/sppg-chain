import {DistributionView} from './api';

type ReceiptToken={id:string;nonce:string;distributionId:string;schoolId:string;revision:string;action:'CONFIRM_RECEIPT';expiresIn:300;expiresAt:string};
export type ReceiptTokenReview={kind:'empty'|'error'|'ready';message:string;value?:ReceiptToken;distribution?:DistributionView};
const hex32=/^0x[0-9a-fA-F]{64}$/;
const same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();

export function reviewReceiptToken(text:string,schoolId:string|null,distributions:DistributionView[],now=Date.now()):ReceiptTokenReview{
 if(!text.trim())return{kind:'empty',message:'Tempel token QR atau pindai kode untuk melihat detail penerimaan.'};
 let value:unknown;try{value=JSON.parse(text);}catch{return{kind:'error',message:'Token harus berupa JSON yang valid. Periksa salinan atau pindai ulang QR.'};}
 if(!value||typeof value!=='object'||Array.isArray(value))return{kind:'error',message:'Isi token tidak sesuai format penerimaan.'};
 const token=value as Record<string,unknown>;
 if(typeof token.id!=='string'||!token.id||typeof token.nonce!=='string'||!token.nonce||typeof token.distributionId!=='string'||!hex32.test(token.distributionId)||typeof token.schoolId!=='string'||!hex32.test(token.schoolId)||typeof token.revision!=='string'||!/^[0-9]+$/.test(token.revision)||token.action!=='CONFIRM_RECEIPT'||token.expiresIn!==300||typeof token.expiresAt!=='string'||!Number.isFinite(Date.parse(token.expiresAt)))return{kind:'error',message:'Token tidak lengkap atau memiliki metadata yang tidak valid.'};
 const parsed=token as ReceiptToken;
 if(Date.parse(parsed.expiresAt)<=now)return{kind:'error',message:'Token sudah kedaluwarsa. Minta token baru untuk distribusi ini.'};
 if(!schoolId||!same(parsed.schoolId,schoolId))return{kind:'error',message:'Sekolah tujuan pada token tidak cocok dengan akun yang aktif.'};
 const distribution=distributions.find(d=>same(d.id,parsed.distributionId));
 if(!distribution)return{kind:'error',message:'Distribusi pada token tidak tersedia dalam lingkup akun ini.'};
 if(distribution.state!==1)return{kind:'error',message:'Distribusi ini tidak lagi menunggu penerimaan.'};
 if(!same(distribution.schoolId,parsed.schoolId)||distribution.revision!==parsed.revision)return{kind:'error',message:'Sekolah atau revisi distribusi pada token tidak cocok dengan data terbaru.'};
 return{kind:'ready',message:'Token siap diperiksa. Validasi akhir tetap dilakukan oleh server.',value:parsed,distribution};
}

export function ReceiptReview({review,quantity,accepted,onQuantity,onAccepted}:{review:ReceiptTokenReview;quantity:string;accepted:boolean;onQuantity:(s:string)=>void;onAccepted:(b:boolean)=>void}){
 if(review.kind==='empty')return <div className="receipt-review empty" role="status"><p>{review.message}</p></div>;
 if(review.kind==='error')return <div className="receipt-review error" role="alert">{review.message}</div>;
 const token=review.value!,distribution=review.distribution!,quantityError=quantity!==''&&!/^[0-9]+$/.test(quantity);
 return <div className="receipt-review" aria-labelledby="receipt-review-heading"><h3 id="receipt-review-heading">Periksa tujuan sebelum menandatangani</h3><dl><div><dt>Distribusi</dt><dd>{token.distributionId}</dd></div><div><dt>Sekolah tujuan</dt><dd>{token.schoolId}</dd></div><div><dt>Revisi</dt><dd>{token.revision}</dd></div><div><dt>Jumlah tercatat</dt><dd>{distribution.quantity} unit</dd></div><div><dt>Digest dokumen</dt><dd>{distribution.digest}</dd></div><div><dt>Berlaku sampai</dt><dd>{new Date(token.expiresAt).toLocaleString('id-ID')}</dd></div></dl><label>Jumlah diterima (kosong = {distribution.quantity} unit)<input type="text" inputMode="numeric" pattern="[0-9]*" value={quantity} aria-invalid={quantityError} aria-describedby="receipt-quantity-help" onChange={e=>onQuantity(e.target.value)}/></label><small id="receipt-quantity-help">Isi bilangan bulat nol atau lebih. Jumlah berbeda akan menahan distribusi sebagai sengketa.</small>{quantityError&&<p className="error" role="alert">Jumlah diterima harus bilangan bulat nol atau lebih.</p>}<label>Keputusan sekolah<select value={accepted?'accept':'reject'} onChange={e=>onAccepted(e.target.value==='accept')}><option value="accept">Konfirmasi penerimaan</option><option value="reject">Tolak penerimaan</option></select></label><p className="muted">{accepted?'Konfirmasi menandatangani jumlah, digest, dan revisi distribusi.':'Penolakan menahan pembayaran. Tanda tangan tetap mengikat jumlah, digest, dan revisi distribusi.'}</p></div>;
}
