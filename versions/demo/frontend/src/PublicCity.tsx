import {useEffect,useState} from 'react';

const localHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'});

function cityPeriod(){
 const hour=Number(localHour.format(new Date()));
 if(hour>=5&&hour<11)return {id:'morning',label:'Pagi cerah'};
 if(hour>=11&&hour<15)return {id:'afternoon',label:'Siang berawan'};
 if(hour>=15&&hour<18)return {id:'evening',label:'Sore gerimis'};
 return {id:'night',label:'Malam berbintang'};
}

export function PublicCity({replay}:{replay:number}){
 const [period,setPeriod]=useState(cityPeriod);
 useEffect(()=>{
  const update=()=>setPeriod(current=>{const next=cityPeriod();return current.id===next.id?current:next;});
  const timer=window.setInterval(update,30000);
  document.addEventListener('visibilitychange',update);
  return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',update);};
 },[]);

 return <div className="public-city" data-period={period.id}>
  <div className="city-skyscape" aria-hidden="true">
   <div className="city-sky-disc"/>
   <div className="city-stars"/>
   <div className="city-cloud city-cloud-first"/>
   <div className="city-cloud city-cloud-second"/>
   <div className="city-skyline far-skyline">{Array.from({length:10},(_,i)=><i key={i}/>)}</div>
   <div className="city-skyline near-skyline">{Array.from({length:10},(_,i)=><i key={i}/>)}</div>
   <div className="city-pavement"/>
   <div className="city-street">
    <div className="city-lane"/>
    <div className="city-traffic" key={replay}>
     <div className="city-traffic-lane city-traffic-outbound"><span className="city-vehicle city-van"><i/><i/></span></div>
     <div className="city-traffic-lane city-traffic-inbound"><span className="city-vehicle city-car"><i/><i/></span></div>
    </div>
   </div>
   <div className="city-lamp city-lamp-left"><i/></div>
   <div className="city-lamp city-lamp-right"><i/></div>
   <div className="city-drizzle"/>
  </div>
  <span className="city-time" title="Suasana ilustrasi berubah mengikuti waktu Jakarta">{period.label} · Ilustrasi WIB</span>
 </div>;
}
