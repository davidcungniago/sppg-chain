import {useId,useRef,useState} from 'react';
import type {FormEvent,PointerEvent} from 'react';
import {ArrowRight,ArrowUpRight,Eye,EyeOff,FileCheck,Globe,LockKeyhole,SearchCheck,Truck,UserRound} from 'lucide-react';
import {LoginCity} from './LoginCity';
import {DeliveryMotion} from './LoadingRoute';
import {Logo} from './Logo';

const journey = [
  {id:'delivery', label:'Distribusi', icon:Truck, description:'SPPG mencatat jumlah porsi dan sekolah tujuan.'},
  {id:'receipt', label:'Penerimaan', icon:FileCheck, description:'Sekolah mengonfirmasi jumlah porsi yang diterima.'},
  {id:'proof', label:'Verifikasi', icon:SearchCheck, description:'Auditor mencocokkan bukti dengan catatan blockchain.'},
] as const;

const frontParts = ['leg-left', 'leg-right', 'body'];

function MascotEyes({active}:{active:boolean}) {
  const clipId = useId();
  const eyes = [
    {x:210, y:138, path:'M192 146 Q194 131 205 126 Q219 122 225 136 Q228 146 220 148 Q206 150 192 146Z'},
    {x:279, y:132, path:'M265 140 Q265 125 274 121 Q286 116 295 127 L299 135 Q285 136 277 143 Q269 145 265 140Z'},
  ];
  return <svg className="mascot-eyes" data-tracking={active} viewBox="0 0 500 500" aria-hidden="true">
    {eyes.map(({x,y,path},index)=><g key={x}>
      <defs><clipPath id={clipId+index}><path d={path}/></clipPath></defs>
      <g clipPath={'url(#'+clipId+index+')'}>
        <path d={path} fill="#fff4e6"/>
        <g className="mascot-pupil">
          <circle cx={x} cy={y} r="11" fill="#4a3025"/>
          <circle cx={x} cy={y} r="8.9" fill="#160f0c"/>
          <circle cx={x+3} cy={y-5} r="2.9" fill="#fff9ea"/>
        </g>
      </g>
    </g>)}
  </svg>;
}

