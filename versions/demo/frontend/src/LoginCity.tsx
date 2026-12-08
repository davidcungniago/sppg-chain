import {useEffect,useState} from 'react';

const jakartaHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta', hour: '2-digit', hourCycle: 'h23',
});

export function loginCityPeriod(date = new Date()): 'morning' | 'day' | 'sunset' | 'night' {
  const hour = Number(jakartaHour.format(date));
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 16) return 'day';
  if (hour >= 16 && hour < 18) return 'sunset';
  return 'night';
}

const labels = {morning:'Pagi',day:'Siang',sunset:'Sore',night:'Malam'};

export function LoginCity({replay}:{replay:number}) {
  const [period,setPeriod] = useState<ReturnType<typeof loginCityPeriod>>(() => loginCityPeriod());
  useEffect(() => {
    const update = () => setPeriod(loginCityPeriod());
    const timer = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return <div className="login-city" data-period={period} aria-hidden="true">
    <div className="login-city-disc"/>
    <div className="login-city-stars"/>
    <div className="login-city-clouds"/>
    <div className="login-city-hills"/>
    <div className="login-city-hamlet"><i/><i/><i/></div>
    <div className="login-city-grove"><i/><i/><i/><i/></div>
    <div className="login-city-verge"/>
    <div className="login-city-path login-city-path-kitchen"/>
    <div className="login-city-path login-city-path-school"/>
    <div className="login-city-place login-city-kitchen">
      <span>Dapur SPPG</span><i className="login-city-window"/><i className="login-city-door"/>
    </div>
    <div className="login-city-place login-city-school">
      <span>Sekolah</span><i className="login-city-window"/><i className="login-city-door"/>
    </div>
    <div className="login-city-planter login-city-planter-left"/>
    <div className="login-city-planter login-city-planter-right"/>
    <div className="login-city-lamp login-city-lamp-left"/>
    <div className="login-city-lamp login-city-lamp-right"/>
    <div className="login-city-road"><div className="login-city-van" key={replay}><span>MBG</span></div></div>
    <div className="login-city-crosswalk"/>
    <span className="login-city-time">{labels[period]} · WIB</span>
  </div>;
}
