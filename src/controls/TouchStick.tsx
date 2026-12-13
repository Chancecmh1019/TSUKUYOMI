import {useEffect,useRef,type PointerEvent} from 'react';
import {clearStick,radialStick,setStick} from './analog';
export function TouchStick({label,hint}:{label:string;hint:string}){
 const el=useRef<HTMLDivElement>(null);
 const point=useRef<number|null>(null);
 const geometry=useRef({x:0,y:0,r:1});
 function reset(){
   const p=point.current;
   point.current=null;
   clearStick();
   if(el.current){
     el.current.style.setProperty('--stick-x','0px');el.current.style.setProperty('--stick-y','0px');
     el.current.dataset.active='false';el.current.dataset.vector='0.000,0.000';
     if(p!==null&&el.current.hasPointerCapture(p))el.current.releasePointerCapture(p);
   }
 }
 useEffect(()=>{
   const hide=()=>{if(document.hidden)reset();};
   window.addEventListener('blur',reset);window.addEventListener('resize',reset);
   document.addEventListener('visibilitychange',hide);
   return()=>{point.current=null;clearStick();window.removeEventListener('blur',reset);window.removeEventListener('resize',reset);document.removeEventListener('visibilitychange',hide);};
 },[]);
 function drag(e:PointerEvent<HTMLDivElement>){
   if(point.current!==e.pointerId)return;
   const v=radialStick(e.clientX-geometry.current.x,e.clientY-geometry.current.y,geometry.current.r);
   setStick(v.x,v.y);
   e.currentTarget.style.setProperty('--stick-x',v.knobX+'px');
   e.currentTarget.style.setProperty('--stick-y',v.knobY+'px');
   e.currentTarget.dataset.vector=v.x.toFixed(3)+','+v.y.toFixed(3);
 }
 return <div className="stick" ref={el} role="group" aria-label={label} aria-describedby="stick-hint" data-testid="joystick" data-active="false" data-vector="0.000,0.000"
   onPointerDown={e=>{
     if(e.button!==0||point.current!==null)return;
     e.preventDefault();e.stopPropagation();
     const b=e.currentTarget.getBoundingClientRect();
     point.current=e.pointerId;geometry.current={x:b.left+b.width*.5,y:b.top+b.height*.5,r:Math.min(b.width,b.height)*.305};
     e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.active='true';drag(e);
   }} onPointerMove={drag}
   onPointerUp={e=>{if(point.current===e.pointerId)reset();}}
   onPointerCancel={e=>{if(point.current===e.pointerId)reset();}}
   onLostPointerCapture={e=>{if(point.current===e.pointerId)reset();}}>
  <span id="stick-hint" className="sr">{hint}</span>
  <svg viewBox="0 0 100 100" aria-hidden="true" className="stick-marks">
   <circle cx="50" cy="50" r="37" fill="none" stroke="currentColor" strokeOpacity=".27" strokeDasharray="1 5"/>
   <path d="M46 15l4-3 4 3M46 85l4 3 4-3M15 46l-3 4 3 4m70-8 3 4-3 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
  <span aria-hidden="true" className="stick-knob"><i/></span>
 </div>;
}
