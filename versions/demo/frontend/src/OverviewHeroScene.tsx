import {
  Building2, ClipboardCheck, FileSearch, FlaskConical, School, ShoppingBasket, Truck,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import './overview-hero.css';

export function OverviewLandscape() {
  return <div className="mbg-hero-landscape" aria-hidden="true">
    <div className="mbg-land-sun"/>
    <div className="mbg-land-clouds"/>
    <div className="mbg-land-hills"/>
    <div className="mbg-land-field"/>
    <div className="mbg-land-terraces"/>
    <div className="mbg-land-road"/>
    <div className="mbg-land-trees"><i/><i/><i/><i/></div>
    <div className="mbg-land-building mbg-land-kitchen"><span>Dapur SPPG</span></div>
    <div className="mbg-land-building mbg-land-school"><span>Sekolah</span></div>
    <div className="mbg-land-van"/>
  </div>;
}

const roleSymbols:Record<string,LucideIcon> = {
  SPPG:Truck,
  BGN:ClipboardCheck,
  PEMDA:ClipboardCheck,
  INSPEKTORAT:ClipboardCheck,
  KEMENDIKDASMEN:ClipboardCheck,
  SCHOOL:School,
  VENDOR:ShoppingBasket,
  AUDITOR:FileSearch,
  INVESTIGATOR:Building2,
  RESEARCH:FlaskConical,
};

export function OverviewHeroScene({role,fallback:Fallback}:{role:string;fallback:LucideIcon}) {
  const Symbol=roleSymbols[role]??Fallback;
  return <div className="mbg-hero-scene" aria-hidden="true">
    <span className="mbg-scene-platform"/>
    <span className="mbg-scene-shadow"/>
    <span className="mbg-scene-ticket">
      <Symbol size={29} strokeWidth={1.5}/>
      <span className="mbg-ticket-lines"/>
    </span>
    <div className="mbg-scene-tray">
      <i className="mbg-rice"/>
      <i className="mbg-side-dish"/>
      <i className="mbg-vegetables"/>
    </div>
    <span className="mbg-scene-label">MBG</span>
  </div>;
}
