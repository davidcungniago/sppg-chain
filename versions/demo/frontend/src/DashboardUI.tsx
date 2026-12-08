import type {ReactNode} from 'react';

export function SectionIntro({eyebrow,title,description,aside}:{eyebrow?:string;title:string;description?:string;aside?:ReactNode}){
 return <div className="section-intro"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{description&&<p>{description}</p>}</div>{aside}</div>;
}

export function StatePanel({kind='empty',title,children,action}:{kind?:'empty'|'error'|'loading';title:string;children?:ReactNode;action?:ReactNode}){
 return <div className={'state-panel '+kind} role={kind==='error'?'alert':'status'}><strong>{title}</strong>{children&&<p>{children}</p>}{action}</div>;
}
