import * as T from 'three';
import {agedSurface} from './surfaces';
export function finishExhibit(scene:T.Scene,which:'moon'|'waterfront'|'tea'|'dusk'|'depth'|'garden'){
 if(which==='tea'||which==='garden')return;
const boxGeometry=new T.BoxGeometry();
const insetDetail={value:.74};
function laminate(color:string,roughness=.67,metalness=.035){
 const m=new T.MeshStandardMaterial({color,roughness,metalness});agedSurface(m,'structure',insetDetail);return m;
}
function ember(color:string,power=1.25){return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power)});}
function cub(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0){
 const n=new T.Mesh(boxGeometry,m);n.position.set(x,y,z);n.scale.set(w,h,d);n.rotation.y=yaw;n.receiveShadow=true;g.add(n);return n;
}
function attach(g:T.Group){
 const buckets=new Map<T.Material,T.Mesh[]>();
 g.updateMatrixWorld(true);
 g.traverse(o=>{
  if(o instanceof T.Mesh&&o.geometry===boxGeometry&&!Array.isArray(o.material)){
    const old=buckets.get(o.material)??[];old.push(o);buckets.set(o.material,old);
  }
 });
 for(const [mat,items] of buckets){
   const batch=new T.InstancedMesh(boxGeometry,mat,items.length);batch.receiveShadow=true;
   items.forEach((n,i)=>{batch.setMatrixAt(i,n.matrixWorld);n.removeFromParent();});
   batch.computeBoundingBox();batch.computeBoundingSphere();g.add(batch);
 }
 scene.add(g);
}
function timberLantern(g:T.Group,x:number,y:number,z:number,n=.26){
 const brass=metalT,light=lanternMat;
 cub(g,brass,x,y,z,n*1.34,n*.2,n*1.34);
 cub(g,light,x,y+n*.62,z,n,n*1.17,n);
 cub(g,brass,x,y+n*1.29,z,n*1.32,n*.18,n*1.32);
 for(const dx of [-.48,.48])for(const dz of [-.48,.48])cub(g,brass,x+n*dx,y+n*.64,z+n*dz,n*.105,n*1.25,n*.105);
}
const metalT=laminate('#39261f',.52,.27);
const lanternMat=ember('#ffc581',1.72);
function moonHarbour(){
 const g=new T.Group();g.name='Moon island inlet jetties';
 const cedar=laminate('#7a5147'),trim=laminate('#32232a'),stone=laminate('#474557');
 for(const sign of [-1,1]){
   const x=sign*12.75,z=23;
   cub(g,stone,x,-1.2,z,9.2,.58,2.05);
   for(let i=0;i<28;i++)cub(g,cedar,x-4.5+i*.333,-.84,z,.321,.17,2.2);
   for(let i=0;i<4;i++){
     const xx=x-4.12+i*2.74;
     for(const e of [-1,1]){
       cub(g,trim,xx,-1.03,z+e*.88,.22,1.43,.23);
       cub(g,trim,xx,-.29,z+e*.88,.30,.09,.33);
     }
     if(i!==1){timberLantern(g,xx,-.14,z-.91,.235);}
   }
   for(const e of [-1,1])cub(g,trim,x,-.36,z+e*.88,8.42,.09,.085);
   const boat=new T.Group();boat.position.set(x+1,-1.31,z-2.13);boat.rotation.y=sign*.23;
   const left:T.Vector2[]=[],right:T.Vector2[]=[];
   for(let i=0;i<=32;i++){
      const u=i/32,z=(u-.5)*4.6,x=Math.pow(Math.sin(Math.PI*u),.7)*.70;
      left.push(new T.Vector2(-x,z));right.push(new T.Vector2(x,z));
   }
   const hull=new T.Shape([...left,...right.reverse()]);
   const mesh=new T.Mesh(new T.ExtrudeGeometry(hull,{depth:.32,bevelSize:.075,bevelThickness:.10,bevelSegments:2}),cedar);
   mesh.rotation.x=-Math.PI/2;boat.add(mesh);
   for(const i of [-1,0,1])cub(boat,trim,0,.43,i*.82,1.19,.09,.34);
   const oar=cub(boat,trim,-.73,.47,.1,.065,.065,2.8,.52);oar.rotation.z=.07;
   cub(boat,cedar,-.14,.49,1.17,.18,.08,.46,.52);g.add(boat);
 }
 attach(g);
}
function waterfrontCanopies(){
 const g=new T.Group();g.name='Draped lantern galleries';
 const frame=laminate('#372825'),dark=laminate('#752829'),paper=ember('#ffbd76',1.1);
 for(const sign of [-1,1]){
   for(const [z,k] of [[-1.8,0],[-7.2,1],[-14.2,2],[-19.7,3]]){
     const x=sign*(6.56+(k%2)*.33);
     for(const rel of [-1,1]){
       cub(g,frame,x+rel*.68,1.38,z,.137,2.77,.14);
       cub(g,dark,x+rel*.68,.09,z,.235,.16,.22);
     }
     cub(g,frame,x,2.78,z,1.77,.16,.22);
     cub(g,dark,x,2.90,z,2.03,.10,.28);
     for(let i=0;i<5;i++){
       const h=2.3+.08*Math.cos(i*Math.PI/2),xx=x-.56+i*.28;
       cub(g,frame,xx,h+.30,z,.023,.43,.025);
       cub(g,paper,xx,h,z,.125,.221,.14);
       cub(g,dark,xx,h-.125,z,.155,.055,.15);
     }
   }
 }
 attach(g);
}
function sunsetDeck(){
 const g=new T.Group();g.name='Sunset pier joinery';
 const plank=laminate('#644337'),rail=laminate('#482e32'),brass=laminate('#ab7651',.5,.35);
 for(let i=0;i<32;i++){
   const z=19.02+i*.255;
   cub(g,plank,0,1.236,z,9.40,.060,.247);
   for(const x of [-3.92,3.92])cub(g,brass,x,1.269,z,.054,.012,.048);
 }
 for(const x of [-4.72,4.72]){
   for(const z of [19.29,21.71,24.22,26.6]){
     cub(g,rail,x,1.85,z,.218,1.16,.215);
     cub(g,brass,x,2.40,z,.316,.065,.316);
     timberLantern(g,x,2.45,z,.21);
   }
 }
 attach(g);
}
function submergedStone(){
 const g=new T.Group();g.name='Sunken arcade stonework';
 const stone=laminate('#325464',.75),slate=laminate('#2a4151',.7),edge=laminate('#466776',.75);
 const marks=ember('#33546d',.48);
 for(let j=0;j<12;j++){
   for(let i=0;i<5;i++){
     const x=(i-2)*.86,z=7-j*1.18;const n=cub(g,(i+j)%3?stone:slate,x,-7.54+(i*3+j)%5*.013,z,.798,.15,1.125);
     n.rotation.y=(Math.cos(i*2.62+j*6.13))*.022;
   }
 }
 for(const z of [-1.2,-7.75]){
   for(const e of [-1,1]){
     const x=e*2.18;
     cub(g,slate,x,-7.25,z,1.11,.67,1.02);
     cub(g,stone,x,-6.10,z,.63,2.47,.69);
     for(const h of [-6.87,-4.91])cub(g,edge,x,h,z,.91,.21,.9);
     for(let j=0;j<4;j++)cub(g,marks,x,.0-6.46+j*.32,z+.362,.34,.015,.021);
   }
   for(let j=0;j<15;j++){
     const a=j*Math.PI/14;
     const piece=cub(g,j%4===0?edge:stone,Math.cos(a)*2.18,-4.82+Math.sin(a)*2.18,z,.43,.34,.72);
     piece.rotation.z=a+Math.PI/2;
   }
 }
 attach(g);
}

 if(which==='moon')moonHarbour();
 if(which==='waterfront')waterfrontCanopies();
 if(which==='dusk')sunsetDeck();
 if(which==='depth')submergedStone();
}
