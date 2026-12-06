import {useEffect,useId,useState} from 'react';
import {
  ArrowUpRight, Check, ChevronDown, CircleAlert, CircleCheck, Copy,
  Network, PlugZap, Puzzle, ShieldCheck, UserRound,
} from 'lucide-react';
import type {User} from './api';
import {DeliveryMotion} from './LoadingRoute';
import {copyMetaMaskRpc,setupMetaMask,signer} from './wallet';
import './wallet-panel.css';

const demoChainId = 20261201n;
const roles = new Set(['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','SCHOOL','INVESTIGATOR']);
const installUrl = 'https://metamask.com/download';
const initialConnection = {metaMask:false,provider:false,network:false,account:''};
type Connection = typeof initialConnection;
type Feedback = {message:string; error:boolean};

function WalletFox({small=false}:{small?:boolean}) {
  return <span className={'wallet-fox'+(small?' wallet-fox-small':'')} aria-hidden="true">
    <i/><i/><i/><i/><i/>
  </span>;
}

async function readConnection(provider:Window['ethereum']):Promise<Connection> {
  if (!provider) return initialConnection;
  const [accounts,chain] = await Promise.all([
    provider.request({method:'eth_accounts'}),
    provider.request({method:'eth_chainId'}),
  ]);
  return {
    metaMask: Boolean(provider.isMetaMask),
    provider:true,
    network: BigInt(chain)===demoChainId,
    account: typeof accounts?.[0]==='string'?accounts[0]:'',
  };
}

function walletSummary(connection:Connection,account:string|null) {
  if (!connection.provider) return {
    headline:'Siapkan MetaMask',
    description:'Pasang ekstensi MetaMask di browser untuk menyiapkan jaringan demo dan menandatangani transaksi.',
    badge:'Ekstensi belum terdeteksi', ready:false,
  };
  if (!connection.network) return {
    headline:'Atur jaringan SPPG Chain',
    description:'Pilih jaringan demo di MetaMask sebelum menghubungkan akun.',
    badge:'Periksa jaringan', ready:false,
  };
  if (!connection.account) return {
    headline:'Hubungkan wallet Anda',
    description:'Buka MetaMask, pilih akun demo Anda, lalu izinkan situs ini melihat alamat akun.',
    badge:'Perlu koneksi', ready:false,
  };
  if (connection.account.toLowerCase()!==account?.toLowerCase()) return {
    headline:'Pilih akun yang sesuai',
    description:'Ganti akun aktif di MetaMask. Cocokkan alamatnya dengan alamat akun aplikasi di bawah.',
    badge:'Akun berbeda', ready:false,
  };
  return {
    headline:'Wallet siap digunakan',
    description:'Akun dan jaringan sudah cocok. MetaMask akan meminta konfirmasi saat Anda menandatangani transaksi.',
    badge:'Siap menandatangani', ready:true,
  };
}

export function WalletStatus({user,compact=false}:{user:User;compact?:boolean}) {
  if (!roles.has(user.role)) return null;
  return <WalletConnection user={user} compact={compact}/>;
}

