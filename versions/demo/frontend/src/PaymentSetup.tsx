import type {FormEvent, ReactNode} from 'react';
import {id, ZeroAddress} from 'ethers';
import {ApprovalPicker} from './ApprovalPicker';
import type {User, Workspace} from './api';
import {hash, request, transact} from './wallet';

const subject = id('PAYMENT_BINDING');
const contract = 'EvidenceAnchoring';

interface Props {
  user: User;
  binding: NonNullable<Workspace['paymentBinding']>;
  busy: boolean;
  error: ReactNode;
  act: (fn: () => Promise<unknown>) => Promise<void>;
  progress: (message: string) => void;
}

export function PaymentSetup({user, binding, busy, error, act, progress}: Props) {
  const payload = hash(['address'], [binding.target]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const approval = String(new FormData(event.currentTarget).get('request') ?? '').trim();

    void act(() => approval
      ? transact(user, contract, 'bindPayment', [binding.target, approval], progress)
      : request(user, contract, 'GOVERN', subject, payload, progress));
  }

  return <section aria-labelledby="payment-setup-title">
    <h2 id="payment-setup-title">Konfigurasi pembayaran simulasi</h2>
    {binding.current.toLowerCase() === ZeroAddress ? <>
      <p>Hubungkan kontrak pembayaran sekali untuk menyelesaikan pengiriman yang sudah diotorisasi.</p>
      <form onSubmit={submit}>
        <label>ID persetujuan konfigurasi
          <input name="request" placeholder="Kosongkan saat mengajukan"/>
        </label>
        <ApprovalPicker user={user} busy={busy} contract={contract} action="GOVERN" resolve={() => ({subject, payload})}/>
        {error}
        <button disabled={busy}>Ajukan / terapkan konfigurasi</button>
      </form>
    </> : <p role="alert">Alamat kontrak pembayaran berbeda dari konfigurasi demo. Hubungi pengelola jaringan.</p>}
  </section>;
}
