import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Mesh,MeshStandardMaterial} from 'three';
import {buildWorld as buildBackdrop} from './original';
import {agedSurface} from './surfaces';
import asset from '../assets/walkways.glb?url';
export async function buildWorld(detail:{value:number}){
 const world=buildBackdrop(detail);
 const file=await new GLTFLoader().loadAsync(asset);
 const seen=new Set<MeshStandardMaterial>();
 file.scene.name='Walkable structures (Blender, metre units)';
 file.scene.traverse(node=>{
   if(node instanceof Mesh){
     node.castShadow=true;node.receiveShadow=true;
     for(const m of Array.isArray(node.material)?node.material:[node.material]){
       if(m instanceof MeshStandardMaterial&&!seen.has(m)){
          seen.add(m);
          if(!m.name.includes('fastener'))agedSurface(m,'structure',detail);
       }
     }
   }
 });
 world.add(file.scene);
 return world;
}
