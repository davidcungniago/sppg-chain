import {
  Building2, ClipboardCheck, FileCheck, FlaskConical, History, Inbox, Network,
  ReceiptText, ScanLine, SearchCheck, ShieldCheck, ShoppingBasket, Truck,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';

export type OverviewStep = {
  route:string;
  label:string;
  description:string;
  icon:LucideIcon;
};

type Journey = {title:string;steps:OverviewStep[]};

const approvals:Journey = {
  title:'Alur persetujuan institusi',
  steps:[
    {route:'approvals',label:'Tinjau dan setujui',description:'Buka antrean dan periksa rincian sebelum menandatangani.',icon:Inbox},
    {route:'proposals',label:'Pantau proposal',description:'Periksa apakah proposal masih menunggu atau sudah aktif.',icon:FileCheck},
    {route:'registration',label:'Cek registrasi',description:'Lihat lembaga yang sudah terdaftar di jaringan.',icon:Building2},
    {route:'approvals?view=all',label:'Lihat riwayat',description:'Telusuri pengajuan yang sudah ditinjau.',icon:History},
  ],
};

const journeys:Record<string,Journey> = {
  SPPG:{
    title:'Alur dari proposal ke pembayaran',
    steps:[
      {route:'proposals',label:'Proposal',description:'Ajukan rencana kegiatan.',icon:FileCheck},
      {route:'procurement',label:'Pengadaan',description:'Catat kebutuhan dan vendor.',icon:ShoppingBasket},
      {route:'distribution',label:'Distribusi',description:'Catat pengiriman ke sekolah.',icon:Truck},
      {route:'receipt',label:'Penerimaan',description:'Siapkan QR untuk sekolah tujuan.',icon:ClipboardCheck},
      {route:'evidence',label:'Bukti',description:'Periksa dan tambatkan bukti.',icon:ShieldCheck},
      {route:'payment',label:'Pembayaran',description:'Tinjau pembayaran simulasi.',icon:ReceiptText},
    ],
  },
  BGN:approvals,
  PEMDA:approvals,
  INSPEKTORAT:approvals,
  KEMENDIKDASMEN:approvals,
  SCHOOL:{
    title:'Alur penerimaan sekolah',
    steps:[
      {route:'distribution',label:'Cek pengiriman',description:'Cocokkan catatan distribusi dengan pengiriman yang tiba.',icon:Truck},
      {route:'receipt',label:'Konfirmasi penerimaan',description:'Validasi QR, isi jumlah porsi diterima, dan tanda tangani.',icon:ScanLine},
    ],
  },
  VENDOR:{
    title:'Alur vendor',
    steps:[
      {route:'procurement',label:'Lihat pengadaan',description:'Periksa pesanan, jumlah porsi, dan alokasi vendor.',icon:ShoppingBasket},
      {route:'distribution',label:'Pantau distribusi',description:'Lihat pengiriman terkait dan status sekolah.',icon:Truck},
    ],
  },
  AUDITOR:{
    title:'Alur pemeriksaan audit',
    steps:[
      {route:'audit',label:'Telusuri transaksi',description:'Cari peristiwa dan buka rincian transaksi.',icon:History},
      {route:'verification',label:'Verifikasi bukti',description:'Cocokkan bukti dengan catatan blockchain.',icon:ShieldCheck},
      {route:'network',label:'Periksa jaringan',description:'Lihat ketersediaan validator dan konsistensi blok.',icon:Network},
    ],
  },
  INVESTIGATOR:{
    title:'Alur penanganan sengketa',
    steps:[
      {route:'distribution',label:'Tinjau distribusi',description:'Periksa penolakan sekolah atau distribusi yang sedang disengketakan.',icon:SearchCheck},
      {route:'proposals',label:'Lihat proposal terkait',description:'Buka daftar proposal untuk meninjau rencana kegiatan.',icon:FileCheck},
    ],
  },
  RESEARCH:{
    title:'Alur penelusuran hasil riset',
    steps:[
      {route:'research',label:'Bandingkan hasil',description:'Pilih skenario di Research Lab dan ekspor data yang tersedia.',icon:FlaskConical},
      {route:'verification',label:'Periksa bukti',description:'Buka alat verifikasi independen.',icon:ShieldCheck},
      {route:'network',label:'Cek jaringan saat ini',description:'Lihat kondisi validator demo saat ini.',icon:Network},
    ],
  },
};

export function overviewJourney(role:string):Journey|undefined {
  return journeys[role];
}
