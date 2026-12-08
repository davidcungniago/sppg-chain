import {type LucideIcon} from 'lucide-react';
export function MetricCards({items,icons}:{items:[string,string|number][];icons:LucideIcon[]}){
 return <dl className="role-metrics">{items.map(([label,value],index)=>{const Icon=icons[index%icons.length];return <div className="metric-card" data-tone={['clay','honey','sage','slate'][index%4]} key={label}><dt><span className="metric-icon"><Icon size={19} aria-hidden="true"/></span><span>{label}</span></dt><dd>{value}</dd><Icon className="metric-motif" size={66} strokeWidth={1} aria-hidden="true"/><span className="metric-corner" aria-hidden="true"/></div>;})}</dl>;
}
