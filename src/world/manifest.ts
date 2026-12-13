import plan from './access-plan.json';
import {size} from './dimensions';
import type { Key } from '../i18n/text';
export type Point = {x:number;z:number};
export type Place = Point & {id:Key; note:Key; yaw?:number};
export const places:readonly Place[]=[
 {id:'start',note:'startDesc',x:0,z:36.8},
 {id:'gate',note:'gateDesc',x:0,z:10.8},
 {id:'temple',note:'templeDesc',x:0,z:3.2},
 {id:'hub',note:'hubDesc',x:0,z:-5},
 {id:'overlook',note:'overlookDesc',x:16.6,z:-12.35,yaw:-1.15},
 {id:'island',note:'islandDesc',x:-26.5,z:-8.56},
 {id:'pavilion',note:'pavilionDesc',x:0,z:-22},
];
export const zones = [{ id:'central-entry',status:'original-study', load:()=>import('./zones/central'), places }] as const;
const contains=(x:number,z:number,r:readonly number[],inflate=0)=>x>=r[0]-inflate&&x<=r[1]+inflate&&z>=r[2]-inflate&&z<=r[3]+inflate;
const floor=(x:number,z:number)=>plan.surfaces.some(p=>contains(x,z,p.rect));
export function walkable({x,z}:Point) {
 const radius=size.navigationPadding;
 if(plan.blockers.some(p=>contains(x,z,p.rect,radius)))return false;
 if(!floor(x,z))return false;
 for(const [dx,dz] of [[radius,0],[-radius,0],[0,radius],[0,-radius],[radius*.7,radius*.7],[-radius*.7,radius*.7],[radius*.7,-radius*.7],[-radius*.7,-radius*.7]])if(!floor(x+dx,z+dz))return false;
 return true;
}
export type RoutePoint = Point & {stop?:Place};
export const guide:readonly RoutePoint[]=[
 ...places.slice(0,4).map(stop=>({...stop,stop})), {x:0,z:-12.35}, {...places[4],stop:places[4]},
 {x:-21.53,z:-12.35}, {x:-21.53,z:-8.56}, {...places[5],stop:places[5]},
 {x:-21.53,z:-8.56}, {x:-21.53,z:-12.35}, {x:0,z:-12.35}, {...places[6],stop:places[6]}
];
export const closest = (x:number,z:number) => places.reduce((a,b) => Math.hypot(a.x-x,a.z-z)<=Math.hypot(b.x-x,b.z-z)?a:b);

export function surfaceAt(x:number,z:number):'wood'|'stone' {
 return plan.surfaces.some(p=>p.kind==='wood'&&contains(x,z,p.rect))?'wood':'stone';
}
