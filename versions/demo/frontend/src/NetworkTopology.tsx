import {Activity, Building2, Database, Landmark, School, ShieldCheck} from 'lucide-react';
import './network-monitor.css';

export interface NetworkValidator {
  institution: string;
  available: boolean;
  height?: number;
  chainId?: string;
  latencyNs?: string;
}

export interface NetworkSnapshot {
  validators: NetworkValidator[];
  consistent: boolean;
  comparisonHeight: number | null;
  blockHashes: (string | null)[];
}

const institutions = {
  BGN: {icon: Landmark, tone: 'green'},
  Pemda: {icon: Building2, tone: 'gold'},
  Inspektorat: {icon: ShieldCheck, tone: 'coral'},
  Kemendikdasmen: {icon: School, tone: 'blue'},
};
const format = new Intl.NumberFormat('id-ID');

export function NetworkTopology({snapshot}: {snapshot: NetworkSnapshot}) {
  const online = snapshot.validators.filter(node => node.available).length;
  const different = new Set(snapshot.blockHashes.filter(Boolean)).size > 1;
  const status = snapshot.consistent ? 'Hash blok konsisten' : different ? 'Hash blok berbeda' : 'Konsistensi belum terverifikasi';

  return <figure className="network-map">
    <div className="network-map-grid">
      <div className="network-ledger" data-health={snapshot.consistent ? 'consistent' : different ? 'different' : 'unverified'}>
        <span className="network-ledger-art" aria-hidden="true"><Database size={38} strokeWidth={1.5}/></span>
        <strong>Ledger bersama</strong>
        <span className="network-ledger-status">{status}</span>
      </div>
      {snapshot.validators.map((node, index) => {
        const institution = institutions[node.institution as keyof typeof institutions] ?? {icon: Building2, tone: 'gold'};
        const Icon = institution.icon;
        return <article className="network-validator" key={node.institution} data-position={index} data-tone={institution.tone} data-online={node.available}>
          <div className="network-validator-heading"><span className="network-validator-icon"><Icon size={19} aria-hidden="true"/></span><strong>{node.institution}</strong></div>
          <div className="network-validator-data">
            <span className="network-rpc-indicator"><i aria-hidden="true"/>{node.available ? 'RPC tersedia' : 'RPC tidak tersedia'}</span>
            {node.height != null && <span>Blok {format.format(node.height)}</span>}
          </div>
        </article>;
      })}
    </div>
    <figcaption className="network-map-summary">
      <span><Activity size={16} aria-hidden="true"/> <strong>{online} dari {snapshot.validators.length}</strong> RPC tersedia</span>
      {snapshot.comparisonHeight != null && <span>Blok pembanding <strong>#{format.format(snapshot.comparisonHeight)}</strong></span>}
    </figcaption>
  </figure>;
}
