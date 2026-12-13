import * as T from 'three';
import {environment} from './atmosphere';
import {makeOptics} from './optics';
import {buildCity} from './zones/city';
import {buildPeople} from './zones/people';
import {finishExhibit} from './zones/finish';
import {zones,places,guide,surfaceAt,walkable,type Place} from './manifest';
import {pressed,travel} from '../controls/input';
import {combineAxes} from '../controls/analog';
import {size} from './dimensions';
import {calibrationView} from './calibration';
import {buildFestival} from './zones/moon-night';
import {moonPlaces,moonGuide,moonFloor,moonStep,moonOpen} from './moon-walk';
import {exhibitSelection,exhibitMetadata,exhibitStep,exhibitRoute,exhibitOpen} from './exhibits';
import type {Config} from './settings';
export type Reading={ms:number;draw:number;triangles:number;dpr:number};
export type Engine={
 enter():void; jump(place:Place):void; look(x:number,y:number):void; go(active:boolean):void;
 configure(c:Config):void; stop():void;
};
export async function createEngine(canvas:HTMLCanvasElement, initial:Config, onPlace:(p:Place)=>void, onStop:(finished:boolean)=>void, onLost:()=>void, onStats:(s:Reading)=>void,onAudio?:(x:number,z:number,yaw:number,step:'wood'|'stone'|null)=>void):Promise<Engine>{
 const exhibit=exhibitSelection(),lunar=exhibit==='moon',base=exhibit==='waterfront';
 const special=exhibit==='tea'||exhibit==='depth'||exhibit==='dusk'||exhibit==='garden'?exhibit:null;
 const sitePlaces=special?exhibitMetadata[special].places:lunar?moonPlaces:places;
 const routePoints=special?exhibitRoute(special):lunar?moonGuide:guide;
 const advance=special?((p:{x:number;z:number},dx:number,dz:number)=>exhibitStep(special,p,dx,dz)):lunar?moonStep:travel;
 const eye=special==='depth'?-4.63:special==='dusk'?2.91:size.eye;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=lunar?1.13:.97;
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,special?.035:.08,special==='dusk'?600:210);
 const environmentState=special?null:environment(scene,lunar);const detail={value:.85};
 const optics=makeOptics(renderer,lunar);
 const city=base?buildCity():null,crowd=base?buildPeople():null,festival=lunar?buildFestival():null;
 let area:{update?:(time:number,motion:boolean,particles:boolean)=>void;dispose?:()=>void}|null=null;
 if(special==='tea'){area=await (await import('./zones/tea')).buildTea(scene);}
 else if(special==='dusk'){area=(await import('./zones/dusk')).buildDusk(scene);(await import('./zones/dusk-landing')).duskLanding(scene);}
 else if(special==='garden'){area=(await import('./zones/garden')).buildGarden(scene);}
 else if(special==='depth'){area=(await import('./zones/depth')).buildDepth(scene);}
 else if(festival){const asset=await (await import('./zones/moon')).buildMoon(detail);scene.add(asset,festival.group);}
 else if(city&&crowd){const zone=await zones[0].load();scene.add(await zone.buildWorld(detail),city,crowd.group);}
 finishExhibit(scene,exhibit);
 let x=sitePlaces[0].x,z=sitePlaces[0].z,yaw=0,pitch=.023,active=false,route=0,previous=performance.now(),raf=0,settled=false,interval=0,frames=0,qualitySteps=0,current=sitePlaces[0].id;
 const query=new URLSearchParams(window.location.search);
 const pose=calibrationView(query.get('view')??(special?exhibitMetadata[special].entryView:lunar?'moonFestival':null));let calibration=Boolean(pose);
 if(pose){x=pose.x;z=pose.z;yaw=pose.yaw;pitch=pose.pitch;}
 let settings=initial, factor=1;
 let stride=0,stepShift=0,dxSmooth=0,dzSmooth=0,stepDistance=0,lastAudio=0;
 let shadowMode=false,paintDirty=true;
 const renderSignature=new T.Vector4();
 let lastPitch=NaN;
 function surfaceMode(){const next=settings.graphics==='high';detail.value=settings.graphics==='low'?.46:next?1:.78;
   if(next!==shadowMode){shadowMode=next;renderer.shadowMap.enabled=next;renderer.shadowMap.needsUpdate=next;if(environmentState)environmentState.shadow.needsUpdate=next;} }
 surfaceMode();const rotation=new T.Euler(0,0,0,'YXZ');
 function resize(){
   paintDirty=true;
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
   const mobile=w<900 || matchMedia('(pointer:coarse)').matches;
   const cap=settings.graphics==='low'?1:settings.graphics==='high'?1.85:mobile?1.24:1.6;
   const ratio=Math.max(.65,Math.min(devicePixelRatio,cap)*factor);
   if(Math.abs(renderer.getPixelRatio()-ratio)>.01)renderer.setPixelRatio(ratio);
   renderer.setSize(w,h,false);camera.aspect=w/h;
   camera.fov=calibration&&pose?(w/h<.8?pose.fov+12:pose.fov):w/h<.8?66:52;camera.updateProjectionMatrix();
 }
 const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
 function emit(){const p=sitePlaces.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<=Math.hypot(b.x-x,b.z-z)?a:b);if(p.id!==current){current=p.id;onPlace(p);}}
 function jump(p:Place){stepDistance=0;stepShift=0;dxSmooth=0;dzSmooth=0;if(calibration){calibration=false;resize();}x=p.x;z=p.z;yaw=p.yaw??0;pitch=.022;route=0;current=p.id;onPlace(p);}
 function walkAt(px:number,pz:number){return special?exhibitOpen(special,px,pz):lunar?moonOpen({x:px,z:pz}):walkable({x:px,z:pz});}
 function look(dx:number,dy:number){if(!active)return; if(calibration&&walkAt(x,z)){calibration=false;resize();} if(route)onStop(false);route=0;
   yaw-=dx*.0034*settings.sensitivity;pitch=T.MathUtils.clamp(pitch-dy*.0032*settings.sensitivity,-1.08,1.08);}
 const read=(...keys:string[])=>keys.some(k=>pressed.has(k))?1:0;
 function tick(now:number){
   let stepSound:null|'wood'|'stone'=null;
   const raw=now-previous, dt=Math.min(.045,raw/1000);previous=now;
   if(active){
      const {forward:f,strafe:s}=combineAxes(read('KeyD','ArrowRight')-read('KeyA','ArrowLeft'),read('KeyW','ArrowUp')-read('KeyS','ArrowDown'));
      const k=read('KeyE')-read('KeyQ');
      if(f||s){
        if(!walkAt(x,z)){const entrance=sitePlaces[0];x=entrance.x;z=entrance.z;}
        if(calibration){calibration=false;resize();}
      }else if(k&&calibration&&walkAt(x,z)){calibration=false;resize();}
      if(route&&(f||s||k)){route=0;onStop(false);}
      if(route){
         const dest=routePoints[route-1];const dx=dest.x-x,dz=dest.z-z,d=Math.hypot(dx,dz);
         if(d>0.027){
           const desired=Math.atan2(-dx,-dz);
           const turn=T.MathUtils.euclideanModulo(desired-yaw+Math.PI,2*Math.PI)-Math.PI;
           yaw+=settings.reduced?0:turn*Math.min(1,dt*4.0);
           const step=Math.min(d,dt*2.15);
           const p=advance({x,z},dx*step/d,dz*step/d);x=p.x;z=p.z;
         }else{
           x=dest.x;z=dest.z;
           if(dest.stop && route===routePoints.length)yaw=dest.stop.yaw??0;
           route++;if(route>routePoints.length){route=0;onStop(true);}
         }
         pitch=.022;
      }else{
         if(k) yaw-=k*dt*1.45;
         const length=Math.max(1,Math.hypot(f,s));
         const dx=(Math.cos(yaw)*s-Math.sin(yaw)*f)*size.walking/length,dz=(-Math.sin(yaw)*s-Math.cos(yaw)*f)*size.walking/length;
         const ease=settings.reduced||length===1&&f===0&&s===0?1:1-Math.exp(-dt*18);
         dxSmooth+=(dx-dxSmooth)*ease;dzSmooth+=(dz-dzSmooth)*ease;
         const p=advance({x,z},dxSmooth*dt,dzSmooth*dt);
         const distance=Math.hypot(p.x-x,p.z-z);
         stride+=distance*Math.PI/size.stride;
         if(f||s) {
           stepDistance+=distance;
           if(stepDistance>=size.stride){stepDistance-=size.stride;stepSound=lunar?'wood':surfaceAt(p.x,p.z);}
         }
         stepShift+=(Math.min(1,distance/Math.max(dt,.0001)/2.5)-stepShift)*Math.min(1,dt*12);
         x=p.x;z=p.z;
      }
      emit();
      if(stepSound||now-lastAudio>=83){lastAudio=now;onAudio?.(x,z,yaw,stepSound);}
   }
   const head=active&&!route&&!settings.reduced?Math.sin(stride)*.018*stepShift:0;
   camera.position.set(x,calibration&&pose?pose.y:eye+head+(lunar?moonFloor(x,z):0),z);rotation.set(pitch, yaw+(active||settings.reduced||calibration?0:.075*Math.sin(now*.00025)),0);
   camera.quaternion.setFromEuler(rotation);
   const reflect=settings.graphics==='high'&&!special;
   const motion=!settings.reduced&&(!calibration||((lunar||special!==null)&&active&&!query.has('view')));
   crowd?.update(now*.001,motion);
   festival?.update(now*.001,settings.particles,motion,reflect,query.get('view')==='moonFish');
   area?.update?.(now*.001,motion,settings.particles);
   environmentState?.animate(now*.001,motion,settings.particles,reflect,Boolean(crowd?.count||festival));
   canvas.dataset.water=(exhibit==='dusk'||exhibit==='garden')?'planar-reflection':reflect?'reflection':exhibit==='depth'?'submerged':'adaptive';if(!special)canvas.dataset.bridgeOrigin='blender-glb';canvas.dataset.zone=exhibit;canvas.dataset.viewpoint=x.toFixed(2)+','+camera.position.y.toFixed(2)+','+z.toFixed(2);canvas.dataset.graphics=settings.graphics;
   canvas.dataset.optics=reflect?'anamorphic':'standard';canvas.dataset.actors=String(crowd?.count??0);canvas.dataset.city=String(city?.userData.budget?.buildings??0);
   if(paintDirty||motion||renderSignature.x!==x||renderSignature.y!==z||renderSignature.z!==yaw||renderSignature.w!==camera.position.y||lastPitch!==pitch){
     renderer.info.reset();
     if(reflect)optics.render(scene,camera);else renderer.render(scene,camera);
     renderSignature.set(x,z,yaw,camera.position.y);lastPitch=pitch;paintDirty=false;
   }
   canvas.dataset.position=x.toFixed(2)+','+z.toFixed(2);canvas.dataset.yaw=yaw.toFixed(3);canvas.dataset.ready='true';
   if(raw>0 && raw<2000){interval+=raw;frames++;}
   if(motion&&(frames>=56 || (frames>=12 && interval>2500))){
      const ms=interval/frames;
      onStats({ms,draw:renderer.info.render.calls,triangles:renderer.info.render.triangles,dpr:renderer.getPixelRatio()});
      if(settings.graphics==='auto'&&ms>39&&factor>.74&&qualitySteps<3){factor-=.12;qualitySteps++;resize();}
      interval=frames=0;
   }
   if(!settled)raf=requestAnimationFrame(tick);
 }
 function lost(e:Event){e.preventDefault();cancelAnimationFrame(raf);onLost();}
 function restored(){onLost();}
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',restored);
 raf=requestAnimationFrame(tick);
 return {enter(){active=true;},jump,look,go(go){if(go){jump(sitePlaces[0]);route=2;}else route=0;},configure(c){if(settings.graphics!==c.graphics){factor=1;qualitySteps=0;}settings=c;paintDirty=true;surfaceMode();resize();},stop(){
   settled=true;cancelAnimationFrame(raf);ro.disconnect();
   canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
   const gs=new Set<T.BufferGeometry>(), ms=new Set<T.Material>();
   scene.traverse(obj=>{const m=obj as T.Mesh;if(m.geometry)gs.add(m.geometry);if(m.material){for(const v of ([] as T.Material[]).concat(m.material))ms.add(v);}});
   optics.dispose();environmentState?.shadow.dispose();environmentState?.dispose();area?.dispose?.();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();
 }};
}
