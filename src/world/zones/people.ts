import * as THREE from 'three';

// Local forward is +Z. For walkers, z is the middle of a quiet, narrow
// promenade; observers face fixed bearings. All measurements are metres.
type Visitor = [x:number,z:number,height:number,bearing:number,range:number,jacket:number,pants:number,accent:number,hair:number,style:number];
const guests:Visitor[]=[
 [-1.19,17.1,1.73,.66,6.7,0x54777c,0x252e43,0xc28154,0x30202a,1],
 [ 1.62,21.1,1.61,2.04,0,0xbd7360,0x35415a,0xf1c88b,0x352536,2],
 [ 1.47,-.5,1.79,2.55,9.3,0x9b856e,0x263442,0x692f31,0x29202d,0],
 [-2.22,4.2,1.62,1.91,0,0xae5466,0x483745,0xddaa68,0x452425,3],
 [-1.18,3.93,1.69,-1.24,0,0x436580,0x323441,0xa87348,0x352027,1],
 [ 6.76,-3.1,1.56,.78,10,0x6e9291,0x373749,0xe7b598,0x302838,2],
 [ 7.65,-3.38,1.72,.78,10,0xc29965,0x393549,0x794542,0x49302a,1],
 [-1.85,-12.3,1.80,3.81,8,0x63648e,0x212636,0xbb9684,0x261d24,0],
 [-7.6,-9,1.66,2.3,13,0xb47051,0x344357,0xe4bd6c,0x35282c,3],
 [2.87,-19.9,1.65,3.42,0,0x729688,0x464051,0x953d37,0x492e25,3],
];

function profile(rows:number[][],sides=10){
 return new THREE.LatheGeometry(rows.map(([r,y])=>new THREE.Vector2(r,y)),sides);
}

