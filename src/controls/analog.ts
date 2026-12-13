export type StickVector={x:number;y:number};
const state:StickVector={x:0,y:0};
export function readStick():Readonly<StickVector>{return state;}
export function setStick(x:number,y:number){state.x=x;state.y=y;}
export function clearStick(){setStick(0,0);}
export function radialStick(dx:number,dy:number,radius:number,deadzone=.135){
 const d=Math.hypot(dx,dy);
 if(!Number.isFinite(d)||d===0||!(radius>0))return {x:0,y:0,knobX:0,knobY:0};
 const unit=Math.min(1,d/radius),gain=Math.max(0,(unit-deadzone)/(1-deadzone));
 return {x:dx/d*gain,y:dy/d*gain,knobX:dx/d*unit*radius,knobY:dy/d*unit*radius};
}
export function combineAxes(strafe:number,forward:number,stick:Readonly<StickVector>=state){
 const x=strafe+stick.x,z=forward-stick.y,len=Math.max(1,Math.hypot(x,z));
 return {strafe:x/len,forward:z/len};
}
