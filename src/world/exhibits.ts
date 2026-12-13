import type {Place,Point,RoutePoint} from './manifest';
export type Exhibit='moon'|'waterfront'|'tea'|'dusk'|'depth'|'garden';
export const exhibitNames=['moon','waterfront','tea','dusk','depth','garden'] as const;
export function exhibitSelection():Exhibit {
 const q=new URLSearchParams(location.search),z=q.get('zone'),v=q.get('view');
 if(z&&exhibitNames.includes(z as Exhibit))return z as Exhibit;
 if(v)return v.startsWith('moon')?'moon':v.startsWith('teaRoom')?'tea':v.startsWith('dusk')?'dusk':v.startsWith('depth')?'depth':v.startsWith('garden')?'garden':'waterfront';
 return 'moon';
}
export const exhibitMetadata={
 garden:{map:'gardenMap',entryView:'gardenArrival',places:[
  {id:'gardenEntry',note:'gardenEntryNote',x:-7,z:18,yaw:-.22},
  {id:'gardenPond',note:'gardenPondNote',x:-7,z:6,yaw:-1.28},
  {id:'gardenTurn',note:'gardenTurnNote',x:-7,z:-5,yaw:-1.57},
  {id:'gardenGallery',note:'gardenGalleryNote',x:5,z:-5,yaw:.04},
  {id:'gardenEnd',note:'gardenEndNote',x:16,z:-5,yaw:-2.65},
 ]},
 tea:{map:'teaMap',entryView:'teaRoomFront',places:[
  {id:'teaEntry',note:'teaEntryNote',x:0,z:4.05},{id:'teaSide',note:'teaSideNote',x:2.52,z:1.2,yaw:.82},{id:'teaWindow',note:'teaWindowNote',x:0,z:-3.85},
 ]},
 dusk:{map:'duskMap',entryView:'duskVista',places:[
  {id:'duskEntry',note:'duskEntryNote',x:0,z:21.7},{id:'duskShore',note:'duskShoreNote',x:3,z:20.3,yaw:.14},
 ]},
 depth:{map:'depthMap',entryView:'depthVista',places:[
  {id:'depthEntry',note:'depthEntryNote',x:0,z:8},{id:'depthColumns',note:'depthColumnsNote',x:0,z:2.9},
  {id:'depthGlow',note:'depthGlowNote',x:0,z:-3.8,yaw:.28},
 ]},
} as const satisfies Record<'tea'|'dusk'|'depth'|'garden',{map:string;entryView:string;places:readonly Place[]}>;
export function exhibitOpen(e:'tea'|'dusk'|'depth'|'garden',x:number,z:number){
 if(e==='garden')return (x>=-8.55&&x<=-5.45&&z>=-6.55&&z<=19.55)||(x>=-8.55&&x<=17.55&&z>=-6.55&&z<=-3.45);
 if(e==='tea')return Math.abs(x)<=3.68&&z>=-4.65&&z<=4.68&&!(Math.abs(x)<=1.29&&z>=-1.45&&z<=1.45);
 if(e==='dusk')return Math.abs(x)<=4.58&&z>=19.16&&z<=26.7;
 return Math.abs(x)<=5.7&&z>=-9.1&&z<=9&&!(Math.hypot(Math.abs(x)-2.75,z-3)<.85||Math.hypot(Math.abs(x)-2.75,z+3)<.85||(Math.abs(Math.abs(x)-2.18)<.58&&(Math.abs(z+1.2)<.48||Math.abs(z+7.75)<.48)));
}
export function exhibitStep(e:'tea'|'dusk'|'depth'|'garden',p:Point,dx:number,dz:number){
 const x=exhibitOpen(e,p.x+dx,p.z)?p.x+dx:p.x;
 return {x,z:exhibitOpen(e,x,p.z+dz)?p.z+dz:p.z};
}

export function exhibitRoute(e:'tea'|'dusk'|'depth'|'garden'):readonly RoutePoint[]{
 const points:readonly Place[]=exhibitMetadata[e].places;
 if(e==='tea')return [points[0],{x:2.6,z:3.6},points[1],{x:2.6,z:-3.8},{...points[2],stop:points[2]}];
 return points.map(stop=>({...stop,stop}));
}
