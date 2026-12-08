export interface User{id:string;role:string;scope:string|null;institution:number|null;account:string|null;}
export interface DistributionView{id:string;procurementId:string;schoolId:string;quantity:string;digest:string;revision:string;state:number;evidenceId:string;anchoringMethod:number;authorized:boolean;settled:boolean;}
export interface ApprovalView{id:string;target:string;proposer:string;action:string;subject:string;payload:string;version:string;expiry:number;required:number;voted:number;state:number;approved:boolean;minimumApprovals?:number;rejected?:number;}
export interface EvidenceView{id:string;distribution_id:string;record:Record<string,string>;status:string;queue_status:string|null;}
export interface Workspace{entities:{id:string;kind:number;active:boolean;canEditName?:boolean}[];procurements:Record<string,string>[];distributions:DistributionView[];requests:ApprovalView[];evidence:EvidenceView[];budget:string[]|null;paymentBinding?:{current:string;target:string};asOf:string;institutions:{id:number;name:string}[];truncated:boolean;scope:string;authority:string;}
let session:string|null=null;
let sessionVersion=0;
export const setSession=(token:string|null)=>{session=token;sessionVersion++;};
export class ApiError extends Error{constructor(public status:number,public code:string,public requestId?:string){super(code);}}
const labels:Record<string,string>={
 QR_EXPIRED:'Token QR sudah kedaluwarsa. Terbitkan token baru.',
 QR_ALREADY_USED:'Token QR sudah digunakan. Periksa status penerimaan.',
 QR_CANCELLED:'Token QR telah dibatalkan. Minta token baru.',
 QR_INVALID:'Token QR tidak valid. Salin seluruh token asli atau pindai ulang.',
 QR_METADATA_ALTERED:'Isi token berbeda dari token asli. Pindai ulang atau salin token lengkap.',
 SPPG_SCOPE:'SPPG tujuan berbeda dari SPPG yang terikat ke akun operator ini. Gunakan ID SPPG aktif yang ditampilkan di formulir.',
 SCHOOL_SCOPE:'Token ini ditujukan untuk sekolah lain.',
 QR_UNAVAILABLE:'Token tidak tersedia atau sedang diproses. Periksa status sebelum mencoba lagi.',
 DOCUMENT_REQUIRED:'Unggah dokumen atau isi teks bukti.',
 DISTRIBUTION_DUPLICATE:'Identitas distribusi sudah digunakan.',
 DISTRIBUTION_INVALID:'Jumlah atau dokumen bukti tidak valid. Periksa sisa pengadaan dan isian dokumen.',
 APPROVAL_PAYLOAD_MISMATCH:'Isian tidak cocok dengan persetujuan. Gunakan isian asli, termasuk huruf besar, spasi, dan baris baru.',
 EVIDENCE_SEQUENCE_CHANGED:'Urutan bukti berubah. Buka ulang formulir atau tanda tangani kembali.',
 EVIDENCE_QUEUE_FULL:'Antrean tanda tangan penuh. Selesaikan bukti terdahulu sebelum menambah bukti.',
VENDOR_NAME_CONFLICT:'Nama sudah diubah oleh pengguna lain. Data terbaru dimuat; periksa sebelum menyimpan lagi.',VENDOR_NOT_ACTIVE:'Vendor tidak aktif atau tidak terdaftar.',INVALID_VENDOR_NAME:'Nama vendor tidak valid.',INVALID_DOCUMENT:'Berkas tidak valid. Gunakan TXT UTF8, PNG atau JPEG sintetis sesuai batas format.',FILE_TOO_LARGE:'Ukuran berkas melebihi 1 MiB.',DOCUMENT_UNAVAILABLE:'Berkas bukti tidak tersedia.',DOCUMENT_INTEGRITY_FAILURE:'Berkas bukti berubah dan gagal pemeriksaan digest.',INVALID_CREDENTIALS:'Nama pengguna atau kata sandi tidak sesuai.',INVALID_SESSION:'Sesi berakhir. Silakan masuk kembali.',ROLE_FORBIDDEN:'Peran Anda tidak diizinkan melakukan tindakan ini.',CONTRACT_REVERTED:'Transaksi ditolak kontrak. Periksa persetujuan, status, bukti, dan saldo simulasi.',DEPENDENCY_UNAVAILABLE:'Layanan database atau blockchain belum tersedia.',QR_INVALID_OR_REPLAY:'Token QR tidak valid, kedaluwarsa, atau sudah digunakan.',DOCUMENT_BINDING:'Dokumen berbeda dari dokumen pengiriman atau koreksi. Gunakan berkas asli atau teks persis sama, termasuk huruf besar, spasi, dan baris baru.',RESOURCE_SCOPE:'Data berada di luar lingkup akun Anda.'};
export const explain=(error:unknown)=>error instanceof ApiError?labels[error.code]||`Permintaan ditolak (${error.code}).`:error instanceof Error?error.message:'Terjadi kesalahan.';
export async function api<T=any>(url:string,body?:unknown,options:RequestInit={}):Promise<T>{const requestVersion=sessionVersion;const r=await fetch('/api'+url,{...options,method:options.method||(body===undefined?'GET':'POST'),headers:{'X-SPPG-Client':'frontend',...(session?{Authorization:'Bearer '+session}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...options.headers},body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();if(!r.ok){if(requestVersion===sessionVersion&&r.status===401&&url!=='/auth/login'&&(session||url!=='/me'))window.dispatchEvent(new Event('session-expired'));throw new ApiError(r.status,data.error?.code||'DEPENDENCY_UNAVAILABLE',data.error?.requestId);}return data;}
export function download(name:string,data:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}

export async function exportCsv(){const requestVersion=sessionVersion;const response=await fetch('/api/research/export.csv',{headers:{'X-SPPG-Client':'frontend',...(session?{Authorization:'Bearer '+session}:{})}});if(!response.ok){if(requestVersion===sessionVersion&&response.status===401)window.dispatchEvent(new Event('session-expired'));throw new ApiError(response.status,'EXPORT_FAILED');}const objectUrl=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=objectUrl;link.download='sppg-diagnostics.csv';link.click();URL.revokeObjectURL(objectUrl);}
