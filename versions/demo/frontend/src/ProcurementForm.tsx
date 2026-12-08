import {useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {ArrowRight, ClipboardList, Package, ReceiptText, ShieldCheck} from 'lucide-react';
import {ApprovalPicker} from './ApprovalPicker';
import {VendorSelect} from './VendorNames';
import {api, ApiError} from './api';
import type {User, Workspace} from './api';
import {hash, identifier, request, transact} from './wallet';
import './procurement-form.css';

interface Props {
  user: User;
  workspace: Workspace;
  busy: boolean;
  error: ReactNode;
  act: (action: () => Promise<unknown>) => Promise<void>;
  progress: (message: string) => void;
}

export function ProcurementForm({user, workspace, busy, error, act, progress}: Props) {
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const total = /^\d+$/.test(quantity) && /^\d+$/.test(price)
    ? BigInt(quantity) * BigInt(price)
    : null;

  function approvalBinding(fields: Record<string, string>) {
    const subject = identifier(fields.procurement);
    const document = identifier(fields.digest);
    const payload = hash(
      ['bytes32', 'bytes32', 'bytes32', 'uint256', 'uint256', 'bytes32', 'uint64'],
      [subject, user.scope, fields.vendor, fields.quantity, fields.price, document, 1],
    );
    return {subject, document, payload};
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;

    void act(async () => {
      const {subject, document, payload} = approvalBinding(fields);
      if (!fields.request) {
        return request(user, 'EvidenceAnchoring', 'PROCUREMENT', subject, payload, progress);
      }
      await transact(user, 'EvidenceAnchoring', 'createProcurement', [
        subject, user.scope, fields.vendor, fields.quantity, fields.price, document, fields.request,
      ], progress);

      const name = fields.procurement.trim();
      if (name && !/^0x[0-9a-fA-F]{64}$/.test(name)) {
        try {
          await api('/ui/resource-names/procurement/' + subject, {name}, {method: 'PUT'});
        } catch (error) {
          if (!(error instanceof ApiError && error.code === 'RESOURCE_NAME_CONFLICT')) {
            progress('Pengadaan tercatat, tetapi nama tampilan belum tersimpan. Beri nama melalui daftar pengadaan.');
          }
        }
      }
    });
  }

  return <section className="procurement-form-card" aria-labelledby="procurement-form-title">
    <div className="procurement-form-header">
      <div>
        <h2 id="procurement-form-title">Pengadaan baru</h2>
        <p>Isi kebutuhan porsi dan biaya untuk diajukan ke institusi.</p>
      </div>
      <div className="procurement-header-art" aria-hidden="true"><Package size={42} strokeWidth={1.4}/></div>
    </div>
    <form className="procurement-form" onSubmit={submit} onChange={event => {
      const approval = event.currentTarget.elements.namedItem('request') as HTMLInputElement;
      if (event.nativeEvent.target !== approval) approval.value = '';
    }}>
      <div className="procurement-form-grid">
        <fieldset className="procurement-group procurement-data">
          <legend><ClipboardList size={17} aria-hidden="true"/> Data pengadaan</legend>
          <label>Identitas pengadaan<input name="procurement" required placeholder="Contoh: MBG-01"/></label>
          <VendorSelect vendors={workspace.entities.filter(entity => entity.kind === 2)}/>
          <label>Referensi dokumen pengadaan
            <input name="digest" required placeholder="Contoh: surat-pengadaan-001" aria-describedby="procurement-document-help"/>
            <small id="procurement-document-help">Masukkan nomor atau keterangan dokumen.</small>
          </label>
        </fieldset>
        <fieldset className="procurement-group procurement-cost">
          <legend><ReceiptText size={17} aria-hidden="true"/> Rincian biaya</legend>
          <label>Jumlah porsi<input id="procurement-quantity" name="quantity" required type="number" min={1} value={quantity} onChange={event => setQuantity(event.target.value)}/></label>
          <label>Harga per porsi <small>(Rp simulasi)</small>
            <input id="procurement-price" name="price" required type="number" min={1} value={price} onChange={event => setPrice(event.target.value)}/>
          </label>
          <div className="procurement-total">
            <span>Estimasi total biaya</span>
            <output htmlFor="procurement-quantity procurement-price">{total===null?'—':'Rp '+total.toLocaleString('id-ID')}</output>
            <small>Rupiah simulasi</small>
          </div>
        </fieldset>
      </div>
      <fieldset className="procurement-group procurement-approval">
        <legend><ShieldCheck size={17} aria-hidden="true"/> Persetujuan</legend>
        <p>Setelah disetujui, gunakan identitas, vendor, jumlah, harga, dan referensi dokumen yang sama untuk mencari persetujuannya.</p>
        <div className="procurement-approval-controls">
          <label>ID persetujuan
            <input name="request" list="approved-workflow-requests" placeholder="Kosongkan saat mengajukan"/>
          </label>
          <ApprovalPicker w={workspace} user={user} busy={busy} contract="EvidenceAnchoring" action="PROCUREMENT" resolve={approvalBinding}/>
        </div>
      </fieldset>
      {error}
      <div className="procurement-form-footer">
        <button disabled={busy}>Ajukan / eksekusi pengadaan <ArrowRight size={17} aria-hidden="true"/></button>
      </div>
    </form>
  </section>;
}
