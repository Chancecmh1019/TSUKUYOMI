import * as T from 'three';
const hash=`
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453123);}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float cloud(vec3 p){return .53*noise(p)+.29*noise(2.04*p)+.13*noise(4.2*p)+.05*noise(8.77*p);}
`;
export const moonSky=`
varying vec3 v;${hash}
void main(){
 vec3 d=normalize(v), lunar=normalize(vec3(-.028,.50,-1.));
 float md=length(d-lunar), up=max(0.,d.y);
 vec3 c=mix(vec3(.030,.107,.18), vec3(.004,.014,.043),smoothstep(0.,.64,up));
 float mist=exp(-md*7.7), halo=exp(-md*16.5);
 c+=vec3(.035,.105,.197)*mist+vec3(.062,.111,.18)*halo;
 vec3 cl=vec3(d.x*8.,d.y*18.,d.z*6.)+vec3(9.3,3.,1.8);
 float sheet=smoothstep(.39,.73,cloud(cl+.61*noise(cl*1.82)))*smoothstep(.008,.15,up);
 c=mix(c,vec3(.003,.010,.026)+vec3(.046,.105,.17)*mist,sheet*.64);
 vec2 sq=vec2(atan(d.x,-d.z)*284.,d.y*266.);
 vec2 fc=floor(sq);float r=hash(vec3(fc,6.));vec2 fp=vec2(hash(vec3(fc,7.)),hash(vec3(fc,8.)))*.63+.185;
 c+=vec3(.76,.87,1.)*(1.-smoothstep(.02,.16,length(fract(sq)-fp)))*step(.985,r)*r*r*(1.-sheet)*smoothstep(.05,.2,up);
 vec2 uv=(d.xy-lunar.xy)/.071;
 float disc=1.-smoothstep(.967,1.005,length(uv));
 vec3 q=vec3(uv,sqrt(max(0.,1.-dot(uv,uv))));
 vec3 stone=vec3(11.,8.,3.)+q*5.1;
 float albedo=.76+.37*cloud(stone*3.7)-.30*smoothstep(.36,.48,cloud(stone*.71))+.10*noise(stone*21.);
 vec3 moon=vec3(.93,1.19,1.49)*albedo*(.53+.47*max(0.,dot(q,normalize(vec3(-.4,.28,.87)))));
 c=mix(c,moon,disc);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function buildFestival(){
 const group=new T.Group();group.name='Original waterfront festival atmosphere';
 let seed=4021;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const matrix=new T.Object3D();
 const prism=new T.BoxGeometry(1,1,1);
 function boxes(title:string,list:number[][],hot=false,form:T.BufferGeometry=prism){
   const m=new T.InstancedMesh(form,new T.MeshBasicMaterial(),list.length);
   const tint=new T.Color();m.name=title;
   list.forEach(([x,y,z,w,h,d,c,p=1,a=0],i)=>{
      matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(0,a,0);matrix.updateMatrix();
      tint.setHex(c).multiplyScalar(hot?p:1);m.setMatrixAt(i,matrix.matrix);m.setColorAt(i,tint);
   });group.add(m);return m;
 }
 // Windows stagger in three waterfront terraces. Rooms are structural silhouettes,
 // not a city image placed at infinity. Projected water reflections retain their layout.
 const blocks:number[][]=[],roofs:number[][]=[],panes:number[][]=[],foliage:number[][]=[];
 const cols=[0x312733,0x292735,0x252735,0x322f38,0x202534,0x332e3e];
 for(let r=0;r<3;r++){
   const z=-67-r*21;
   for(let x=-111+r*1.7;x<113;){
     const w=2.8+random()*6, d=3+random()*5, h=2.7+random()*(r===0?5.8:8)+r*1.6;
     const top=h+r*2.1-1.3;const tint=cols[Math.floor(random()*cols.length)];
     blocks.push([x,top/2-.65,z,w,top+1.3,d,tint]);
     roofs.push([x,top+.25,z,w+.55,.74,d+.62,0x172437,1,Math.PI/4]);
     if(random()>.54){
       const extra=.8+random()*4.9;
       blocks.push([x,top+extra*.47,z,w*.72,extra,d*.68,tint],[x,top+extra*.95,z,w*.80,.46,d*.75,0x121c2e]);
       roofs.push([x,top+extra+ .2,z,w*.85,.62,d*.83,0x161d2b,1,Math.PI/4]);
     }
     for(let k=.46;k<h-.4;k+=.83)
       for(let l=-w/2+.32;l<w/2-.31;l+=.49+random()*.12)
         if(random()>.30)panes.push([x+l,k+r*2.1-1.1,z+d/2+.025,.20+random()*.25,.13+random()*.07,.033,random()>.17?0xffbb7b:0xffd5a1,.48+random()*.96]);
     x+=w*.53+1.9+random()*2.3;
   }
 }
 for(let i=0;i<147;i++){
   const x=(i-73)*1.55+(random()-.5)*1.5;
   const h=.8+random()*2.8;foliage.push([x,h*.48-.62,-52+random()*4,.31+random()*.68,h,.32,0x081927,1,(random()-.5)*1.1]);
 }
 boxes('Terraced city silhouettes',blocks);
 boxes('Rooftop silhouettes with sloping eaves',roofs,false,new T.CylinderGeometry(.45,Math.SQRT1_2,.9,4));boxes('Distant tree line',foliage);boxes('Individual windows',panes,true);

 // Spectators and individually placed penlights remain geometry/points at their actual depth.
 const bodies:number[][]=[],pos:number[]=[],c:number[]=[],tmp=new T.Color();
 for(let i=0;i<1680;i++){
   const x=(random()-.5)*167,z=-23-random()*23,h=.45+random()*1.30;
   if(i%5===0)bodies.push([x,h*.5-1.07,z,.28,h,.23,0x101f33,1,random()*3.1]);
   const y=h-1+random()*.5;
   tmp.setHex(random()>.91?0xff7fb8:random()>.24?0x67c9ff:0xbdefff).multiplyScalar(1.14);
   pos.push(x,y,z,x+(random()-.5)*.26,y-.29,z+.029);c.push(tmp.r,tmp.g,tmp.b,tmp.r*.25,tmp.g*.42,tmp.b*.62);
 }
 boxes('Crowd silhouette bank',bodies);
 const ribbons=new T.BufferGeometry();
 ribbons.setAttribute('position',new T.Float32BufferAttribute(pos,3));ribbons.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const glow=new T.LineSegments(ribbons,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthWrite:false}));
 glow.name='Cool cyan crowd lights';group.add(glow);
 const rim=new T.Mesh(new T.TorusGeometry(32,.05,5,172,Math.PI),new T.MeshBasicMaterial({color:new T.Color('#49c0fb').multiplyScalar(1.4)}));
 rim.rotation.x=-Math.PI/2;rim.position.set(0,-.92,7);group.add(rim);

 // Warm floating lights are separated from cool venue outlines; neither is a screen overlay.
 const hulls:number[][]=[],papers:number[][]=[];
 for(let i=0;i<126;i++){
   const side=i%2?1:-1,z=-15+random()*53,x=side*(6.6+random()*32);
   if(Math.hypot(x,z)<15.5||Math.abs(x)<7.4&&z>13)continue;
   const k=.75+random()*.62,a=random()*Math.PI;
   hulls.push([x,-1.23,z,.31*k,.12,.3*k,0x2b1820,1,a],[x,-.94,z,.27*k,.045,.27*k,0x493022,1,a]);
   papers.push([x,-1.08,z,.21*k,.238,.21*k,0xffbf79,.68+random()*.84,a]);
 }
 boxes('Lantern cedar frames',hulls);boxes('Lantern washi diffusers',papers,true);

 const anchors=[[-64,30,-73,0xff82bc,12.4,.62],[-36,40,-79,0xffd7a2,13.2,.22],[-32,25,-84,0xfeb57a,9.4,.85],[34,35,-79,0xffcfa6,11.5,.49],[54,47,-87,0xff79ac,8.5,.74],[68,32,-80,0x8de9ff,11.9,.32],[44,21,-70,0xffc491,9.0,.94]];
 const rays=118,steps=8,n=anchors.length*rays*steps*2;
 const positions=new Float32Array(n*3), colors=new Float32Array(n*3);
 const data=anchors.map(()=>Array.from({length:rays},(_,i)=>{
   const u=(i+.46)/rays, a=i*2.399963+(random()-.5)*.24, s=Math.sqrt(1-(2*u-1)**2);
   return [Math.cos(a)*s,2*u-1,Math.sin(a)*s,.56+random()*.49,random()];
 }));
 const fireworksGeo=new T.BufferGeometry();fireworksGeo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));fireworksGeo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
 const fireworks=new T.LineSegments(fireworksGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.90}));
 fireworks.frustumCulled=false;fireworks.name='Original spherical fireworks';group.add(fireworks);

 function luminousFish(color:number,scale:number){
   const g=new T.Group();
   const cage:number[]=[],facets:number[]=[];
   type P=[number,number,number];
   const axes=[[-2.05,.085],[-1.4,.28],[-.58,.65],[.30,.74],[1.08,.57],[1.80,.28],[2.02,.075]];
   const pt=(i:number,k:number):P=>[axes[i][0],axes[i][1]*Math.cos(k*Math.PI/3),axes[i][1]*.65*Math.sin(k*Math.PI/3)];
   function line(a:P,b:P){cage.push(...a,...b);}
   for(let i=0;i<axes.length;i++)for(let j=0;j<6;j++){
      const a=pt(i,j),b=pt(i,j+1);line(a,b);
      if(i>0){
         const c=pt(i-1,j),d=pt(i-1,j+1);line(a,c);line(a,d);
         facets.push(...a,...b,...d,...a,...d,...c);
      }
   }
   for(const k of [-1,1]){
     const a:P=[-1.88,0,0],b:P=[-2.85,k*.92,0],c:P=[-2.49,k*.36,.12],d:P=[-2.14,0,0];
     line(a,b);line(b,c);line(c,d);line(d,a);facets.push(...a,...b,...c,...a,...c,...d);
     const u:P=[.44,.05,k*.48],v:P=[-.48,-.54,k*1.12],w:P=[-.95,-.17,k*.3];
     line(u,v);line(v,w);line(w,u);facets.push(...u,...v,...w);
   }
   const dorsal:P=[-.53,1.19,0], start:P=[.38,.66,0], end:P=[-1.19,.32,0];
   line(start,dorsal);line(dorsal,end);facets.push(...start,...dorsal,...end);
   const mesh=(array:number[])=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(array,3));
   g.add(new T.Mesh(mesh(facets),new T.MeshBasicMaterial({color,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})),
   new T.LineSegments(mesh(cage),new T.LineBasicMaterial({color:new T.Color(color).multiplyScalar(2.15),opacity:.89,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
   g.scale.setScalar(scale);group.add(g);g.visible=false;return g;
 }
 const fish=[luminousFish(0x76d6ff,1.48),luminousFish(0xffbd78,1.05),luminousFish(0xd59aff,.72)];
 let checkedStill='';
 function update(time:number,fx:boolean,animate:boolean,reflect:boolean,fishMode=false){
   glow.visible=fx;fireworks.visible=fx&&!fishMode;
   fish.forEach((f,i)=>{
     f.visible=fx&&fishMode;
     if(f.visible){
       const t=animate?time*.53+i*.9:i;
       f.position.set([-4.1,7.8,-11.4][i]+(animate?Math.sin(t)*1.4:0),[13.85,16.5,11.6][i]+Math.sin(t)*.45,[-1,-5.5,2][i]);
       f.rotation.set(Math.sin(t)*.035,-.19-i*.10+Math.sin(t*.7)*.13,.08+Math.sin(t)*.07);
     }
   });
   if(!fx||fishMode)return;
   const key=reflect?'high':'base';
   if(!animate&&checkedStill===key)return;
   checkedStill=animate?'':key;
   let ix=0;
   for(let i=0;i<anchors.length;i++){
      const [cx,cy,cz,col,r,offset]=anchors[i];
      const life=animate?((time*.19+offset)%1):.53+((i%3)-1)*.09;
      const e=1-(1-life)**2.4, power=(1-T.MathUtils.smoothstep(life,.66,1))*T.MathUtils.smoothstep(life,.012,.27);
      const clr=new T.Color(col);
      for(const [vx,vy,vz,k,j] of data[i]){
          for(let step=0;step<steps;step++){
             for(let a=0;a<2;a++){
               const v=(step+a*.86)/steps;
               const dist=r*k*e*(.50+.50*v);
               positions[ix]=cx+dist*vx;positions[ix+1]=cy+dist*vy-life*life*(2.5+v*1.5);positions[ix+2]=cz+dist*vz;
               const sparkle=.83+.17*Math.sin(v*36+j*27+(animate?time*17:0));
               const b=power*sparkle*(.12+v*v*2.1)*(reflect?1.2:.77);
               colors[ix++]=clr.r*b;colors[ix++]=clr.g*b;colors[ix++]=clr.b*b;
             }
          }
      }
   }
   fireworksGeo.getAttribute('position').needsUpdate=true;fireworksGeo.getAttribute('color').needsUpdate=true;
 }
 return {group,update,windows:panes.length};
}
