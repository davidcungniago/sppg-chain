import {CookingPot} from 'lucide-react';

export function TruckIllustration(){
 return <span className="transaction-truck">
   <span className="transaction-truck-body">
    <span className="transaction-truck-cargo"><CookingPot strokeWidth={1.55}/><b>MBG</b></span>
    <span className="transaction-truck-cab"><i/></span>
   </span>
   <span className="transaction-wheel rear"/>
   <span className="transaction-wheel front"/>
  </span>;
}
