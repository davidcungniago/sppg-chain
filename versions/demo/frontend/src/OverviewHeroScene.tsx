import {
  Building2, BookOpen, ClipboardCheck, CookingPot, FileCheck, FileSearch, FlaskConical, MapPin, School, ShieldCheck, ShoppingBasket, Truck, Wheat,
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
  SCHOOL:School,
  VENDOR:ShoppingBasket,
  AUDITOR:FileSearch,
  INVESTIGATOR:Building2,
  RESEARCH:FlaskConical,
};

const institutionScenes:Record<string,{primary:LucideIcon;support:LucideIcon;detail:LucideIcon}> = {
  BGN:{primary:CookingPot,support:Wheat,detail:ClipboardCheck},
  PEMDA:{primary:Building2,support:Truck,detail:MapPin},
  INSPEKTORAT:{primary:ShieldCheck,support:FileSearch,detail:FileCheck},
  KEMENDIKDASMEN:{primary:School,support:BookOpen,detail:ClipboardCheck},
};

function InstitutionScene({scene}:{scene:(typeof institutionScenes)[string]}){
  return <div className="institution-scene" aria-hidden="true">
    <span className="institution-scene-orbit"/>
    <span className="institution-scene-ground"/>
    <span className="institution-scene-main"><scene.primary strokeWidth={1.35}/></span>
    <span className="institution-scene-support"><scene.support strokeWidth={1.5}/></span>
    <span className="institution-scene-detail"><scene.detail strokeWidth={1.5}/></span>
  </div>;
}

export function OverviewHeroScene({role,fallback:Fallback}:{role:string;fallback:LucideIcon}) {
  const institution=institutionScenes[role];
  if(institution)return <InstitutionScene scene={institution}/>;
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
