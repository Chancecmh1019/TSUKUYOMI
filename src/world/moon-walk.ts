import type {Place,Point,RoutePoint} from './manifest';
export const moonPlaces:readonly Place[]=[
 {id:'moonEntry',note:'moonEntryDesc',x:0,z:33.80},
 {id:'moonGate',note:'moonGateDesc',x:0,z:8.40},
 {id:'moonPavilion',note:'moonPavilionDesc',x:0,z:-3.50},
 {id:'moonRim',note:'moonRimDesc',x:7.85,z:-5.90,yaw:.92},
];
export const moonOpen=({x,z}:Point)=>{
 const island=Math.hypot(x,z)<=11.86;
 const bridge=Math.abs(x)<=1.78&&z>=11.5&&z<=34.69;
 if(!island&&!bridge)return false;
 if(Math.abs(x)>=3.27&&Math.abs(x)<=4.73&&z>=2.70&&z<=7.31)return false;
 const u=Math.abs(x),v=Math.abs(z+3.5);
 return !(u>=1.29&&u<=3.57&&v>=1.29&&v<=3.57);
};
export function moonStep(p:Point,dx:number,dz:number){
 const x=moonOpen({x:p.x+dx,z:p.z})?p.x+dx:p.x;
 return {x,z:moonOpen({x,z:p.z+dz})?p.z+dz:p.z};
}
export function moonFloor(x:number,z:number){
 const edge=Math.max(Math.abs(x),Math.abs(z+3.5));
 return .22*Math.min(1,Math.max(0,(3.35-edge)/.42));
}
export const moonGuide: readonly RoutePoint[]=[
 {...moonPlaces[0],stop:moonPlaces[0]}, {...moonPlaces[1],stop:moonPlaces[1]},
 {...moonPlaces[2],stop:moonPlaces[2]},{x:0,z:-7.25},{x:5,z:-7.25},{...moonPlaces[3],stop:moonPlaces[3]},
];
export function moonSelection(){
 const q=new URLSearchParams(location.search);
 if(q.has('zone'))return q.get('zone')==='moon';
 const view=q.get('view');
 if(view)return view.startsWith('moon');
 return true;
}
