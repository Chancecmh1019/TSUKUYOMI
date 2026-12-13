import * as T from 'three';
import file from '../assets/tea.glb?url';
import alcove from '../assets/tea-detail.glb?url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {agedSurface} from './surfaces';

export async function buildTea(scene:T.Scene){
 scene.background=new T.Color('#10283f');
 const env=new T.HemisphereLight('#c1d9f5','#70514d',1.12);scene.add(env);
 const b=new T.DirectionalLight('#a3d4fa',1.95);b.position.set(-4,7,-8);scene.add(b);
 for(const [x,y,z,int] of [[-1.65,2.12,.2,25],[1.65,2.12,.2,23],[0,2.4,3.7,13],[0,1.5,-3.3,6]]){
   const l=new T.PointLight(z<-2?'#a7cdff':'#ffad65',int,10,2);l.position.set(x,y,z);scene.add(l);
 }
 const sun=new T.PointLight('#ffb3dc',38,10,2);sun.position.set(.5,3.8,-8);scene.add(sun);
 const loader=new GLTFLoader();
 const [main,detailGlb]=await Promise.all([loader.loadAsync(file),loader.loadAsync(alcove)]);
 const room=main.scene;
 const display=new T.PointLight('#ffc288',5.3,4.1,2);display.position.set(-.9,2.23,4.40);scene.add(display);
 scene.add(detailGlb.scene);
 const detail={value:.55},mats=new Set<T.Material>();
 room.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    for(const m of ([] as T.Material[]).concat(o.material)){
      if(mats.has(m))continue;mats.add(m);
      if(m instanceof T.MeshStandardMaterial&&/wood|stone|cedar/i.test(m.name))agedSurface(m,'structure',detail);
    }
 });
 scene.add(room);
 const water=new T.Mesh(new T.PlaneGeometry(88,88),new T.MeshStandardMaterial({color:'#173b59',roughness:.44,metalness:.36}));
 water.position.set(0,-.8,-23);water.rotation.x=-Math.PI/2;scene.add(water);
 return {};
}
