import {walkable,type Point} from '../world/manifest';
export const travel = (p:Point, dx:number, dz:number) => {
 const x=walkable({x:p.x+dx,z:p.z})?p.x+dx:p.x;
 return {x,z:walkable({x,z:p.z+dz})?p.z+dz:p.z};
};
export const pressed = new Set<string>();
export const moveKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE']);