function WalletConnection({user,compact}:{user:User;compact:boolean}) {
  const headingId=useId();
  const [connection,setConnection]=useState<Connection>(initialConnection);
  const [checking,setChecking]=useState(true);
  const [action,setAction]=useState<'setup'|'connect'|null>(null);
  const [feedback,setFeedback]=useState<Feedback|null>(null);

  useEffect(()=>{
    let active=true;
    let revision=0;
    let subscribed:Window['ethereum'];
    async function inspect() {
      const provider=window.ethereum;
      const current=++revision;
      try {
        const result=await readConnection(provider);
        if (active&&current===revision) setConnection(result);
      } catch {
        if (active&&current===revision) {
          setConnection({...initialConnection,metaMask:Boolean(provider?.isMetaMask),provider:Boolean(provider)});
          setFeedback({message:'Wallet belum dapat diperiksa. Buka ekstensi dan coba hubungkan kembali.',error:true});
        }
      } finally {
        if (active&&current===revision) setChecking(false);
      }
    }
    function listen() {
      if (subscribed!==window.ethereum) {
        subscribed?.removeListener?.('accountsChanged',onChange);
        subscribed?.removeListener?.('chainChanged',onChange);
        subscribed?.removeListener?.('disconnect',onChange);
        subscribed=window.ethereum;
        subscribed?.on?.('accountsChanged',onChange);
        subscribed?.on?.('chainChanged',onChange);
        subscribed?.on?.('disconnect',onChange);
      }
      void inspect();
    }
    function onChange() {
      setFeedback(null);
      void inspect();
    }
    listen();
    window.addEventListener('ethereum#initialized',listen);
    return ()=>{
      active=false;
      window.removeEventListener('ethereum#initialized',listen);
      subscribed?.removeListener?.('accountsChanged',onChange);
      subscribed?.removeListener?.('chainChanged',onChange);
      subscribed?.removeListener?.('disconnect',onChange);
    };
  },[user.account]);

  const summary=walletSummary(connection,user.account);
  const status=checking?'Memeriksa wallet':summary.badge;
  const accountMatches=Boolean(connection.account)&&connection.account.toLowerCase()===user.account?.toLowerCase();
  const steps=[
    {label:'Ekstensi', icon:Puzzle, detail:connection.metaMask?'MetaMask terdeteksi':connection.provider?'Wallet EVM terdeteksi':'Pasang MetaMask', done:connection.provider},
    {label:'Jaringan', icon:Network, detail:connection.network?'SPPG Chain Demo':'Pilih jaringan demo', done:connection.network},
    {label:'Akun', icon:UserRound, detail:accountMatches?'Alamat cocok':connection.account?'Ganti akun aktif':'Hubungkan akun demo', done:accountMatches},
  ];

  const nextStep=steps.findIndex(step=>!step.done);
  const needsNetwork=connection.metaMask&&!connection.network;

  async function run(kind:'setup'|'connect') {
    setAction(kind);
    setFeedback(null);
    try {
      if (kind==='setup') await setupMetaMask();
      else await signer(user);
      const result=await readConnection(window.ethereum);
      const verified=walletSummary(result,user.account);
      setConnection(result);
      setFeedback({
        message:kind==='setup'?(verified.ready?'Jaringan dan akun sudah cocok.':'Jaringan sudah disiapkan. Hubungkan akun demo Anda.'):verified.ready?'Akun dan jaringan berhasil diverifikasi.':verified.description,
        error:kind==='connect'&&!verified.ready,
      });
    } catch (error) {
      setFeedback({message:error instanceof Error?error.message:'Wallet belum dapat diperiksa.',error:true});
    } finally {
      setAction(null);
    }
  }

  const panel=<section className={'metamask-panel'+(summary.ready?' is-ready':'')} aria-labelledby={headingId}>
    <div className="metamask-hero">
      <div className="metamask-galaxy" aria-hidden="true">
        <span className="metamask-planet"/>
        <span className="metamask-planet-ring"/>
        <span className="metamask-moon"/>
      </div>
      <div className="metamask-stars" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
      <div className="metamask-hero-art" aria-hidden="true">
        <span className="metamask-orbit"><i/><i/><i/></span>
        <WalletFox/>
      </div>
      <div className="metamask-heading">
        <p>Wallet transaksi <span aria-hidden="true">&middot;</span> MetaMask</p>
        <h2 id={headingId}>{checking?'Memeriksa koneksi wallet':summary.headline}</h2>
        {!checking&&<p>{summary.description}</p>}
      </div>
      <span className={'metamask-status'+(summary.ready?' is-ready':'')} role="status">
        {summary.ready?<CircleCheck size={15} aria-hidden="true"/>:<span className="metamask-status-dot" aria-hidden="true"/>}{status}
      </span>
    </div>

    <ol className="metamask-checklist" aria-label="Kesiapan wallet">
      {steps.map(({label,detail,done,icon:Icon},index)=><li key={label} data-checked={done} aria-current={!checking&&index===nextStep?'step':undefined}>
        <span className="metamask-step-sky" aria-hidden="true">
          <span className="metamask-stars"><i/><i/><i/></span>
        </span>
        <span className="metamask-step-mark" aria-hidden="true">
          <Icon size={18}/>
          {done&&<span className="metamask-step-check"><Check size={10} strokeWidth={3}/></span>}
        </span>
        <div><strong>{label}</strong><small>{detail}</small></div>
      </li>)}
    </ol>

    <div className="metamask-controls">
      <div className="metamask-account">
        <div>
          <strong>Alamat wallet untuk akun ini</strong>
          <code>{user.account??'Belum terdaftar'}</code>
        </div>
        {user.account&&<button className="secondary metamask-copy" type="button" aria-label="Salin alamat akun" onClick={async()=>{
          if(!user.account)return;
          try {
            await navigator.clipboard.writeText(user.account);
            setFeedback({message:'Alamat akun disalin.',error:false});
          } catch {
            setFeedback({message:'Alamat belum dapat disalin. Anda bisa memilih teks alamat di atas.',error:true});
          }
        }}><Copy size={16} aria-hidden="true"/></button>}
      </div>
      {!checking&&<div className="metamask-actions">
        {!connection.provider
          ?<a className="metamask-install" href={installUrl} target="_blank" rel="noopener noreferrer">Unduh MetaMask <ArrowUpRight size={16} aria-hidden="true"/></a>
          :needsNetwork
            ?<button type="button" className="metamask-primary" disabled={!!action} onClick={()=>void run('setup')}>
              {action==='setup'?<DeliveryMotion/>:<Network size={17} aria-hidden="true"/>} Siapkan jaringan MetaMask
            </button>
            :<button type="button" className="metamask-primary" disabled={!!action||!user.account} onClick={()=>void run('connect')}>
              {action==='connect'?<DeliveryMotion/>:<PlugZap size={17} aria-hidden="true"/>} {summary.ready?'Periksa koneksi wallet':'Hubungkan dan periksa wallet'}
            </button>}
      </div>}
      {action&&<p className="metamask-feedback" role="status">Periksa permintaan di jendela MetaMask.</p>}
      {feedback&&<p className={'metamask-feedback '+(feedback.error?'is-error':'is-success')} role={feedback.error?'alert':'status'}>
        {feedback.error?<CircleAlert size={17} aria-hidden="true"/>:<ShieldCheck size={17} aria-hidden="true"/>}{feedback.message}
      </p>}
    </div>

    <details className="metamask-advanced">
      <summary>Pengaturan lanjutan <ChevronDown size={15} aria-hidden="true"/></summary>
      <p>Jika jaringan demo sudah ditambahkan sebelumnya, Anda dapat menyalin URL RPC untuk memperbarui pengaturan MetaMask.</p>
      <div className="metamask-advanced-actions">
        {connection.metaMask&&connection.network&&<button type="button" className="secondary" disabled={!!action} onClick={()=>void run('setup')}>
          Siapkan ulang jaringan MetaMask
        </button>}
        <button type="button" className="secondary" disabled={!!action} onClick={async()=>{
          try {
            await copyMetaMaskRpc();
            setFeedback({message:'RPC disalin. Tempel di pengaturan jaringan MetaMask.',error:false});
          } catch {
            setFeedback({message:'RPC belum dapat disalin. Periksa izin clipboard browser.',error:true});
          }
        }}>Salin RPC untuk MetaMask</button>
      </div>
      <small>Jaga kerahasiaan URL RPC, frasa pemulihan, dan private key.</small>
    </details>
  </section>;

  if (!compact) return panel;
  return <details className="overview-wallet metamask-disclosure">
    <summary><WalletFox small/> Wallet transaksi <span>{status}</span><ChevronDown size={16} aria-hidden="true"/></summary>
    {panel}
  </details>;
}
