import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dictionary,locales} from '../src/i18n/text';
import {zones,places,guide,walkable,closest} from '../src/world/manifest';
import {travel} from '../src/controls/input';
test('locales have complete, nonempty parallel keys',()=>{
 const keys=Object.keys(dictionary['ja-JP']).sort();
 for(const lang of locales){assert.deepEqual(Object.keys(dictionary[lang]).sort(),keys);assert.ok(Object.values(dictionary[lang]).every(value=>value.trim()));}
});
test('manifest ids are unique; destinations are walkable and ordered',()=>{
 assert.equal(new Set(zones.map(z=>z.id)).size,zones.length);
 assert.equal(new Set(places.map(p=>p.id)).size,places.length);
 for(const [i,p] of places.entries()){assert.ok(walkable(p));assert.equal(closest(p.x,p.z).id,p.id);if(i && i<4)assert.ok(p.z<places[i-1].z);}
 for(let z=-5;z<=27;z+=.12)assert.ok(walkable({x:0,z}));
});
test('walk axes allow the bridge but reject falling off its edges',()=>{
 assert.deepEqual(travel({x:1.98,z:23},.2,-.1),{x:1.98,z:22.9});
 assert.deepEqual(travel({x:0,z:38.45},0,.1),{x:0,z:38.45});
 assert.ok(walkable({x:0,z:37}));
});

test('every guide segment stays on traversable ground including the connected island',()=>{
 for(let i=1;i<guide.length;i++){
   const a=guide[i-1],b=guide[i];
   for(let j=0;j<=100;j++){const t=j/100;assert.ok(walkable({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}),`segment ${i} at ${t}`);}
 }
 assert.ok(!walkable({x:-25,z:14}));
});

test('physical design: measured bridge clear width, eye height, and collision margin',async()=>{
 const {bridgeClearWidth,bridgeWalkHalf,size}=await import('../src/world/dimensions');
 assert.ok(Math.abs(bridgeClearWidth-4.302)<1e-9);
 assert.equal(size.eye,1.65);
 assert.ok(walkable({x:bridgeWalkHalf-.01,z:22}));
 assert.ok(!walkable({x:2.12,z:22}));
 assert.ok(!walkable({x:3.13,z:8}));
});

test('both ends of the main and western bridges are joined to land without an invisible seam',()=>{
 const step=(x1:number,z1:number,x2:number,z2:number)=>{
  for(let i=0;i<=220;i++){const t=i/220;assert.ok(walkable({x:x1+(x2-x1)*t,z:z1+(z2-z1)*t}),`seam sample ${i}`);}
 };
 step(0,37,0,3);
 step(-2,-12.35,-21.25,-12.35);
 step(-21.25,-12.35,-21.25,-8.7);
 step(-21.25,-8.7,-27,-8.7);
 assert.ok(!walkable({x:2.9,z:18}));
 assert.ok(!walkable({x:-30.2,z:-8.7}));
});

test('walk between actual roof-gate columns and in both lanes of the enlarged tea approach',()=>{
 assert.ok(walkable({x:4.12,z:0}));
 assert.ok(!walkable({x:4.12,z:1.175}));
 assert.ok(!walkable({x:-4.12,z:-1.175}));
 for(const x of [-21.96,-21.10])for(let z=-12.30;z<=-8.1;z+=.04)assert.ok(walkable({x,z}));
 for(const z of [-9.21,-8.01])for(let x=-28.9;x<=-21.1;x+=.04)assert.ok(walkable({x,z}));
 assert.equal(places[0].z,36.8);
});

test('moon island path crosses the bridge into the pavilion but not into pillars or water',async()=>{
 const {moonOpen,moonPlaces,moonGuide,moonStep,moonFloor}=await import('../src/world/moon-walk');
 for(const place of moonPlaces)assert.ok(moonOpen(place),place.id);
 for(let i=1;i<moonGuide.length;i++){
   const a=moonGuide[i-1],b=moonGuide[i];
   for(let j=0;j<=145;j++){const t=j/145;assert.ok(moonOpen({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}),`moon segment ${i}, ${t}`);}
 }
 assert.equal(moonFloor(0,-3.5),.22);
 assert.equal(moonFloor(0,5),0);
 assert.ok(!moonOpen({x:-4,z:5}));
 assert.ok(!moonOpen({x:3.1,z:-1.8}));
 assert.deepEqual(moonStep({x:1.75,z:22},.1,-.16),{x:1.75,z:21.84});
 assert.ok(!moonOpen({x:0,z:34.8}));
});

test('exhibition routes stay inside the tea house, sunset pier and submerged arcade',async()=>{
 const {exhibitMetadata,exhibitRoute,exhibitOpen}=await import('../src/world/exhibits');
 for(const name of ['tea','depth','dusk'] as const){
   const places=exhibitMetadata[name].places;
   for(const p of places)assert.ok(exhibitOpen(name,p.x,p.z),p.id);
   const route=exhibitRoute(name);
   for(let i=1;i<route.length;i++){
     const a=route[i-1],b=route[i];
     for(let j=0;j<=80;j++){const t=j/80;assert.ok(exhibitOpen(name,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t),name+' segment '+i);}
   }
 }
 assert.equal(exhibitOpen('tea',0,0),false);
 assert.equal(exhibitOpen('depth',2.75,3),false);
 assert.equal(exhibitOpen('dusk',0,6),false);
});

test('analog circle has radial deadzone, gradual speed, and bounded diagonal motion',async()=>{
 const {radialStick,combineAxes}=await import('../src/controls/analog');
 assert.equal(radialStick(2,-1,34).x,0);
 const half=radialStick(0,-17,34);assert.ok(half.y<-.38&&half.y>-.5);
 const diagonal=radialStick(90,-90,34);
 assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-8);
 assert.ok(Math.abs(Math.hypot(diagonal.knobX,diagonal.knobY)-34)<1e-8);
 const merged=combineAxes(1,1,diagonal);
 assert.ok(Math.abs(Math.hypot(merged.forward,merged.strafe)-1)<1e-8);
 assert.deepEqual(combineAxes(0,1,{x:0,y:1}),{strafe:0,forward:0});
});

test('garden gallery turns on connected ground and cannot shortcut across the canal',async()=>{
 const {exhibitRoute,exhibitOpen}=await import('../src/world/exhibits');
 const route=exhibitRoute('garden');
 for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i];
   for(let j=0;j<=120;j++){const t=j/120;assert.ok(exhibitOpen('garden',a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t));}
 }
 assert.ok(!exhibitOpen('garden',0,0));
 assert.ok(!exhibitOpen('garden',-3,6));
 assert.ok(!exhibitOpen('depth',2.18,-1.2));
});
