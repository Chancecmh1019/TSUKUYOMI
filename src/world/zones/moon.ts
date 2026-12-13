import * as T from 'three';
import glb from '../assets/moon.glb?url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {agedSurface} from './surfaces';
export async function buildMoon(detail:{value:number}){
 const asset=await new GLTFLoader().loadAsync(glb);
 const materials=new Set<T.Material>();
 asset.scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   o.receiveShadow=true;
   o.castShadow=/roof|torii|pavilion|columns/i.test(o.name);
   for(const mat of ([] as T.Material[]).concat(o.material)){
      if(materials.has(mat))continue;materials.add(mat);
      if(mat instanceof T.MeshStandardMaterial&&/^(Wood|Stone)/.test(mat.name))agedSurface(mat,'structure',detail);
   }
 });
 return asset.scene;
}
