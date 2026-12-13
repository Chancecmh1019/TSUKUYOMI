import * as T from 'three';
export function duskLanding(scene:T.Scene){
 // Integrate the timber viewing deck with the sunset; the inlet's procedural sky,
 // gate, and water still render from their own scene-referred shaders.
 const skyFill=new T.HemisphereLight('#dab2b2','#674046',1.24);
 const warmSun=new T.DirectionalLight('#ffc596',1.55);
 warmSun.position.set(-5,8,-18);
 scene.add(skyFill,warmSun);
 const group=new T.Group();group.name='Sunset inlet viewing deck';
 const wood=new T.MeshStandardMaterial({color:'#57332c',roughness:.73});
 function beam(x:number,y:number,z:number,a:number,b:number,c:number){
   const o=new T.Mesh(new T.BoxGeometry(a,b,c),wood);o.position.set(x,y,z);group.add(o);
 }
 beam(0,1.08,22.925,9.8,.32,8.15);
 for(const x of [-4.75,4.75]){
   beam(x,2.02,22.93,.13,.10,8.1);
   for(let z=19.2;z<27;z+=1.17)beam(x,1.68,z,.15,.84,.15);
 }
 // Front hand rail, recessed below the calibrated wide view; no walking over the water.
 for(let x=-4.6;x<4.8;x+=1.16)beam(x,1.55,18.94,.13,.60,.13);
 beam(0,1.89,18.94,9.67,.09,.11);beam(0,1.86,26.96,9.67,.13,.12);
 scene.add(group);
}
