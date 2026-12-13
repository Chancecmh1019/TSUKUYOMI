import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

/** Wisteria Bend. A stone embankment turns east onto a covered timber pier.
 * Walk plane y=0, approach axis x=-7 from z=20 to -5; pier z=-5 to x=18. */
export function buildGarden(scene:T.Scene){
  const group=new T.Group()
  group.name='藤の曲がり · Wisteria Bend'
  scene.add(group)
  let seed=539101
  const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const rnd=(lo:number,hi:number)=>lo+(hi-lo)*r()
  const tau=2*Math.PI
  scene.background=new T.Color(0x2b355c)
  scene.fog=new T.FogExp2(0x394369,.013)
  const sky=new T.Mesh(new T.SphereGeometry(136,50,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.999998;}`,
    fragmentShader:`
      varying vec3 v;
      float hash(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(v);
        vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
        float md=length(d-normalize(vec3(.55,.416,-1.)));
        vec3 c=mix(vec3(.205,.161,.332),vec3(.013,.037,.122),smoothstep(-.04,.43,d.y));
        c=mix(c,vec3(.004,.008,.044),smoothstep(.36,.93,d.y));
        float f=.55*n(uv*vec2(3.,15.))+.3*n(uv*vec2(9.,36.))+.15*n(uv*vec2(19.,78.));
        c+=vec3(.107,.067,.126)*smoothstep(.46,.77,f);
        vec2 cell=uv*185.;
        c+=step(.982,hash(floor(cell)))*(1.-smoothstep(.025,.23,length(fract(cell)-.5)))*smoothstep(.1,.38,d.y);
        c+=vec3(.29,.54,.76)*exp(-md*9.)+vec3(.6,.51,.39)*exp(-md*27.);
        c+=vec3(.96,.81,.59)*(1.-smoothstep(.039,.041,md));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-20;group.add(sky)
  const sea=new Reflector(new T.PlaneGeometry(225,225),{textureWidth:window.innerWidth<780?570:1056,textureHeight:650,multisample:0,shader:{
    name:'Canal glass',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},t:{value:0}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 v;varying vec2 p;
      void main(){v=textureMatrix*vec4(position,1.);p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec4 v;varying vec2 p;uniform float t;uniform sampler2D tDiffuse;
      void main(){
        vec2 st=v.xy/v.w;
        float a=sin(p.y*24.+p.x*1.7+t*1.39+sin(p.x*4.+t))+sin(p.x*2.-p.y*48.+t*.89);
        float b=sin(p.x*16.+sin(p.y*6.+t*.52))+sin(p.y*9.-p.x*4.-t*1.2);
        vec2 d=vec2(.0024*a+.0012*b,.0041*b+.0025*a);
        vec3 c=texture2D(tDiffuse,st+d).rgb*.6+.2*texture2D(tDiffuse,st+d*1.5).rgb+.2*texture2D(tDiffuse,st+.63*d).rgb;
        c=c*vec3(.61,.68,.8)+vec3(.002,.015,.034)+.002*a;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }})
  sea.rotation.x=-Math.PI/2;sea.position.y=-.78;group.add(sea)
  const seaMat=sea.material as T.ShaderMaterial
  seaMat.toneMapped=false
  // Reusable procedural paper screens, fired ceramic roof tiles, and ribbed lantern silk.
  function texture(draw:(c:CanvasRenderingContext2D)=>void){
    const can=document.createElement('canvas');can.width=can.height=512
    draw(can.getContext('2d')!)
    const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    return tex
  }
  const paper=texture(c=>{
    const g=c.createRadialGradient(182,340,10,253,290,365)
    g.addColorStop(0,'#fffbdf');g.addColorStop(.64,'#ffc079');g.addColorStop(1,'#c36e41')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.fillStyle='#50203441'
    for(let i=0;i<20;i++){c.beginPath();c.ellipse(396+rnd(-65,80),295+rnd(-120,152),9,rnd(22,48),rnd(-1,1),0,tau);c.fill()}
    c.fillStyle='#482032';c.fillRect(384,208,5,301)
    for(let i=0;i<=8;i++){const w=i%4===0?13:4;c.fillRect(64*i-w/2,0,w,512)}
    for(let i=0;i<=8;i++){const h=i===2?12:5;c.fillRect(0,64*i-h/2,512,h)}
    c.fillRect(0,468,512,44);c.fillRect(0,0,512,11)
  })
  const silk=texture(c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#ac3418');g.addColorStop(.32,'#ffb055');g.addColorStop(.67,'#ffe997');g.addColorStop(1,'#ba2d11')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.fillStyle='#9d302470';for(let i=0;i<512;i+=28)c.fillRect(0,i,512,4)
    c.fillStyle='#812023'
    for(let u=64;u<512;u+=128)for(let a=0;a<6;a++){
      c.save();c.translate(u,256);c.scale(.46,1);c.rotate(a*tau/6)
      c.beginPath();c.ellipse(0,42,16,34,0,0,tau);c.fill();c.restore()
    }
  })
  const tile=texture(c=>{
    for(let i=0;i<512;i+=32){
      const g=c.createLinearGradient(i,0,i+32,0)
      g.addColorStop(0,'#3c384f');g.addColorStop(.28,'#9aaac5');g.addColorStop(.42,'#f9ffff');g.addColorStop(.78,'#8391bf');g.addColorStop(1,'#5c728d')
      c.fillStyle=g;c.fillRect(i,0,32,512)
    }
    c.fillStyle='#261f4566';for(let i=0;i<512;i+=64)c.fillRect(0,i,512,6)
  })
  const halo=texture(c=>{
    const g=c.createRadialGradient(256,256,3,256,256,255)
    g.addColorStop(0,'#ffd899ae');g.addColorStop(.22,'#ff824a57');g.addColorStop(.49,'#ff693019');g.addColorStop(1,'#ff670000')
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })
  const plain=new T.MeshBasicMaterial({toneMapped:false,vertexColors:true})
  function texMat(map:T.Texture){return new T.MeshBasicMaterial({map,toneMapped:false})}
  const batches:{geo:T.BufferGeometry;mat:T.Material;trans:T.Matrix4[];colors:T.Color[]}[]=[]
  function batch(geo:T.BufferGeometry,mat:T.Material=plain){
    if(mat===plain){
      const ns=geo.getAttribute('normal'),cols=[]
      for(let j=0;j<ns.count;j++){
        const f=.64+.32*ns.getY(j)+.18*ns.getZ(j)-.14*ns.getX(j)
        cols.push(f,f,f)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    }
    const a={geo,mat,trans:[] as T.Matrix4[],colors:[] as T.Color[]}
    batches.push(a);return a
  }
  const beam=batch(new T.BoxGeometry()),post=batch(new T.CylinderGeometry(.48,.52,1,10))
  const bud=batch(new T.IcosahedronGeometry(.5,0)),leaf=batch(new T.DodecahedronGeometry(.5,0))
  const windowPane=batch(new T.PlaneGeometry(),texMat(paper))
  const light=batch(new T.SphereGeometry(.5,14,10),texMat(silk))
  const glow=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:halo,toneMapped:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  const tileGeo=new T.PlaneGeometry(1,1,28,4)
  const pt=tileGeo.getAttribute('position')
  for(let i=0;i<pt.count;i++){
    const x=pt.getX(i),y=pt.getY(i)
    pt.setZ(i,(.3*x*x+.072*y*y)*(1.25-y))
    pt.setX(i,x*(1-.21*(y+.5)))
  }
  const tileMaterial=texMat(tile);tileMaterial.side=T.DoubleSide
  const tiles=batch(tileGeo,tileMaterial)
  const o=new T.Object3D()
  let ox=0,oz=0,rot=0,cs=1,sn=0
  function at(x=0,z=0,a=0){ox=x;oz=z;rot=a;cs=Math.cos(a);sn=Math.sin(a)}
  function put(b:typeof beam,x:number,y:number,z:number,w:number,h:number,d:number,color:number,a=0,rx=0,rz=0,gain=1){
    o.position.set(ox+cs*x+sn*z,y,oz-sn*x+cs*z)
    o.rotation.set(rx,rot+a,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
    b.trans.push(o.matrix.clone());b.colors.push(new T.Color(color).multiplyScalar(gain))
  }
  const box=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0,rx=0,rz=0,gain=1)=>put(beam,x,y,z,w,h,d,color,a,rx,rz,gain)
  const red=0x99352a,cedar=0x582739,oak=0x794339,iron=0x282030,brass=0xd18b4c,slate=0x526490
  function lantern(x:number,y:number,z:number,k=1){
    put(light,x,y,z,.42*k,.62*k,.42*k,0xffd5ac,0,0,0,1.77)
    for(const j of [-1,1]){
      put(post,x,y+.295*j*k,z,.25*k,.059*k,.25*k,iron)
      put(post,x,y+.26*j*k,z,.263*k,.018*k,.263*k,brass)
    }
    put(post,x,y-.428*k,z,.065*k,.196*k,.065*k,red)
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])put(glow,x,y,z,2.15*k,2.15*k,1,0xffd1aa,a)
  }
  function roof(w:number,d:number,y:number,rise:number){
    const half=d/2+.57,angle=Math.atan2(half,rise)
    box(iron,0,y+.05,0,w+.95,.19,d+.85)
    for(const s of [-1,1]){
      put(tiles,0,y+rise*.5,s*half/2,w+1.39,Math.hypot(half,rise),1.48,0x7e98bf,s<0?Math.PI:0,-angle)
      box(cedar,0,y-.023,half*s,w+1.3,.14,.16)
      box(brass,0,y+.04,half*s,w+1.33,.028,.17)
      box(slate,0,y+rise+.08,0,w*.89,.19,.29)
      for(const side of [-1,1]){
        box(slate,(w*.476)*side,y+rise*.54,s*half*.5,.22,Math.hypot(rise,half),.22,0,-s*angle,-side*.14)
      }
    }
    for(const s of [-1,1])put(bud,w*.443*s,y+rise+.15,0,.35,.44,.35,brass)
  }
  function balustrade(x:number,z:number,len:number,y:number,metal=false){
    const n=Math.ceil(len/1.63)
    for(let j=0;j<=n;j++){
      const u=x-len/2+j*len/n
      box(metal?iron:cedar,u,y+.47,z,.137,.97,.137)
      box(brass,u,y+.97,z,.153,.057,.153)
      put(bud,u,y+1.056,z,.155,.181,.155,metal?slate:brass)
      if(j<n)for(let k=1;k<4;k++)box(metal?iron:red,u+len*k/(4*n),y+.44,z,.055,.53,.055)
    }
    for(const h of [.18,.72,.842])box(metal?slate:red,x,y+h,z,len+.08,.075,.118)
    box(metal?iron:oak,x,y+.907,z,len+.11,.058,.15)
  }
  // Individual pier planks and broken-joint paving; no column lies in the navigable L.
  box(iron,-7,-.59,6.5,4.18,1.1,27)
  for(let j=0;j<36;j++)for(let k=0;k<4;k++){
    const z=19.625-j*.75,x=-8.56+1.04*k
    const warm=Math.max(0,Math.cos((z-1)*Math.PI/3))*Math.abs(x+7)/2
    const color=new T.Color(0x727793).lerp(new T.Color(0xa27765),warm)
    box(color.getHex(),x,-.069,z,1.026,.138,.734,0,0,0,rnd(.75,1.05))
  }
  for(const x of [-9,-5])for(let j=0;j<26;j++)box(0x737496,x,-.52,19.48-j,.25,.971,.975,0,0,0,rnd(.63,1.06))
  for(let j=0;j<93;j++)box(j%4===0?0x965446:oak,-4.878+j*.249,-.083,-5,.243,.166,4.2,0,0,0,rnd(.76,1.03))
  for(const z of [-6.94,-3.06]){
    box(cedar,6.55,-.21,z,23.13,.26,.26)
    for(let i=0;i<12;i++)put(post,-4.4+2*i,-.81,z,.29,1.37,.29,iron)
  }
  balustrade(4.53,-6.943,26.97,0)
  balustrade(6.57,-3.056,22.81,0)
  balustrade(-7,19.91,3.91,0,true)
  at(-8.979,6.47,Math.PI/2);balustrade(0,0,26.83,0,true)
  at(-5.052,8.46,Math.PI/2);balustrade(0,0,22.79,0,true)
  at(18,-5,Math.PI/2);balustrade(0,0,3.93,0)
  at()
  for(const x of [-8.94,-5.056])for(const z of [19,13,7,1]){
    box(0x575778,x,.59,z,.33,1.17,.33);box(slate,x,1.18,z,.43,.077,.43)
    box(0xffce84,x,1.399,z,.3,.38,.3,0,0,0,1.37)
    for(const u of [-.15,.15])for(const v of [-.15,.15])box(iron,x+u,1.4,z+v,.039,.43,.039)
    box(iron,x,1.65,z,.53,.118,.53);put(bud,x,1.76,z,.22,.237,.22,brass)
    put(glow,x,1.39,z,2.58,2.58,1,0xffd68a)
  }
  // Six timber bays with interlocking bracket blocks, ridge carpentry and paired pendants.
  for(let i=0;i<=6;i++){
    const x=i*2.96
    for(const side of [-1,1]){
      const z=-5+1.895*side
      put(post,x,1.527,z,.246,3.06,.246,red)
      for(const y of [.15,2.72,2.93]){
        put(post,x,y,z,.316,.108,.316,iron)
        put(post,x,y+.075,z,.304,.03,.304,brass)
      }
      for(let k=0;k<3;k++)box(k%2?red:oak,x,2.998+k*.118,z,.45+k*.28,.115,.38+k*.275)
      if(i<6){
        const u=x+1.48
        put(post,u,2.957,z,.033,.53,.033,iron)
        lantern(u,2.456,z,1.02)
      }
    }
    box(cedar,x,3.32,-5,.264,.228,5)
    box(red,x,3.23,-5,.142,.091,4.43)
  }
  for(let k=-5;k<=5;k++)box(k%2===0?red:oak,8.88,3.485,-5+k*.4,18.44,.159,.11)
  at(8.88,-5);roof(18.1,4.22,3.64,1.26);at()
  // Staggered river houses. Windows sit behind recessed jambs and continuous galleries.
  function inn(x:number,z:number,angle:number,n:number,levels:number,tint:number){
    at(x,z,angle)
    const w=n*1.55,d=5.6
    box(0x413c55,0,-.59,0,w+1.45,1.46,d+2.1)
    for(let i=0;i<levels;i++){
      const y=.14+3.125*i,ww=w-(i>1?1.14:0)
      box(tint,0,y+1.39,0,ww,2.89,d)
      box(cedar,0,y,0,ww+.52,.24,d+1.81)
      box(red,0,y+2.59,0,ww+.63,.22,d+1.04)
      const k=ww/n
      for(let j=0;j<=n;j++){
        const u=k*(j-n/2)
        box(cedar,u,y+1.39,2.895,.15,2.81,.27)
        box(brass,u,y+2.371,3.012,.163,.07,.072)
        if(j===n)continue
        put(windowPane,u+k*.5,y+1.264,2.822,k-.109,2.05,1,r()<.12?0xa9dbff:0xffeed8,0,0,0,r()<.18?.17:rnd(.77,1.43))
        if(j%2===0&&i<2)lantern(u+.45,y+1.98,3.505,.85)
        if(!i&&j%3===1){
          for(let l=-1;l<=1;l++)box(n%2?0x324258:0x862d3d,u+k*.5+l*.44,2.18,3.36,.416,.821,.048)
          put(bud,u+k*.5,2.216,3.401,.215,.227,.057,0xffce87)
        }
      }
      if(i>0)balustrade(0,3.533,ww+.21,y,true)
      for(const s of [-1,1])for(let k=0;k<3;k++)put(windowPane,s*(ww*.5+.025),y+1.37,(k-1)*1.64,1.25,1.81,1,0xffdead,s*Math.PI/2,0,0,rnd(.41,1.34))
      if(i===levels-1)roof(ww+.62,d+1.23,y+2.95,1.37)
      else{
        box(iron,0,y+2.81,0,ww+1.171,.176,d+2.47)
        box(slate,0,y+2.915,0,ww+1.16,.096,d+2.47)
        box(brass,0,y+2.826,4.052,ww+1.21,.044,.073)
      }
    }
  }
  inn(-7,-21,0,8,3,0x854642);inn(5.6,-23,0,6,2,0x51647b);inn(17.5,-21,0,6,3,0x934739)
  inn(28,-10,-Math.PI/2,6,2,0x675974);inn(27.6,3,-Math.PI/2,8,3,0xac5d46);inn(30,16,-Math.PI/2,5,2,0x56465e)
  inn(16,27,Math.PI,7,2,0x505880);inn(3.5,26,Math.PI,6,3,0x87434c);inn(-10,28,Math.PI,7,2,0xb47551)
  inn(-22,13,Math.PI/2,8,2,0x774253);inn(-22,-5,Math.PI/2,6,3,0x7e494e)
  at()
  // Foliage is built branch by branch, with individual blossom sprays below the crown.
  function tree(x:number,z:number,h:number,pink:boolean){
    const bark=0x512f40
    put(post,x,h*.24-.13,z,h*.084,h*.63,h*.074,bark,0,0,.13)
    for(let j=0;j<8;j++){
      const a=j*tau/8+r()*.29,dy=rnd(.51,.93),dx=rnd(.135,.316)
      const y=h*dy,u=x+Math.cos(a)*dx*h,v=z+Math.sin(a)*dx*h
      const start=new T.Vector3(x-.022*h,.28*h,z),end=new T.Vector3(u,y,v)
      const dir=end.clone().sub(start)
      const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),'YXZ')
      put(post,(x+u)/2-.011*h,(y+.28*h)/2,(z+v)/2,.039*h,dir.length(),.039*h,bark,e.y,e.x,e.z)
      for(let i=0;i<10;i++){
        const gain=rnd(.61,1.29)
        put(i%2?leaf:bud,u+h*rnd(-.129,.129),y+h*rnd(-.055,.05),v+h*rnd(-.128,.128),h*rnd(.159,.34),h*(pink?.14:.087),h*.23,pink?(r()<.48?0xf39eb4:0xd06a97):(r()<.49?0x338382:0x225865),a,rnd(-.43,.4),0,gain)
        if(pink&&i%2===0)put(bud,u+h*rnd(-.167,.166),y-h*.095,v+h*rnd(-.14,.14),.183,h*rnd(.073,.16),.186,0xd78ac2)
      }
    }
  }
  box(0x354452,-15,-.58,4,9.36,1.22,37)
  for(let j=0;j<50;j++){
    const z=-14+j*.733
    put(leaf,-10.24,-.477,z,1.051,rnd(.744,1.55),.949,0x64687a,0,r(),0,rnd(.53,1.1))
    put(leaf,-11.15,.009,z,1.524,rnd(.54,1.23),1.432,0x316563,0,0,0,rnd(.66,1.23))
  }
  for(let i=0;i<7;i++)tree(-12.33-r(),-12+5.1*i,rnd(5.12,7.48),i%3!==0)
  for(const [x,z,h] of [[-15,-16,7],[-.06,-17,6],[11,-16.9,8],[22,-14,8],[23,-4,6],[22,11,7],[19,20,6],[10,20,6],[-3,20.9,7],[3,4,4.81],[13,13,5.43]]){
    for(let j=0;j<13;j++){
      const a=j*tau/13
      put(leaf,x+1.64*Math.cos(a),-.439,z+1.36*Math.sin(a),1.19,rnd(.88,1.817),1.45,0x625770,r(),.2,.1,rnd(.66,1.08))
      put(leaf,x+1.29*Math.cos(a),.074,z+1.16*Math.sin(a),1.22,.84,1.12,0x297763,r())
    }
    put(leaf,x,-.29,z,4.093,1.44,3.412,0x315850)
    tree(x,z,h,x!==-15&&x!==13&&x!==23)
    lantern(x-.922,.97,z+.58,.8)
  }
  // Low skiffs in the open water carry paired lights and an upholstered seat.
  function skiff(x:number,z:number,a:number){
    at(x,z,a)
    box(cedar,0,-.592,0,1.367,.285,3.981)
    for(const s of [-1,1]){
      box(oak,s*.645,-.438,0,.12,.34,4.027)
      box(brass,s*.645,-.26,0,.124,.038,4.027)
      box(0xac4740,0,-.321,.648*s,1.23,.126,.422)
      box(oak,0,-.35,s*1.867,1.47,.219,.74,0,-.17*s)
      lantern(0,.083,s*1.874,.872)
    }
    at()
  }
  skiff(.86,9.8,-.77);skiff(8.5,-10.51,1.11);skiff(14.5,3.6,.72)
  for(let j=0;j<66;j++){
    const a=j*tau/66
    put(leaf,Math.cos(a)*63,-2,Math.sin(a)*63,19,rnd(14,41),21,0x2b3459,a)
  }
  for(const b of batches){
    const mesh=new T.InstancedMesh(b.geo,b.mat,b.trans.length)
    b.trans.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,b.colors[i])})
    mesh.computeBoundingSphere();group.add(mesh)
  }
  const petals=new T.BufferGeometry(),p=new Float32Array(235*3)
  for(let j=0;j<p.length;j+=3){p[j]=rnd(-14,20);p[j+1]=rnd(.04,6);p[j+2]=rnd(-12,21)}
  petals.setAttribute('position',new T.BufferAttribute(p,3))
  const sparks=new T.Points(petals,new T.PointsMaterial({color:0xffc2a3,size:.043,transparent:true,opacity:.78,depthWrite:false,toneMapped:false}))
  group.add(sparks)
  return {
    update(time:number,motion:boolean,particles:boolean){
      const t=motion?time:0
      seaMat.uniforms.t.value=t;sparks.visible=particles
      sparks.position.set(.23*Math.sin(t*.6),.157*Math.sin(t*.5),.29*Math.cos(t*.5))
    },
    dispose(){
      sea.dispose();group.removeFromParent()
      for(const a of [paper,tile,silk,halo])a.dispose()
      for(const a of new Set(batches.map(b=>b.mat)))a.dispose()
      group.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh||o instanceof T.Points)o.geometry.dispose()})
      sky.material.dispose();sparks.material.dispose()
    }
  }
}