export function Login({login,busy,error,online,rejectedLogins}:{
  login:(e:FormEvent<HTMLFormElement>)=>Promise<void>;
  busy:boolean;
  error:string;
  online:boolean;
  rejectedLogins:number;
}) {
  const [visible,setVisible] = useState(false);
  const [walk,setWalk] = useState(0);
  const [step,setStep] = useState(0);
  const current = journey[step];
  const mascot = useRef<HTMLDivElement>(null);
  const [tracking,setTracking] = useState(false);
  const rejected = rejectedLogins > 0 && !!error;

  function followUsername(event:PointerEvent<HTMLInputElement>) {
    if (event.pointerType === 'touch' || busy || !mascot.current) return;
    const bounds = mascot.current.getBoundingClientRect();
    const x = event.clientX - (bounds.left + bounds.width * 0.49);
    const y = event.clientY - (bounds.top + bounds.height * 0.27);
    const distance = Math.max(Math.hypot(x,y), 1);
    const field = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - field.left) / Math.max(field.width,1) - 0.5;
    mascot.current.style.setProperty('--mascot-eye-x', (x / distance * 5 + across * 4) + 'px');
    mascot.current.style.setProperty('--mascot-eye-y', (y / distance * 5) + 'px');
    setTracking(true);
  }

  return <div className="login-page">
    <header className="login-masthead">
      <Logo/>
      <span className={'login-service'+(online?' is-online':'')}><i aria-hidden="true"/>{online?'Layanan terhubung':'Layanan belum tersedia'}</span>
    </header>

    <main className="login-content">
      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-panel-heading">
          <div className="login-heading-icon" aria-hidden="true"><LockKeyhole size={22}/></div>
          <h2 id="login-title">Masuk ke ruang kerja</h2>
          <p>Gunakan akun institusi yang terdaftar.</p>
        </div>
        <form onSubmit={e=>{setTracking(false);void login(e);}} aria-busy={busy}>
          <label htmlFor="login-user">Nama pengguna</label>
          <div className="login-input">
            <UserRound size={18} aria-hidden="true"/>
            <input id="login-user" name="username" onPointerMove={followUsername} onPointerLeave={()=>setTracking(false)} autoComplete="username" placeholder="Contoh: lab.sppg" required disabled={busy}/>
          </div>
          <label htmlFor="login-password">Kata sandi</label>
          <div className="login-input password-field">
            <LockKeyhole size={18} aria-hidden="true"/>
            <input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" placeholder="Masukkan kata sandi" required disabled={busy}/>
            <button type="button" className="password-toggle" onClick={()=>setVisible(value=>!value)} aria-label={visible?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={visible}>
              {visible?<EyeOff size={19}/>:<Eye size={19}/>}
            </button>
          </div>
          {error&&<div className="error" role="alert">{error}</div>}
          {busy&&<span className="loading-sr-only" role="status">Memeriksa akun&hellip;</span>}
          <button className="login-submit" disabled={busy} type="submit">
            {busy?'Memeriksa akun\u2026':'Masuk'}{busy?<DeliveryMotion/>:<ArrowRight size={20} aria-hidden="true"/>}
          </button>
        </form>
        <div className="login-public-link public-entry">
          <a href="#public"><span className="login-public-icon"><Globe size={20} aria-hidden="true"/></span><span><strong>Transparansi publik</strong><small>Lihat ringkasan tanpa akun</small></span><ArrowUpRight size={17} aria-hidden="true"/></a>
        </div>
      </section>

      <section className="login-illustration" aria-labelledby="welcome-title">
        <div className="login-illustration-heading">
          <h1 id="welcome-title">Dari dapur <em>ke sekolah.</em></h1>
          <p>Catat pengiriman dan telusuri bukti penerimaan.</p>
        </div>

        <div className="guide-scene login-journey-view" data-step={current.id}>
          <LoginCity replay={walk}/>
          <div className="guide-greeting">
            <span>{rejected?'Ups! Coba cek lagi, ya. Aku tunggu.':'Permisi, nampan bergizi mau lewat!'}</span>
            <button type="button" className="walk-replay" onClick={()=>setWalk(value=>value+1)}>Jalan lagi</button>
          </div>
          <div className="hero-guide walking-character" key={walk} ref={mascot} role="img" aria-label="Karakter membawa nampan makanan bergizi">
            <span className="character-shadow" aria-hidden="true"/>
            <img className="character-side" src="/images/mbg-guide-left.png" alt="" aria-hidden="true"/>
            <div className="character-front">
              <div className={'mascot-pose'+(rejected?' mascot-rejected':'')} key={rejectedLogins}>
                {frontParts.map(part=><img key={part} className={'character-part character-'+part} src="/images/mbg-guide.png" alt="" aria-hidden="true"/>)}
                <MascotEyes active={tracking&&!busy}/>
                {rejected&&<span className="mascot-sweat" aria-hidden="true"/>}
              </div>
            </div>
          </div>
          {current.id==='proof'&&<span className="login-proof-marker" aria-hidden="true"><SearchCheck size={24}/></span>}
        </div>

        <div className="login-journey">
          <div className="login-journey-steps" role="group" aria-label="Alur pengiriman makanan">
            {journey.map(({id,label,icon:Icon},index)=><button
              key={id}
              type="button"
              aria-pressed={step===index}
              onClick={()=>setStep(index)}
            ><Icon size={17} aria-hidden="true"/><span>{label}</span></button>)}
          </div>
          <p role="status">{current.description}</p>
        </div>
      </section>

    </main>

    <footer className="login-footer">
      <span>SPPG-Chain <span aria-hidden="true">&middot;</span> Demo akademik</span>
      <span>Tanda tangan transaksi dilakukan di wallet.</span>
    </footer>
  </div>;
}
