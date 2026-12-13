import {useEffect,useRef,useState,type PointerEvent as RP,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {motion,AnimatePresence,MotionConfig} from 'motion/react';
import {dictionary,locales,type Locale,type Key} from './i18n/text';
import {places as originalPlaces,type Place} from './world/manifest';
import {moonPlaces} from './world/moon-walk';
import {exhibitSelection,exhibitMetadata,exhibitNames} from './world/exhibits';
import type {Engine} from './world/runtime';
import {defaultSettings,type Config} from './world/settings';
import {pressed,moveKeys} from './controls/input';
import {TouchStick} from './controls/TouchStick';
import {clearStick} from './controls/analog';
import {playAmbience,type Ambience} from './world/sound';
import './style.css';
const exhibit=exhibitSelection(),lunar=exhibit==='moon';
const special=exhibit==='tea'||exhibit==='depth'||exhibit==='dusk'||exhibit==='garden'?exhibit:null;
const places:readonly Place[]=special?exhibitMetadata[special].places:lunar?moonPlaces:originalPlaces;
const mapXY=special?(special==='garden'?[[30,78],[30,53],[30,23],[176,23],[300,23]]:special==='dusk'?[[60,56],[272,44]]:[[40,56],[168,40],[292,52]]):lunar?[[36,50],[128,50],[219,50],[291,26]]:[[34,50],[84,50],[136,50],[192,50],[262,80],[177,18],[299,50]];
const mapDescription:Key=special?exhibitMetadata[special].map:lunar?'moonMap':'mapDesc';
const chapterKeys={moon:'visitMoon',waterfront:'visitWaterfront',dusk:'visitDusk',depth:'visitDepth',tea:'visitTea',garden:'visitGarden'} as const;
type Panel='map'|'settings'|'help'|'about';
function read<T,>(key:string,fallback:T):T{try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch{return fallback;}}
function save(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* storage may be disabled */}}
const translateName={'ja-JP':'日本語','zh-TW':'繁體中文','en-US':'English'};
function settingsInitial():Config{
 const defaults={...defaultSettings,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};const v=read<Record<string,unknown>|null>('tsuku-settings-metric',null);
 if(!v)return defaults;
 for(const p of ['reduced','particles','large'] as const) if(typeof v[p]==='boolean')defaults[p]=v[p];
 if(v.graphics==='auto'||v.graphics==='low'||v.graphics==='high')defaults.graphics=v.graphics;
 if(typeof v.sensitivity==='number'&&v.sensitivity>=.45&&v.sensitivity<=2)defaults.sensitivity=v.sensitivity;
 return defaults;
}
const icons:Record<string,ReactNode>={
 map:<><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/></>,
 settings:<><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></>,
 help:<><circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 1 1 4 2.5c-1.2.6-1.2 1.3-1.2 2M12 17h.01"/></>,
 home:<><path d="m3 11 9-8 9 8M6 9v11h12V9M10 20v-6h4v6"/></>,
 hide:<><path d="M3 9V4h5M21 9V4h-5M3 15v5h5M21 15v5h-5"/></>,
 close:<path d="m6 6 12 12M18 6 6 18"/>,
 arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,
};
function Icon({name}:{name:string}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>}
function App(){
 const [lang,setLang]=useState<Locale>(()=>{ const v=read('tsuku-lang','ja-JP') as Locale;return locales.includes(v)?v:'ja-JP';});
 const [settings,configure]=useState(settingsInitial),[entered,setEntered]=useState(false),[panel,setPanel]=useState<Panel|null>(null),[hidden,setHidden]=useState(false),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[reload,R]=useState(0),[place,setPlace]=useState(places[0]),[route,setRoute]=useState(false),[arrived,setArrived]=useState(false);
 const [sound,setSound]=useState(false),[soundError,setSoundError]=useState(false);
 const ambience=useRef<Ambience|null>(null), soundRequest=useRef(0);
 useEffect(()=>()=>{soundRequest.current++;ambience.current?.close();},[]);
 async function changeAudio(enable:boolean){
   const token=++soundRequest.current;setSoundError(false);
   if(!enable){ambience.current?.close();ambience.current=null;setSound(false);return;}
   setSound(true);
   try{
     const instance=await playAmbience();
     if(token!==soundRequest.current){instance.close();return;}
     ambience.current=instance;
   } catch {if(token===soundRequest.current){setSound(false);setSoundError(true);}}
 }
 const canvas=useRef<HTMLCanvasElement>(null),engine=useRef<Engine|null>(null),stats=useRef<HTMLDivElement>(null),last=useRef<HTMLElement|null>(null),close=useRef<HTMLButtonElement>(null);
 const drag=useRef<{id:number;x:number;y:number}|null>(null);
 const t=(key:Key)=>dictionary[lang][key];
 useEffect(()=>{document.documentElement.lang=lang;save('tsuku-lang',lang);},[lang]);
 useEffect(()=>{save('tsuku-settings-metric',settings);engine.current?.configure(settings);},[settings]);
 useEffect(()=>{if(entered)engine.current?.enter();},[entered,loading]);
 useEffect(()=>{
   let ended=false;let active:Engine|undefined;
   if(!canvas.current)return;
   const el=canvas.current;
   import('./world/runtime').then(m=>m.createEngine(el,settings,setPlace,finished=>{setRoute(false);setArrived(finished);},()=>setFailed(true),s=>{
       if(stats.current)stats.current.dataset.metrics=JSON.stringify(s);
   },(x,z,yaw,step)=>{ambience.current?.orient(x,z,yaw);if(step)ambience.current?.step(step);})).then(e=>{active=e;if(ended)e.stop();else {engine.current=e;setLoading(false);}})
    .catch(()=>{if(!ended){setFailed(true);setLoading(false);}});
   return()=>{ended=true;active?.stop();engine.current=null;};
 // Canvas lifetime is keyed by an explicit retry. Settings update over the separate effect.
 },[reload]);
 useEffect(()=>{if(panel){pressed.clear();clearStick();drag.current=null;close.current?.focus();}},[panel]);
 function choose(p:Panel|null){if(p&&!panel)last.current=document.activeElement as HTMLElement|null;setPanel(p);if(!p)requestAnimationFrame(()=>last.current?.focus());}
 useEffect(()=>{
   const handle=(e:KeyboardEvent)=>{
     if(e.code==='Escape'){setPanel(null);setHidden(false);pressed.clear();clearStick();drag.current=null;return;}
     if(!entered||panel||e.altKey||e.ctrlKey||e.metaKey||!moveKeys.has(e.code)||/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement)?.tagName??''))return;
     e.preventDefault();pressed.add(e.code);
   };
   const release=(e:KeyboardEvent)=>pressed.delete(e.code);
   const clear=()=>{pressed.clear();clearStick();drag.current=null;};
   window.addEventListener('keydown',handle);window.addEventListener('keyup',release);
   window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
   return()=>{window.removeEventListener('keydown',handle);window.removeEventListener('keyup',release);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[entered,panel]);
 function start(){setEntered(true);setHidden(false);if(failed)choose('map');else requestAnimationFrame(()=>canvas.current?.focus());}
 function jump(p:Place){setRoute(false);setArrived(false);setPlace(p);engine.current?.jump(p);choose(null);}
 function gesture(e:RP<HTMLCanvasElement>){if(!entered||panel||e.button!==0||drag.current!==null)return;e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};}
 function look(e:RP<HTMLCanvasElement>){const d=drag.current;if(!d||d.id!==e.pointerId||panel)return;engine.current?.look(e.clientX-d.x,e.clientY-d.y);drag.current={id:d.id,x:e.clientX,y:e.clientY};}
 function language(){return <label className="lang"><span className="sr">{t('lang')}</span><select value={lang} onChange={e=>setLang(e.target.value as Locale)}>{locales.map(l=><option key={l} value={l} lang={l}>{translateName[l]}</option>)}</select></label>;}
 const toolbar=(k:Panel|'home'|'hide')=><button key={k} className="tool" data-testid={k} aria-label={t(k)} title={t(k)} aria-expanded={['map','settings','help'].includes(k)?panel===k:undefined} onClick={()=>{if(k==='home')jump(places[0]);else if(k==='hide'){choose(null);setHidden(true);}else choose(panel===k?null:k);}}><Icon name={k}/><span>{t(k)}</span></button>;
 return <MotionConfig reducedMotion={settings.reduced?'always':'never'}>
 <main className={(entered?'experience':'landing')+(settings.large?' large':'')}>
 <canvas key={reload} ref={canvas} tabIndex={entered?0:-1} aria-label={t('view')} onPointerDown={gesture} onPointerMove={look} onPointerUp={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}} onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}} />
 <div className="metrics" ref={stats} aria-hidden="true"/>
 {!hidden&&<header className="top"><div className="wordmark"><span className="crest" aria-hidden="true"/><span>PROJECT<br/>TSUKUYOMI</span></div>{language()}</header>}
 {!entered&&<section className="intro">
 <div className="kicker"><span>{t('pending')}</span></div>
 <h1>TSUKUYOMI<span lang="ja">月読</span></h1>
 <p className="tag">{t('intro')}</p>
 <button className="enter" onClick={start}>{t('enter')} <Icon name="arrow"/></button>
 <label className="intro-switch"><input type="checkbox" checked={settings.reduced} onChange={e=>configure({...settings,reduced:e.target.checked})}/>{t('reduced')}</label>
 <p className="notice">{t('notice')}</p>
 </section>}
 {loading&&<div className="state" role="status">{t('loading')}</div>}
 {failed&&<div className="state error" role="status"><span>{t('error')}</span><button onClick={()=>{setFailed(false);setLoading(true);R(v=>v+1);}}>{t('retry')}</button>{entered&&<button onClick={()=>choose('map')}>{t('map')}</button>}</div>}
 {entered&&!hidden&&<>
 <div className="location glass"><span aria-hidden="true" className="dot"/><span>{t(place.id)}</span>{arrived&&<small role="status">{t('stop')}</small>}</div>
 <nav className="tools glass" aria-label={t('map')}>{(['map','settings','help','home','hide'] as const).map(toolbar)}</nav>
 {!failed&&!panel&&<TouchStick label={t('move')} hint={t('touch')}/>}
 </>}
 {entered&&hidden&&<button className="restore glass" onClick={()=>setHidden(false)}>{t('show')}</button>}
 <AnimatePresence initial={false}>
 {panel&&<motion.aside key={panel} initial={settings.reduced?false:{opacity:0,y:12,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={settings.reduced?undefined:{opacity:0,y:8}} transition={{type:'spring',stiffness:330,damping:32}} className="panel glass" aria-label={t(panel)}>
  <div className="panel-head"><h2>{t(panel)}</h2><button ref={close} className="close" onClick={()=>choose(null)} aria-label={t('close')}><Icon name="close"/></button></div>
  {panel==='map'&&<><p>{t(mapDescription)}</p><svg className="mapdrawing" viewBox="0 0 332 100" aria-hidden="true">
   <defs><linearGradient id="route-glow"><stop stopColor="#e5b784"/><stop offset="1" stopColor="#b6dfdc"/></linearGradient></defs>
   <path d="M0 13C82 4 110 18 164 14S258 6 332 15M0 49C82 58 110 44 164 49S258 57 332 49" stroke="#67a8b3" opacity=".35" fill="none"/>
   <path d={special?mapXY.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" "):lunar?"M36 50H219Q257 49 291 26":"M34 50H299M249 50V18H177M249 50V80H262"} stroke="url(#route-glow)" strokeWidth="1.4" fill="none"/>
   {places.map((p,i)=><g key={p.id} transform={'translate('+mapXY[i].join(',')+')'}><circle r={place.id===p.id?10:7} fill={place.id===p.id?'#ffdfa2':'#254457'} stroke="#ffc88d"/><text y="3" textAnchor="middle" fill={place.id===p.id?'#0a1622':'#fff2d0'} fontSize="8">{i+1}</text></g>)}
  </svg><ol className="maplist">{places.map((p,i)=><li key={p.id}><button type="button" disabled={failed||loading} onClick={()=>jump(p)} aria-current={p.id===place.id?'location':undefined} aria-label={t('viewPoint')+': '+t(p.id)}><span className="number">0{i+1}</span><span><strong>{t(p.id)}</strong><small>{t(p.note)}</small></span><Icon name="arrow"/></button></li>)}</ol>
  <button className="panel-action" disabled={failed||loading} onClick={()=>{engine.current?.go(!route);setRoute(!route);setArrived(false);choose(null);}}>{t(route?'pause':'route')}</button><section className="chapter-list" aria-label={t('chapters')}>
   <h3>{t('chapters')}</h3>
   <div className="zone-links">{exhibitNames.map(id=><a key={id} href={'?zone='+id} aria-current={exhibit===id?'location':undefined}>{t(chapterKeys[id])}</a>)}</div>
   {lunar&&<><a className="scene-link" href="?zone=moon&view=moonFish">{t('visitFish')}</a><a className="scene-link" href="?zone=moon&view=moonHarbour">{t('visitHarbour')}</a></>}
   {exhibit==='dusk'&&<><a className="scene-link" href="?zone=dusk&view=duskLantern">{t('visitLantern')}</a><a className="scene-link" href="?zone=dusk&view=duskPier">{t('visitSunPier')}</a></>}
   {exhibit==='tea'&&<a className="scene-link" href="?zone=tea&view=teaRoomAlcove">{t('visitAlcove')}</a>}
   {exhibit==='depth'&&<a className="scene-link" href="?zone=depth&view=depthStone">{t('visitStone')}</a>}
  </section></>}
  {panel==='settings'&&<div className="settings">
  <label>{t('graphics')}<select value={settings.graphics} onChange={e=>configure({...settings,graphics:e.target.value as Config['graphics']})}>{(['auto','low','high'] as const).map(x=><option key={x} value={x}>{t(x)}</option>)}</select></label>
  {(['particles','reduced','large'] as const).map(key=><label key={key}>{t(key)}<input type="checkbox" checked={settings[key]} onChange={e=>configure({...settings,[key]:e.target.checked})}/></label>)}
  <label>{t('ambience')}<input type="checkbox" checked={sound} onChange={e=>{void changeAudio(e.target.checked);}}/></label>
  {soundError&&<p role="status">{t('audioError')}</p>}
  <label>{t('speed')}<input type="range" min=".45" max="2" step=".05" value={settings.sensitivity} onChange={e=>configure({...settings,sensitivity:e.target.valueAsNumber})}/></label>
  </div>}
  {panel==='help'&&<><p>{t('desk')}</p><p>{t('touch')}</p><p>{t('mapAlternative')}</p><button className="panel-action" onClick={()=>choose('about')}>{t('about')}</button></>}
  {panel==='about'&&<><p>{t('notice')}</p><p>{t('exhibitNote')}</p></>}
 </motion.aside>}
 </AnimatePresence>
 </main></MotionConfig>;
}
createRoot(document.getElementById('root')!).render(<App/>);
