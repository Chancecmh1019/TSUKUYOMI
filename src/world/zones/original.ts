import * as THREE from 'three'
import {agedSurface,ricePaper} from './surfaces'
import {size} from '../dimensions'

/** An original waterfront court. Y is up, with one scene unit per metre.
 * The local front of every facade is +Z. No assets, fonts or network requests.
 * All rigid parts of the same shape/shading share a draw call. */
export function buildWorld(detail={value:1}): THREE.Group {
  const scene = new THREE.Group()
  scene.name = 'Lantern gardens'
  const V = THREE.Vector3, M = THREE.Matrix4, PI = Math.PI
  type P = THREE.Vector3
  const wood = 0x62413b, beam = 0x392a27, red = 0xab4635, deep = 0x753530
  const ink = 0x192538, tile = 0x23475e, brass = 0xffbd65, bronze = 0x9d6952
  const glass = 0x7ab5b0, hot = 0xffd29a, lamp = 0xdc985f
  const maple = 0x874b32, pine = 0x3d5d49
  let seed = 12917
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  let frame = new M()
  function at(x:number, y:number, z:number, turn:number, draw:()=>void) {
    const saved = frame
    frame = saved.clone().multiply(new M().makeRotationY(turn).setPosition(x,y,z))
    draw()
    frame = saved
  }
  function scaled(x:number,y:number,z:number,draw:()=>void){const saved=frame;frame=saved.clone().multiply(new M().makeScale(x,y,z));draw();frame=saved;}
  const matte = agedSurface(new THREE.MeshStandardMaterial({roughness:0.91}),'structure',detail)
  const foliageMat = agedSurface(new THREE.MeshStandardMaterial({roughness:0.96,side:THREE.DoubleSide}),'foliage',detail)
  const leafCluster = new THREE.IcosahedronGeometry(1,1)
  const leafG = new THREE.BufferGeometry()
  leafG.setAttribute('position',new THREE.Float32BufferAttribute([0,.16,0,-.8,0,-.07,0,0,-1.2,0,.16,0,0,0,-1.2,.8,0,-.07,0,.16,0,.8,0,-.07,0,.055,1.2,0,.16,0,0,.055,1.2,-.8,0,-.07],3))
  leafG.computeVertexNormals()
  const lit = new THREE.MeshBasicMaterial()
  const lanternPaper=ricePaper(new THREE.MeshBasicMaterial({color:0xffffff}))
  const gold = new THREE.MeshStandardMaterial({roughness:0.42,metalness:0.25})
  const paneG = new THREE.BoxGeometry()
  const tint:number[]=[]
  const p=paneG.attributes.position
  for(let i=0;i<p.count;i++) {
    const t=p.getY(i)+0.5
    tint.push(.83-.26*t,.73-.42*t,.56-.39*t)
  }
  paneG.setAttribute('color',new THREE.Float32BufferAttribute(tint,3))
  const paper=new THREE.MeshBasicMaterial({vertexColors:true})
  const boxG = new THREE.BoxGeometry(), postG = new THREE.CylinderGeometry(1,1,1,12)
  const moundG = new THREE.DodecahedronGeometry(1), diamondG = new THREE.OctahedronGeometry(1)
  const globeG = new THREE.SphereGeometry(1,24,16)
  const batches = new Map<THREE.BufferGeometry,Map<THREE.Material,[THREE.Matrix4,number][]>>()
  function part(g:THREE.BufferGeometry, color:number, pos:P, sx:number, sy:number, sz:number, rotation?:THREE.Quaternion, material?:THREE.Material) {
    const mat = material ?? (color===hot || color===glass || color===lamp ? lit : color===brass ? gold : matte)
    let group = batches.get(g)
    if (!group) batches.set(g,group=new Map())
    let list = group.get(mat)
    if (!list) group.set(mat,list=[])
    list.push([frame.clone().multiply(new M().compose(pos,rotation ?? new THREE.Quaternion(),new V(sx,sy,sz))),color])
  }
  const box = (c:number,x:number,y:number,z:number,w:number,h:number,d:number) => part(boxG,c,new V(x,y,z),w,h,d)
  const rod = (c:number,x:number,y:number,z:number,r:number,h:number) => part(postG,c,new V(x,y,z),r,h,r)
  const jewel = (c:number,x:number,y:number,z:number,r:number,h=r,d=r) => part(diamondG,c,new V(x,y,z),r,h,d)
  function line(c:number,a:P,b:P,w:number,d=w) {
    const diff = b.clone().sub(a), len = diff.length()
    if(len>0.0001) part(boxG,c,a.clone().lerp(b,0.5),w,len+0.002,d,new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),diff.normalize()))
  }
  // Faint pools of light and contact shadows, independent of dynamic shadow maps.
  const haloG = new THREE.BufferGeometry(), vertices:number[]=[], shades:number[]=[]
  for(let i=0; i<16; i++){
    const a=i*PI/8,b=(i+1)*PI/8
    vertices.push(0,0,0,Math.sin(a),0,Math.cos(a),Math.sin(b),0,Math.cos(b))
    shades.push(1,1,1,1,1,1,1,0,1,1,1,0)
  }
  haloG.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  haloG.setAttribute('color',new THREE.Float32BufferAttribute(shades,4))
  const glowM = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.32,depthWrite:false,blending:THREE.AdditiveBlending})
  const shadeM = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.76,depthWrite:false})
  const pool=(x:number,z:number,w:number,d:number,bright=false) => part(haloG,bright?0xff993f:0x140d26,new V(x,0.009,z),w,1,d,undefined,bright?glowM:shadeM)
  const sides=[-1,1]
  function lantern(x:number,y:number,z:number,r:number) {
    part(globeG,hot,new V(x,y,z),r,r*1.41,r,undefined,lanternPaper)
    for(const side of sides) {
      rod(ink,x,y+side*r*1.33,z,r*0.54,r*0.19)
      rod(brass,x,y+side*r*1.22,z,r*0.55,r*0.08)
      rod(lamp,x,y+side*r*0.63,z,r*0.917,r*0.048)
    }
    rod(lamp,x,y,z,r*1.014,r*0.065)
    rod(red,x,y-r*1.86,z,0.035,r*0.85)
    jewel(brass,x,y-r*1.56,z,0.072)
  }
  // Curved hip roofs. The ridge shortens as the long lower edges lift at each corner.
  const panels:number[]=[]
  function facet(a:P,b:P,c:P) {
    for(const p of [a,b,c]) panels.push(...p.clone().applyMatrix4(frame).toArray())
  }
  function roof(y:number,w:number,d:number,h:number,slender=false) {
    const bend = Math.min(d*0.105,h*0.57), n=Math.ceil(w*1.28)
    const edge=(u:number,t:number,s:number) => new V(
      (w-Math.min(d*0.69,w*0.65)*t)*u/2,
      y+h*(0.32*t+0.68*t*t)+bend*(u**4)*(1-t)**2, s*d*0.5*(1-t))
    for(const s of sides) {
      for(let k=0;k<5;k++){
        const t=k/5, next=(k+1)/5
        for(let i=0;i<n;i++){
          const u=2*i/n-1,v=2*(i+1)/n-1
          const a=edge(u,t,s), b=edge(v,t,s), c=edge(v,next,s), e=edge(u,next,s)
          facet(a,b,c);facet(c,e,a)
          if(k===0){
            line(ink,a,b,0.18,0.19)
            a.y-=0.108; b.y-=0.108
            line(slender?brass:bronze,a,b,0.066,0.13)
            a.y-=0.067; b.y-=0.067
            if(!slender) line(glass,a,b,0.026,0.065)
          }
        }
        const a=edge(s,t,1),b=edge(s,t,-1),c=edge(s,next,-1),e=edge(s,next,1)
        facet(a,b,c);facet(c,e,a)
        line(tile,a,e,0.14);line(tile,b,c,0.14)
        if(k===0) line(ink,a,b,0.18)
      }
    }
    const length=w-Math.min(d*0.69,w*0.65)
    box(ink,0,y+h,0,length+0.54,0.22,0.26)
    box(brass,0,y+h+0.11,0,length+0.69,0.049,0.17)
    for(const s of sides) jewel(brass,s*(length/2+0.24),y+h+0.16,0,0.128,0.26)
    box(wood,0,y-0.17,0,w*0.8,0.22,d*0.72)
    for(let i=-Math.floor(w*0.54);i<=Math.floor(w*0.54);i++) box(deep,i*0.84,y-0.175+0.68*bend*(1.68*i/w)**4,0,0.11,0.13,d*0.98)
  }
  function lattice(x:number,y:number,z:number,w:number,h:number,fine=false) {
    part(paneG,fine?hot:lamp,new V(x,y,z),w,h,0.065,undefined,paper)
    for(const s of sides){
      box(wood,x+s*w*0.5,y,z+0.052,0.106,h+0.12,0.092)
      box(wood,x,y+s*h*0.5,z+0.052,w,0.115,0.092)
      box(bronze,x,y+s*h*0.355,z+0.056,w,0.042,0.07)
    }
    box(wood,x,y,z+0.052,0.063,h,0.07)
    if(fine) {
      for(const s of sides) for(const k of sides) {
        line(bronze,new V(x+s*w*0.48,y,z+0.057),new V(x,y+k*h*0.35,z+0.057),0.051)
        line(wood,new V(x+s*w*0.25,y+k*h*0.355,z+0.056),new V(x+s*w*0.25,y+k*h*0.49,z+0.056),0.035)
      }
    } else for(const s of sides) box(wood,x+s*w*0.27,y,z+0.05,0.036,h,0.075)
  }
  function post(x:number,z:number,h:number,c=red,r=0.39) {
    pool(x,z,1.65,1.62)
    rod(c,x,h/2,z,r,h)
    rod(ink,x,0.54,z,r*1.045,1.08)
    rod(bronze,x,0.13,z,r*1.36,0.26)
    for(const y of [0.31,0.94,1.08,h-1.22,h-0.6]) rod(brass,x,y,z,r*1.09,0.058)
    for(const s of sides) jewel(brass,x,0.67,z+s*r*1.04,0.106,0.167,0.04)
    box(deep,x,h-0.31,z,r*3,0.34,r*3)
    box(brass,x,h-0.14,z,r*3.38,0.086,r*3.38)
    box(wood,x,h,z,r*3.8,0.21,r*3.8)
  }
  // Lighting fixtures stay independent of the Blender structural meshes.
  for(const side of sides)for(const z of [13.45,20.25,27.32]){
    const x=side*2.41;
    box(wood,x,1.28,z,.10,2.56,.11)
    box(deep,x-side*.19,2.51,z,.70,.086,.11)
    line(wood,new V(x,2.04,z),new V(x-side*.21,2.51,z),.049)
    lantern(x-side*.37,2.13,z,.176)
    rod(beam,x-side*.37,2.38,z,.018,.23)
    pool(side*1.78,z,1.21,1.79,true)
  }
  // Landing at the south bank is a visible end point rather than a floating cutoff.
  for(const side of sides){
    const x=side*3.9;
    box(wood,x,.48,36.9,1.59,.084,.41)
    for(const z of [36.9])for(const s of sides)box(ink,x+s*.59,.226,z,.127,.452,.31)
    rod(beam,x,1.13,38.02,.048,2.26)
    lantern(x,2.22,38.02,.156)
  }
  // Low warm markers on the inland side make the bridge connection readable at walking height.
  for(const side of sides){
    const x=side*3.45,z=33.35;
    box(ink,x,.19,z,.45,.38,.45)
    box(wood,x,.454,z,.37,.16,.37)
    box(hot,x,.762,z,.247,.455,.247)
    box(ink,x,1.04,z,.439,.112,.439)
    for(const t of sides)for(const u of sides)box(beam,x+t*.142,.756,z+u*.142,.025,.48,.025)
    pool(x,z,1.8,2.0,true)
  }
  // Court with flanking stone paths and paving bands.
  box(ink,0,-1.11,-12,37.5,2.02,44)
  for(const s of sides){
    for(const x of [3.67,10.81]) {
      box(tile,s*x,.034,-12,0.21,0.007,44)
      box(brass,s*x,.040,-12,0.032,0.004,44)
      for(let i=0;i<20;i++) jewel(i%2 ? brass : glass,s*x,.043,8.9-i*2.2,0.144,0.008,0.254)
    }
  }
  // The outer gate is crowned by a shallow double-wing profile.
  at(0,0,8,0,()=>scaled(size.gate.xScale,size.gate.yScale,size.gate.zScale,()=>{
    for(const s of sides) {
      post(s*4.95,0,6.65)
      box(red,s*4.95,5.33,0,1.04,0.52,0.92)
      for(const t of sides) {
        line(deep,new V(s*4.95,5.61,0),new V(s*4.95+t*1.38,6.74,0),0.22,0.37)
        box(brass,s*4.95,5.34,t*0.47,0.65,0.31,0.048)
        jewel(ink,s*4.95,5.34,t*0.51,0.139,0.136,0.041)
      }
      lantern(s*6.14,4.02,0,0.298)
      rod(brass,s*6.14,4.43,0,0.043,0.52)
    }
    box(red,0,5.32,0,13.68,0.41,0.45)
    box(deep,0,5.12,0,13.76,0.062,0.47)
    box(red,0,6.73,0,14.1,0.43,0.67)
    for(let i=-12;i<12;i++) {
      const p=(k:number,y:number) => new V(k*0.67,y+0.74*(k/12)**4,0)
      for(const [c,y,w,d] of [[red,6.94,0.29,0.91],[brass,7.107,0.064,1.03],[ink,7.33,0.4,1.23],[tile,7.56,0.092,1.36]])
        line(c,p(i,y),p(i+1,y),w,d)
    }
    box(beam,0,6.02,0,.74,1.13,.31)
    for(const k of sides){
      box(bronze,k*.37,6.02,.138,.045,1.15,.064)
      box(bronze,0,6.02+k*.565,.138,.76,.04,.064)
      rod(brass,k*.31,6.02,.17,.035,.035)
    }
  }))
  // Glazed gallery on twin rows of columns.
  at(0,0,0,0,()=>scaled(.796,.80,.94,()=>{
    for(const s of sides) for(const t of sides) post(s*5.2,1.25*t,5.31)
    box(deep,0,5.53,0,14.44,0.59,4.89)
    box(ink,0,5.89,0,15,0.2,5.24)
    box(wood,0,6.92,0,12.9,2.2,3.65)
    for(const s of sides) at(0,0,0,s>0?0:PI,()=>{
      box(brass,0,5.69,2.451,14.43,0.048,0.035)
      for(let i=-4;i<=4;i++) lattice(i*1.39,6.97,1.895,1.29,1.65,true)
      for(const t of sides){
        line(red,new V(t*5.2,4.15,1.25),new V(t*3.6,5.42,1.25),0.32,0.41)
        lantern(t*6.5,4.55,2.06,0.38)
        rod(wood,t*6.5,5.04,2.06,0.04,0.52)
      }
      for(let i=-10;i<=10;i++) box(red,i*0.665,6.35,2.47,0.08,0.8,0.086)
      box(red,0,6.73,2.47,14.12,0.11,0.133)
    })
    for(let i=-6;i<=6;i++) box(wood,i,5.17,0,0.15,0.18,4.86)
    roof(8.24,16.33,6.1,2.34)
    pool(0,0,9.5,4.95)
  }))
  // Inner gateway: two open gables with hanging pendants and a low, bridged lintel.
  at(0,0,-8,0,()=>scaled(size.innerGate.xScale,size.innerGate.yScale,size.innerGate.zScale,()=>{
    for(const s of sides) {
      post(s*5.5,0,5.25,0x19767b,0.44)
      at(s*5.5,0,0,0,()=>{
        box(deep,0,5.99,0,2.34,1.6,1.57)
        for(const t of sides) at(0,0,0,t>0?0:PI,()=>lattice(0,6.12,0.81,1.62,1.07,true))
        roof(6.99,4.64,3.34,1.35,true)
        jewel(brass,0,8.74,0,0.137,0.456)
      })
      rod(brass,s*3.54,4.42,0,0.035,0.6)
      lantern(s*3.54,3.88,0,0.29)
    }
    box(ink,0,4.83,0,14.47,0.42,0.65)
    box(glass,0,4.68,0,14.57,0.036,0.712)
    box(red,0,5.19,0,13.87,0.33,0.93)
    box(brass,0,5.39,0,13.77,0.065,1.02)
    for(let i=-6;i<=6;i++) box(tile,0.588*i,5.85,0,0.071,0.9,0.21)
    box(ink,0,6.27,0,8.89,0.158,0.38)
  }))
  // Shop fronts and narrow side passages between the street and waterside gardens.
  function house(w:number,upper:boolean,c:number) {
    const height = upper ? 6.55 : 3.53
    box(c,0,height/2,-2,w,height,4)
    box(ink,0,0.22,0.37,w+0.17,0.45,0.95)
    box(wood,0,0.48,0.42,w+0.22,0.09,0.89)
    for(const s of sides){
      box(wood,s*(w/2-0.149),height/2,0.06,0.28,height,0.24)
      box(wood,s*(w/2-0.149),1.8,1.38,0.18,3.6,0.18)
      lantern(s*(w/2-0.75),2.53,1.22,0.252)
      rod(wood,s*(w/2-0.75),3.04,1.22,0.031,0.37)
      pool(s*(w/2-0.75),1.5,1.8,2,true)
    }
    box(wood,0,3.16,1.39,w,0.25,0.26)
    // Look back from an alley to a pair of smaller shuttered windows.
    for(const side of sides) at(side*w/2,0,-2,side*PI/2,()=>{
      for(const y of upper?[1.88,5.03]:[1.88]) {
        box(wood,0,y-1.28,0,4.05,0.17,0.12)
        box(wood,0,y+1.23,0,4.05,0.17,0.12)
        for(const t of sides) {
          box(beam,t*1.66,y,0,0.14,2.61,0.11)
          lattice(t*0.745,y,0.043,1.23,1.93)
        }
      }
    })
    for(let i=-2;i<=2;i++) {
      const x=i*w*0.122
      const shade=c===0x295365?deep:0x185266
      box(shade,x,2.68,1.355,w*0.119,0.9,0.05)
      box(brass,x,2.29,1.355,w*0.119,0.025,0.066)
      jewel(brass,x,2.655,1.385,0.094,0.14,0.023)
    }
    for(let i=-1;i<=1;i++) lattice(i*w*0.295,1.68,0.092,w*0.266,2.06,i!==0)
    if(upper) {
      box(wood,0,3.72,0.18,w,0.32,0.51)
      for(let i=-1;i<=1;i++) lattice(i*w*0.302,5.09,0.095,w*0.26,1.87,i===0)
      at(0,0,0.72,0,()=>roof(3.58,w+0.6,2.73,0.74,true))
    }
    at(0,0,-1.17,0,()=>roof(height+0.19,w+1.44,upper?5.56:6.38,1.42))
    pool(0,0.4,w*0.8,2.64)
  }
  function garden(x:number,z:number,scale:number,autumn:boolean) {
    at(x,0,z,rand()*PI,()=>{
      const foliage=autumn ? [maple,0xa36938,0x7f4735,0xb9734b] : [pine,0x4f6a4b,0x304a40,0x586f53]
      const mass=(c:number,x:number,y:number,z:number,r:number,h:number,d:number) =>
        part(moundG,c,new V(x,y,z),r,h,d,new THREE.Quaternion().setFromEuler(new THREE.Euler(rand()*0.41,rand()*PI,rand()*0.31)))
      const h=scale
      mass(0x385154,0,0.13,0,1.69*h,0.33,1.7*h)
      const joint=new V(0.35*h,1.6*h,0)
      line(beam,new V(0,0,0),joint,0.33*h)
      line(beam,joint,new V(-0.3*h,3.9*h,0),0.21*h)
      for(let i=0;i<7;i++) {
        const a=i*2.39, l=(1.63-0.23*i)*h, y=(2.19+0.35*i)*h
        const tip=new V(Math.sin(a)*l,y,Math.cos(a)*l)
        line(beam,joint.clone().lerp(new V(-0.3*h,3.9*h,0),i/7),tip,0.145*h)
        for(let j=0;j<4;j++){
          const v=j*PI/2
          const cx=tip.x+0.61*h*Math.cos(v),cy=tip.y+h*rand()*.39,cz=tip.z+h*.58*Math.sin(v)
          const c=foliage[Math.floor(rand()*4)]
          const q=()=>new THREE.Quaternion().setFromEuler(new THREE.Euler(rand()*1.9,rand()*6.28,rand()*2.5))
          part(leafCluster,c,new V(cx,cy,cz),h*.425,h*(autumn?.32:.22),h*.36,q(),foliageMat)
          for(let k=0;k<15;k++){
            const d=k*2.399, rr= (.29+rand()*.47)*h
            part(leafG,foliage[Math.floor(rand()*4)],new V(cx+Math.cos(d)*rr,cy+(rand()-.43)*h*.66,cz+Math.sin(d)*rr),h*(.121+rand()*.18),h*(.07+rand()*.15),h*(.105+rand()*.17),q(),foliageMat)
          }
        }
      }
      for(let i=0;i<10;i++) {
        const a=i*PI/5
        mass(i%3 ? pine : 0x505366,1.12*h*Math.sin(a),0.33,1.07*h*Math.cos(a),0.49*h,0.35+rand()*0.64,0.58*h)
      }
      pool(0,0,2.6*h,2.6*h)
    })
  }
  function shojiLamp(x:number,z:number) {
    box(ink,x,0.156,z,0.79,0.312,0.79)
    box(wood,x,0.41,z,0.64,0.215,0.64)
    box(hot,x,0.893,z,0.522,0.76,0.522)
    for(const a of sides) for(const b of sides) box(wood,x+a*0.257,0.893,z+b*0.257,0.069,0.767,0.069)
    box(brass,x,1.28,z,0.66,0.079,0.66)
    box(ink,x,1.369,z,0.824,0.116,0.824)
    jewel(brass,x,1.481,z,0.077,0.112)
    pool(x,z,2.52,2.52,true)
  }
  for(const s of sides) {
    const angle=-s*PI/2
    at(13.66*s,0,4.85,angle,()=>house(6.9,s<0,0x923938))
    at(13.77*s,0,-4.75,angle,()=>house(7.61,s>0,0x295365))
    at(14.27*s,0,-19.85,angle,()=>house(8.64,true,0x903834))
    at(14.27*s,0,-29.42,angle,()=>house(7.23,false,0x2c5c68))
    for(const z of [0,-14.9,9]) garden(13.39*s,z,z===0?0.78:z<0?.82:1.18,s*z<0 || z===9)
    garden(8.83*s,-28.02,s<0?1.48:1.14,s<0)
    garden(12*s,-30.92,1.4,s>0)
    for(const z of [-24.8,-13.92,-10.5,-0.18,8.88]) shojiLamp(11.51*s,z)
    shojiLamp(4.08*s,-25.19)
    // Small wind-blown drifts under the maple crowns.
    for(let i=0;i<145;i++){
      const x=s*(11.71-rand()**2*4.9), z=(s>0?-12.64:7.44)+(rand()-0.5)*6.78
      jewel(i%2?maple:0xffb26a,x,0.017,z,0.032+rand()*0.07,0.012,0.026+rand()*0.065)
    }
  }
  // A framed amber screen on a raised deck closes the last vista.
  at(0,0,-29.49,0,()=>{
    box(ink,0,0.44,0,12.42,0.88,7.53)
    for(let i=0;i<4;i++) box(i%2?wood:bronze,0,0.088*(i+1),4.98-0.359*i,5.16,0.176*(i+1),0.414)
    box(wood,0,0.914,0,12.6,0.19,7.65)
    box(deep,0,3.15,-1,10.82,4.28,2.7)
    for(const t of sides) for(let i=2;i<=3;i++) lattice(t*i*1.45,3.01,0.401,1.31,3.2,i%2===0)
    // Round shoji screen, with a flowering branch composed of inlaid angular pieces.
    box(beam,0,3.09,0.415,4.24,4.11,0.14)
    for(let i=-9;i<=9;i++) box(wood,i*0.216,3.09,0.489,0.057,4.06,0.034)
    const disc = new THREE.CircleGeometry(1,56)
    part(disc,brass,new V(0,3.04,0.52),1.95,1.95,1)
    part(disc,ink,new V(0,3.04,0.535),1.911,1.911,1)
    part(disc,hot,new V(0,3.04,0.55),1.8,1.8,1)
    part(disc,lamp,new V(0.83,3.64,0.564),0.538,0.538,1)
    for(let i=-6;i<=6;i++) {
      const x=0.278*i,h=2*Math.sqrt(1.8**2-x*x)
      box(bronze,x,3.04,0.576,0.017,h,0.018)
    }
    const twig=(x:number,y:number,u:number,v:number,r:number) => line(beam,new V(x,y,0.61),new V(u,v,0.61),r,0.036)
    twig(-1.34,1.8,-1.04,2.49,0.141)
    twig(-1.04,2.49,-0.53,2.95,0.119)
    twig(-0.53,2.95,0.02,3.98,0.083)
    twig(-0.53,2.95,0.38,3.11,0.076)
    twig(0.38,3.11,1.12,2.91,0.048)
    twig(0.38,3.11,0.62,3.37,0.033)
    twig(0.02,3.98,0.41,4.31,0.043)
    twig(-1.04,2.49,-1.27,3.25,0.062)
    twig(-1.27,3.25,-1.05,3.83,0.045)
    twig(-0.06,3.85,-0.54,4.24,0.04)
    for(const [x,y] of [[1.12,2.91],[0.41,4.31],[-0.54,4.24],[-1.05,3.83],[-0.05,3.84],[0.62,3.37],[-0.51,2.99],[-1.27,3.26]]) {
      for(let i=0;i<6;i++) jewel(i%2?red:maple,x+Math.sin(i*PI/3)*0.112,y+Math.cos(i*PI/3)*0.111,0.647,0.128,0.091,0.033)
      jewel(brass,x,y,0.694,0.078,0.081,0.02)
    }
    for(const s of sides) for(const x of [3.21,5.48]) {
      post(s*x,2.91,5.13,red,0.26)
      lantern(s*(x-0.31),4.08,3.27,0.317)
      rod(brass,s*(x-0.31),4.77,3.27,0.04,0.47)
    }
    box(red,0,5.08,2.9,12.5,0.32,0.4)
    roof(5.6,15.6,8.65,2.63)
    box(wood,0,8.17,0,6.92,3.29,3.81)
    for(let i=-2;i<=2;i++) lattice(i*1.236,8.74,1.952,1.12,1.23,true)
    roof(9.99,10.52,6.08,2.42)
    jewel(brass,0,13.18,0,0.204,0.903)
    pool(0,4.4,4.17,3.66,true)
  })
  // Real-size objects anchor the eye when the player leaves the bridge: a 44 cm bench and a 2.12 m street lamp.
  for(const [x,z,d] of [[-5.38,-6.75,.21],[6.42,-18.7,-.18],[-4.7,5.4,0]]){
    at(x,0,z,d,()=>{
      box(wood,0,.44,0,1.48,.075,.4)
      for(const u of [-.54,.54])box(ink,u,.205,0,.117,.41,.31)
      for(const u of [-.52,.52])box(wood,u,.66,-.185,.061,.57,.061)
      box(wood,0,.84,-.187,1.49,.19,.068)
      rod(ink,1.2,.99,.25,.044,1.98)
      lantern(1.2,2.12,.25,.142)
    })
  }
  // An independently designed, off-axis tea island with a dry boardwalk connection.
  at(-26.8,-.31,-12.9,0,()=>{
    box(0x23354a,0,-.46,0,12.2,1.18,9.35)
    box(0x465468,0,.12,0,12.6,.22,9.72)
    box(wood,0,.31,0,11.96,.27,8.95)
    for(let i=-6;i<=6;i++){
      box(i%2?0x814e48:0x724642,i*.84,.48,2.6,.812,.085,3.5)
    }
    at(-.75,.43,-.85,0,()=>house(8.2,true,0x365261))
    for(let i=0;i<5;i++){
      const x=-4.15+i*.65;
      box(ink,x,.80,3.83,.31,.73,.32)
      box(hot,x,1.175,3.83,.23,.28,.23)
      jewel(wood,x,1.406,3.83,.236,.12)
    }
    for(const [x,z,k] of [[4.45,-2.1,1.05],[3.42,2.31,.69],[-4.82,-1.2,.69]]) at(x,.45,z,0,()=>garden(0,0,k,true))
  })
  // One low corner light shows the tea-house turn without obstructing its walking line.
  shojiLamp(-22.86,-10.72)
  // Lantern at the eastern handrail; the rail and landing come from the Blender asset.
  shojiLamp(17.69,-13.11)
  // Low rock islets and a sightline beacon, not a navigable destination.
  at(27.7,-.8,-20.2,-.24,()=>{
    part(moundG,0x36455b,new V(0,.04,0),4.95,.93,3.63)
    part(moundG,0x424e58,new V(-3.16,.36,1.93),1.8,.76,1.96)
    part(moundG,0x354952,new V(2.74,.19,1.29),2.51,.54,1.17)
    box(ink,0,.62,0,3.2,.83,3.05)
    box(wood,0,1.34,0,2.14,1.1,1.86)
    for(const s of sides){
      for(const u of sides) rod(red,s*.84,2.06,u*.7,.102,2.12)
      at(0,0,0,s===1?0:PI,()=>lattice(0,2.34,.91,1.23,1.15,false))
    }
    roof(3.21,4.84,4.26,1.65,true)
    jewel(brass,0,5.06,0,.123,.285)
    at(-2.58,.61,.89,0,()=>garden(0,0,.49,false))
  })
  for(const [x,z,d] of [[22.5,-18.2,1.4],[21.3,-14.9,.8],[30.2,-14.2,1.2],[32.8,-23.5,1],[24.9,-31,2.1]]){
    part(moundG,0x394858,new V(x,-1.18,z),d,.52,d*.71)
  }
  // The canal currents are marked with small, unbranded floating lights.
  for(const [x,z] of [[-9,20],[-13.1,15.3],[-18.5,15.8],[-17.6,11.2],[-28.7,17.1],[-31.3,9.8],[-33.4,5.6]]){
    at(x,-1.22,z,.31,()=>{
      box(0x41334c,0,.01,0,.61,.16,.9)
      box(0xffac58,0,.19,0,.25,.25,.42)
      box(0x813548,0,.34,0,.35,.045,.48)
    })
  }
  // Individual warm floating lamps and faint cool mooring lights, not an official set dressing.
  const coolBeacon=new THREE.MeshBasicMaterial({color:0xa5e7ff});
  for(let i=0;i<48;i++){
    const side=i%2===0?-1:1;
    const x=side*(5.0+Math.pow(rand(),1.08)*23.1);
    const z=13.1+rand()*24.6;
    const y=-1.28+(rand()-.5)*.037;
    const c= i%7===0?0x64a4b7:lamp;
    const litWindow= c===lamp?lanternPaper:coolBeacon;
    at(x,y,z,(rand()-.5)*.51,()=>{
      box(0x3a3336,0,.028,0,.29,.067,.345)
      box(wood,0,.099,0,.216,.076,.217)
      if(c===lamp)part(boxG,hot,new V(0,.228,0),.16,.183,.15,undefined,litWindow)
      else part(boxG,0xffffff,new V(0,.23,0),.16,.183,.15,undefined,litWindow)
      for(const u of sides)for(const v of sides)box(beam,u*.088,.235,v*.084,.012,.214,.012)
      box(wood,0,.343,0,.204,.032,.198)
    })
  }
  const roofG = new THREE.BufferGeometry()
  roofG.setAttribute('position',new THREE.Float32BufferAttribute(panels,3))
  roofG.computeVertexNormals()
  const roofs = new THREE.Mesh(roofG,agedSurface(new THREE.MeshStandardMaterial({color:tile,roughness:0.71,side:THREE.DoubleSide}),'roof',detail))
  roofs.castShadow=true;roofs.receiveShadow=true
  roofs.name = 'Swept roofs'
  scene.add(roofs)
  for(const [g,materials] of batches) for(const [m,list] of materials) {
    const mesh=new THREE.InstancedMesh(g,m,list.length)
    mesh.name = g.type+' × '+list.length
    for(let i=0;i<list.length;i++) {
      mesh.setMatrixAt(i,list[i][0])
      mesh.setColorAt(i,new THREE.Color(list[i][1]))
    }
    if(m===matte||m===foliageMat){mesh.castShadow=true;mesh.receiveShadow=true}
    if(m===glowM) mesh.renderOrder=2
    if(m===shadeM) mesh.renderOrder=1
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  return scene
}
