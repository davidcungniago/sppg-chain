import {Activity, BookOpen, Boxes, Eye, Network, ShieldCheck, Vote} from 'lucide-react';
import {useQuery} from '@tanstack/react-query';
import {LoadingRoute} from './LoadingRoute';
import {api} from './api';
import './observer.css';

interface ObserverSnapshot {
  available: boolean;
  consistent: boolean;
  height?: number;
  validatorCount?: number;
  observerIsValidator?: boolean;
  readOnlyBoundary?: boolean;
}

const format = new Intl.NumberFormat('id-ID');

export function Observer() {
  const q = useQuery({
    queryKey: ['observer'],
    queryFn: () => api<ObserverSnapshot>('/network/observer'),
    refetchInterval: 15000,
  });
  const data = q.data;
  const formatNumber = (value?: number) => value == null ? 'Belum tersedia' : format.format(value);
  const voting = data?.observerIsValidator === true
    ? 'Ya, periksa konfigurasi'
    : data?.observerIsValidator === false ? 'Tidak ikut voting' : 'Belum terverifikasi';
  const cards = data ? [
    {label: 'Ketersediaan RPC', value: data.available ? 'Tersedia' : 'Tidak tersedia', icon: Activity, tone: data.available ? 'green' : 'coral'},
    {label: 'Blok pembanding', value: formatNumber(data.height), icon: Boxes, tone: 'gold'},
    {label: 'Kesesuaian hash', value: data.consistent ? 'Sinkron dengan validator' : 'Belum terverifikasi', icon: ShieldCheck, tone: data.consistent ? 'green' : 'gold'},
    {label: 'Jumlah validator', value: formatNumber(data.validatorCount), icon: Network, tone: 'blue'},
    {label: 'Keanggotaan voting QBFT', value: voting, icon: Vote, tone: data.observerIsValidator === true ? 'coral' : 'blue'},
  ] : [];

  return <section className="observer-panel" aria-labelledby="observer-title">
    <div className="observer-header">
      <div>
        <h2 id="observer-title">Node observer BPK/BPKP</h2>
        <p>Memantau salinan catatan blockchain di jaringan demonstrasi satu host.</p>
      </div>
      {data?.readOnlyBoundary && <span className="observer-badge"><Eye size={15} aria-hidden="true"/> RPC baca-saja</span>}
    </div>
    <div className="observer-body">
      {q.isPending ? <LoadingRoute label="Memeriksa sinkronisasi..."/> : q.isError ? <p role="alert">Status observer tidak dapat dimuat.</p> : <>
        <div className="observer-diagram" data-sync={data?.consistent === true}>
          <div className="observer-diagram-node">
            <span className="observer-diagram-icon" aria-hidden="true"><Network size={30} strokeWidth={1.6}/></span>
            <strong>Validator QBFT</strong>
          </div>
          <div className="observer-link">
            <span aria-hidden="true"/>
            <small>Perbandingan hash blok</small>
          </div>
          <div className="observer-diagram-node observer-diagram-reader">
            <span className="observer-diagram-icon" aria-hidden="true"><BookOpen size={30} strokeWidth={1.6}/></span>
            <strong>Observer BPK/BPKP</strong>
          </div>
        </div>
        <dl className="observer-metrics">
          {cards.map(({label, value, icon: Icon, tone}) => <div className="observer-metric" data-tone={tone} key={label}>
            <dt><span className="observer-metric-icon"><Icon size={17} aria-hidden="true"/></span>{label}</dt>
            <dd>{value}</dd>
          </div>)}
        </dl>
      </>}
    </div>
  </section>;
}
