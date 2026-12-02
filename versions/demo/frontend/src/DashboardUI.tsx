import type {ReactNode} from 'react';

export function PageHeader({eyebrow,title,actions}:{eyebrow:string;title:string;actions?:ReactNode}){
 return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1 tabIndex={-1}>{title}</h1></div>{actions&&<div className="heading-actions">{actions}</div>}</div>;
}

export function SectionIntro({eyebrow,title,description,aside}:{eyebrow?:string;title:string;description?:string;aside?:ReactNode}){
 return <div className="section-intro"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{description&&<p>{description}</p>}</div>{aside}</div>;
}

export function StatusBadge({tone='neutral',children}:{tone?:'good'|'warning'|'danger'|'neutral';children:ReactNode}){
 return <span className={'status '+(tone==='neutral'?'':tone)}><span className="status-mark" aria-hidden="true"/>{children}</span>;
}

export function MetricCard({label,value,help}:{label:string;value:ReactNode;help?:string}){
 return <div className="metric-card"><dt>{label}</dt><dd>{value}</dd>{help&&<small>{help}</small>}</div>;
}

export function RecordCard({title,status,meta,children,details,actions}:{title:ReactNode;status?:ReactNode;meta?:ReactNode;children?:ReactNode;details?:ReactNode;actions?:ReactNode}){
 return <article className="record-card"><div className="record-card-heading"><h3>{title}</h3>{status}</div>{meta&&<p className="record-meta">{meta}</p>}{children}{actions&&<div className="record-actions">{actions}</div>}{details&&<details className="record-details"><summary>Detail teknis dan referensi</summary>{details}</details>}</article>;
}

export function StatePanel({kind='empty',title,children,action}:{kind?:'empty'|'error'|'loading';title:string;children?:ReactNode;action?:ReactNode}){
 return <div className={'state-panel '+kind} role={kind==='error'?'alert':'status'}><strong>{title}</strong>{children&&<p>{children}</p>}{action}</div>;
}

export function TransactionStatus({children}:{children:ReactNode}){
 return <div className="transaction" role="status" aria-live="polite">{children}</div>;
}
