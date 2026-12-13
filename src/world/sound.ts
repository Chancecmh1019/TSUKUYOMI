// Original synthesis, no recordings, no fetching. All sound is explicitly opt-in.
export type Ambience={close():void;step(kind:'wood'|'stone'):void;orient(x:number,z:number,yaw:number):void};
export async function playAmbience():Promise<Ambience>{
 const Audio=window.AudioContext;
 if(!Audio)throw Error('Web Audio unavailable');
 const ac=new Audio();
 try{
   await ac.resume();
   if(ac.state!=='running')throw Error('Audio not started');
   const s=ac.sampleRate,n=Math.round(6.4*s),buf=ac.createBuffer(2,n,s);
   let seed=18473;
   const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)/4294967296-.5;
   for(let c=0;c<2;c++){
     const data=buf.getChannelData(c);let wind=0,lap=0,hiss=0;
     for(let i=0;i<n;i++){
       const phase=i/n;
       const edge=Math.min(1,i/(s*.35),(n-i-1)/(s*.35));
       const src=rand();
       wind=.99*wind+.01*src;lap=.889*lap+.111*src;hiss=.38*hiss+.62*src;
       const swell=.38+.28*Math.sin(phase*2*Math.PI*(c+2))+.095*Math.sin(phase*2*Math.PI*5+.4*c);
       data[i]=(wind*.9+lap*swell*.53+hiss*.024)*edge;
     }
   }
   const source=ac.createBufferSource();source.buffer=buf;source.loop=true;
   const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=840;
   const gain=ac.createGain();gain.gain.setValueAtTime(0,ac.currentTime);
   gain.gain.linearRampToValueAtTime(.55,ac.currentTime+.7);
   const pan=ac.createStereoPanner();
   source.connect(low).connect(gain).connect(pan).connect(ac.destination);source.start();
   const makeStep=(wood:boolean)=>{
     const length=Math.round(s*(wood?.105:.082)),data=ac.createBuffer(1,length,s);
     const channel=data.getChannelData(0);let filtered=0;
     for(let i=0;i<length;i++){
       const t=i/s,r=rand();filtered=.84*filtered+.16*r;
       const shape=Math.min(1,t/.003)*Math.exp(-t*(wood?46:65));
       const resonant=Math.sin(t*2*Math.PI*(wood?112:207))*(wood?.22:.055)*Math.exp(-t*24);
       channel[i]=(resonant+filtered*(wood?.41:.21)+r*(wood?.022:.17))*shape;
     }
     return data;
   };
   const steps={wood:makeStep(true),stone:makeStep(false)};
   let left=false,lastStep=-1;

   let closed=false;
   return {orient(x,z,yaw){
     if(closed)return;
     const banks=[[-8,19],[-23,-7],[22,-14]];
     const bank=banks.reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<=Math.hypot(b[0]-x,b[1]-z)?a:b);
     const dx=bank[0]-x,dz=bank[1]-z,d=Math.max(1,Math.hypot(dx,dz));
     pan.pan.setTargetAtTime(Math.max(-.82,Math.min(.82,(Math.cos(yaw)*dx-Math.sin(yaw)*dz)/d)),ac.currentTime,.17);
     gain.gain.setTargetAtTime(.66/(1+d*.045),ac.currentTime,.22);
   },step(kind){
     if(closed||ac.currentTime-lastStep<.16)return;
     lastStep=ac.currentTime; left=!left;
     const b=ac.createBufferSource();b.buffer=steps[kind];b.playbackRate.value=left?.94:1.07;
     const g=ac.createGain();g.gain.value=.34;
     const p=ac.createStereoPanner();p.pan.value=left?-.13:.13;
     b.connect(g).connect(p).connect(ac.destination);b.start();
     b.onended=()=>{b.disconnect();g.disconnect();p.disconnect();};
   },close(){
     if(closed)return;closed=true;
     gain.gain.cancelScheduledValues(ac.currentTime);
     gain.gain.setTargetAtTime(0,ac.currentTime,.055);
     setTimeout(()=>{source.stop();void ac.close().catch(()=>{});},200);
   }};
 }catch(e){void ac.close().catch(()=>{});throw e;}
}
