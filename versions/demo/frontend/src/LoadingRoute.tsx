import {CookingPot,School,ShieldCheck,Truck} from 'lucide-react';

export function DeliveryMotion() {
  return <span className="delivery-motion" aria-hidden="true"><Truck size={20}/><i/><i/><i/></span>;
}

export function LoadingRoute({label,compact=false}:{label:string;compact?:boolean}) {
  return <div role="status" className={'loading-route'+(compact?' is-compact':'')}>
    <div className="loading-route-art" aria-hidden="true">
      <div className="loading-route-track"><span/></div>
      <span className="loading-stop"><CookingPot size={19}/></span>
      <span className="loading-stop"><School size={19}/></span>
      <span className="loading-stop"><ShieldCheck size={19}/></span>
      <div className="loading-route-courier"><DeliveryMotion/></div>
    </div>
    <span>{label}</span>
  </div>;
}
