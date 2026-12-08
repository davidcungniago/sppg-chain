import {useLayoutEffect,useRef} from 'react';

export function useNavigationMotion(page:string,userId:string|undefined) {
  const navRef=useRef<HTMLElement>(null);
  const contentRef=useRef<HTMLDivElement>(null);
  const headingRef=useRef<HTMLDivElement>(null);

  useLayoutEffect(()=>{
    const nav=navRef.current;
    if (!nav) return;
    function positionMarker() {
      if (!nav) return;
      const link=nav.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
      if (!link) {
        nav.removeAttribute('data-marker-ready');
        return;
      }
      nav.style.setProperty('--nav-marker-top',link.offsetTop+'px');
      nav.style.setProperty('--nav-marker-height',link.offsetHeight+'px');
      nav.setAttribute('data-marker-ready','');
    }
    positionMarker();
    if (typeof ResizeObserver!=='function') return;
    const observer=new ResizeObserver(positionMarker);
    observer.observe(nav);
    for (const link of nav.querySelectorAll('a')) observer.observe(link);
    return ()=>observer.disconnect();
  },[page,userId]);

  useLayoutEffect(()=>{
    window.scrollTo({top:0,left:0});
    document.getElementById('content')?.scrollTo({top:0,left:0});
    const content=contentRef.current;
    if (!content) return;
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches||typeof content.animate!=='function') return;

    const timing={duration:190,easing:'cubic-bezier(.2,.65,.3,1)'};
    const reveal=content.animate([{opacity:.58},{opacity:1}],timing);
    const heading=headingRef.current?.animate([{translate:'0 5px'},{translate:'0 0'}],timing);
    const cancel=()=>{reveal.cancel();heading?.cancel();};
    const onPreferenceChange=(event:MediaQueryListEvent)=>{if(event.matches)cancel();};
    preference.addEventListener('change',onPreferenceChange);
    return ()=>{
      preference.removeEventListener('change',onPreferenceChange);
      cancel();
    };
  },[page,userId]);

  return {navRef,contentRef,headingRef};
}