// Vertex alpha falloff, no image or canvas needed.
function penumbra(){
 const g=new THREE.RingGeometry(.001,1,20,5);
 g.rotateX(-Math.PI/2);
 const p=g.getAttribute('position'),rgba:number[]=[];
 for(let i=0;i<p.count;i++){
  const radius=Math.hypot(p.getX(i),p.getZ(i));
  rgba.push(1,1,1,(1-radius*radius)**3);
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
 return g;
}

export function buildPeople(){
 const group=new THREE.Group();
 group.name='Evening promenade';
 const fabric=new THREE.MeshStandardMaterial({roughness:.88,metalness:0});
 const contact=new THREE.MeshBasicMaterial({color:0x180f22,vertexColors:true,transparent:true,opacity:.54,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 function batch(name:string,g:THREE.BufferGeometry,capacity:number,m:THREE.Material=fabric){
  const mesh=new THREE.InstancedMesh(g,m,capacity*guests.length);
  mesh.name=name;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.receiveShadow=m===fabric;
  // Bounds include the full paths, not just the poses in the first frame.
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,4),30);
  group.add(mesh);
  return mesh;
 }
 const coat=batch('Tailored outerwear',profile([[0,0],[.99,0],[1,.03],[.85,.43],[.96,.77],[.96,.88],[.74,.95],[.36,1],[0,1]],14),1);
 const limb=batch('Soft tapered sleeves and legs',profile([[0,-.54],[.73,-.52],[.75,-.4],[.92,.12],[1,.38],[.85,.48],[.49,.55],[0,.56]],8),12);
 const accent=batch('Faces, hair, shoes and accessories',new THREE.SphereGeometry(1,9,7),38);
 const shade=batch('Footfall occlusion',penumbra(),3,contact);
 const batches=[coat,limb,accent,shade];
 const base=new THREE.Object3D(),piece=new THREE.Object3D(),matrix=new THREE.Matrix4(),color=new THREE.Color();
 let first=true,elapsed=0,last:number|undefined;
 function put(mesh:THREE.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0){
  piece.position.set(x,y,z);
  piece.rotation.set(rx,0,rz);
  piece.scale.set(w,h,d);
  piece.updateMatrix();
  const i=mesh.count++;
  mesh.setMatrixAt(i,matrix.multiplyMatrices(base.matrix,piece.matrix));
  if(first&&mesh!==shade)mesh.setColorAt(i,color.setHex(c));
 }
 // Taper points down. Both endpoints are in the actor's local frame.
 function seam(c:number,x:number,y:number,z:number,X:number,Y:number,Z:number,w:number,d=w){
  const u=X-x,v=Y-y,k=Z-z;
  put(limb,c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,Math.hypot(u,v,k),d,Math.atan2(k,v),-Math.atan2(u,Math.hypot(k,v)));
 }
 function update(t:number,animate:boolean){
  const dt=last===undefined?0:Math.max(0,t-last);
  last=t;
  if(!animate&&!first)return;
  if(animate)elapsed+=dt;
  for(const b of batches)b.count=0;
  guests.forEach(([x,z,height,angle,range,cloth,trouser,trim,hair,style],i)=>{
   const scale=height/1.70,pace=i===5||i===6?.86:.91+.07*Math.sin(i*2);
   const a=range?angle-elapsed*pace/range:0,s=Math.sin(a),c=Math.cos(a);
   // Slowing and turning at each end avoids jumps or teleporting.
   const yaw=range?Math.atan2(.094*s,-c):angle;
   const speed=range?pace*Math.hypot(c,.094*s):0;
   base.position.set(x+(range?.32*c:0),i<2?.025:.022,z+range*s);
   base.rotation.y=yaw;
   base.scale.setScalar(scale);
   base.updateMatrix();
   const time=elapsed+i*1.83;
   const period=1.24+.06*Math.cos(i);
   const cycle=time/period,phase=cycle*Math.PI*2;
   const bob=speed*.011*(-Math.cos(2*phase))+.002*Math.sin(time*1.8);
   const hip=.886+bob;
   const sway=.012*(range?Math.sin(phase):Math.sin(time*.66));
   const skin=[0xd59a78,0xe2ab87,0xbe825e,0xe6b18d][i%4];
   const width=(style===1||style===0)?.21:.193;
   const hem=style===2?.62:style===0?.74:.825;
   put(coat,cloth,sway,hem+bob,0,width,1.43-hem,.136,.019);
   put(accent,skin,sway,1.438+bob,.018,.06,.10,.061);
   put(accent,style>=2?trim:cloth,sway,1.426+bob,.002,.114,.048,.108,-.08);
   const hx=sway+.009*Math.sin(time*.85);
   put(accent,skin,hx,1.556+bob,.035,.092,.121,.099,-.1);
   put(accent,hair,hx,1.609+bob,.011,.107,.091,.12,.23);
   put(accent,hair,hx,1.562+bob,-.031,.1,.104,.086);
   put(accent,skin,hx,1.537+bob,.129,.012,.019,.013);
   put(accent,0x824940,hx,1.505+bob,.124,.018,.003,.004);
   if(style===2)put(accent,hair,hx,1.452+bob,-.088,.101,.155,.069,.33);
   if(style===3)put(accent,hair,hx,1.61+bob,-.097,.061,.064,.063);
   if(style===1){
    put(accent,0x452e30,sway,1.141+bob,-.154,.164,.229,.086);
    put(accent,trim,sway,1.139+bob,-.17,.156,.218,.096);
    put(accent,0x845337,sway,1.062+bob,-.239,.114,.083,.043);
   }
   put(shade,0,0,.005,0,.48,1,.62);
   for(const sign of [-1,1]){
    put(accent,0x392632,hx+sign*.037,1.557+bob,.127,.013,.004,.004);
    put(accent,hair,hx+sign*.038,1.575+bob,.126,.02,.004,.005,0,sign*-.09);
    put(accent,hair,hx+sign*.08,1.577+bob,.044,.022,style===2?.096:.052,.048,.18);
    if(style===1)seam(0x513937,sway+.114*sign,1.056+bob,.089,sway+.135*sign,1.406+bob,.103,.021,.016);
    const p=(cycle+(sign===1?.5:0))%1;
    const swing=Math.max(0,p*2-1),lift=Math.sin(Math.PI*swing)**2;
    // A linear stance cancels forward travel. Smooth swing follows it
    // with zero world velocity at toe-off and at the next contact.
    const step=period*speed/scale;
    const footZ=range?step*(.25-p+swing*swing*(3-2*swing)):sign*.06;
    const ankle=.086+.078*lift*speed;
    const footX=sign*(range?.091:.119);
    const kneeZ=footZ*.5+.046+.114*lift*speed;
    const kneeY=(hip+ankle)*.5;
    seam(trouser,sign*.087,kneeY,kneeZ,sway+sign*.084,hip,0,.091,.106);
    seam(trouser,footX,ankle-.012,footZ,sign*.087,kneeY,kneeZ,.079,.086);
    put(accent,0x302939,footX,ankle-.026,footZ+.044,.066,.058,.136,.11*lift);
    put(accent,style===1?0xb5a28b:0x211d29,footX,ankle-.064,footZ+.043,.068,.022,.139,.11*lift);
    put(shade,0,footX,.006,footZ+.047,.149,1,.25);
    const arm=range?-footZ*.76:.016*Math.cos(time+.55*sign);
    const elbowX=sway+sign*(width+.048),elbowZ=-.046+arm*.52;
    const wristX=sway+sign*(width+.04),wristZ=.079+arm;
    const wristY=.831+bob+arm*arm*.88;
    seam(cloth,elbowX,1.079+bob,elbowZ,sway+sign*(width-.025),1.349+bob,.006,.08,.087);
    seam(cloth,wristX,wristY,wristZ,elbowX,1.079+bob,elbowZ,.067,.071);
    put(accent,skin,wristX,wristY-.057,wristZ+.025,.037,.074,.043,-.28);
   }
  });
  for(const b of batches)b.instanceMatrix.needsUpdate=true;
  first=false;
 }
 update(0,false);
 last=undefined;
 return {group,update,count:guests.length};
}
