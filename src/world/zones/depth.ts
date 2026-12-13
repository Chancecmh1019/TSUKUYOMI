import * as T from 'three';
export function buildDepth(scene:T.Scene){
 scene.background=new T.Color('#051a31');scene.fog=new T.FogExp2('#0a314b',.038);
 scene.add(new T.HemisphereLight('#abe6ff','#1e2541',1.34));
 const beam=new T.SpotLight('#b3eaff',620,30,1.08,.7,2);
 beam.position.set(-2,4,-6);beam.target.position.set(0,-6,2.4);scene.add(beam,beam.target);
 const coral=new T.PointLight('#b793d7',52,18,2);coral.position.set(-4,-1,-3);scene.add(coral);
 const time={value:0};
 const stone=new T.MeshStandardMaterial({color:'#306475',roughness:.82,metalness:.08});
 stone.onBeforeCompile=(s)=>{
   s.uniforms.exhibitTime=time;
   s.vertexShader='varying vec3 basinWorld;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nbasinWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='varying vec3 basinWorld;uniform float exhibitTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=basinWorld, q=p*vec3(3.0,4.2,3.4);
     float rip=sin(q.x+sin(q.z+exhibitTime*.5)*1.8)+cos(q.z*1.6+cos(q.x*1.5+exhibitTime*.65))+.31*sin(q.y);
     float lichen=.82+.11*sin(q.x*.5+cos(q.y))*sin(q.z+sin(q.y*1.12));
     diffuseColor.rgb=diffuseColor.rgb*lichen + vec3(.14,.49,.67)*pow(clamp(1.-abs(rip),0.,1.),7.)*exp(p.y*.12)*.33;
   `);
 };
 const above=new T.Group();const black=new T.MeshStandardMaterial({color:'#271e37',roughness:.88});
 const threshold=new T.BoxGeometry(2.55,.5,5.7);
 for(const [x,z,a] of [[-4.85,2,.2],[4.58,3,-.13],[-5.37,-3.5,-.16],[5,-4,.09]]){
  const eave=new T.Mesh(threshold,black);eave.position.set(x,-.38,z);eave.rotation.y=a;above.add(eave);
 }
 scene.add(above);
 const stoneFloor=new T.Mesh(new T.PlaneGeometry(120,120),stone);stoneFloor.rotation.x=-Math.PI/2;stoneFloor.position.y=-7.65;scene.add(stoneFloor);
 const shaft=new T.CylinderGeometry(.69,.78,7.6,24,5);
 const plinth=new T.CylinderGeometry(.9,1.04,.55,16);
 for(const z of [-10,-3,3,10])for(const x of [-2.75,2.75]){
   const pillar=new T.Mesh(shaft,stone);pillar.position.set(x,-3.72,z);scene.add(pillar);
   for(const y of [-7.12,-.51]){const collar=new T.Mesh(plinth,stone);collar.position.set(x,y,z);scene.add(collar);}
 }
 const top=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShaderMaterial({
   uniforms:{uTime:time},side:T.DoubleSide,
   vertexShader:`varying vec2 pos; void main(){pos=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uTime;varying vec2 pos;
     float rng(vec2 q){return fract(sin(dot(q,vec2(23.37,41.73)))*43758.48);}
     float soft(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(rng(i),rng(i+vec2(1,0)),f.x),mix(rng(i+vec2(0,1)),rng(i+vec2(1,1)),f.x),f.y);}
     void main(){
     vec2 p=pos;float t=uTime*.26;vec2 twist=vec2(soft(p*.51+t*.3),soft(p*.54+vec2(7.,12.)));p+=2.9*(twist-.5);
     float r1=sin(p.x*1.72+sin(p.y*1.27+t)*1.1+t);
     float r2=sin(p.y*1.52+cos(p.x*1.24-t)*1.7);
     float caustic=pow(1.-clamp(abs(r1+r2),0.,1.),7.);
     float glow=exp(-length((p-vec2(-2.,6.))*vec2(.19,.13)));
     float pool=exp(-length((p-vec2(2.,-3.))*vec2(.14,.21)));
     float cloud=soft(p*.31)*.62+soft(p*.94)*.23+soft(p*2.1)*.15;
     float blot=smoothstep(.25,.78,cloud);
     float edge=1.-.82*smoothstep(2.2,7.1,abs(pos.x+.72));
     vec3 c=vec3(.003,.017,.027)+vec3(.039,.18,.36)*glow+vec3(.13,.13,.29)*pool*.63;
     c*=.26+blot*.61+edge*.26;
     c+=caustic*vec3(.029,.105,.154)*(.14+.86*glow)*blot*edge;
     c+=vec3(.66,1.4,1.87)*smoothstep(.67,.91,glow);
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 }));
 top.rotation.x=-Math.PI/2;top.position.y=.08;scene.add(top);
 const shafts=new T.Group();
 const rayMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;void main(){float x=abs(p.x-.5)*2.;float a=pow(max(0.,1.-x),3.)*sin(p.y*3.14159)*p.y*.17;gl_FragColor=vec4(.17,.58,.86,a);}`
 });
 for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(.84+i*.29,8.6),rayMat);m.position.set(-2+i*.28,-3.89,-6+i*.38);m.rotation.z=(i-2.5)*.152;m.rotation.y=(i%3)*.91;shafts.add(m);}
 scene.add(shafts);
 const waterMetal=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec3 eye, n;
 void main(){
   vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
   n=normalize(normalMatrix*mat3(instanceMatrix)*normal);eye=normalize(-v.xyz);gl_Position=projectionMatrix*v;
 }`,fragmentShader:`
 varying vec3 eye,n;
 void main(){
   float g=max(0.,dot(normalize(eye),normalize(n)));
   float rim=pow(1.-g,2.4);
   float ice=pow(max(0.,dot(normalize(n),normalize(vec3(-.52,.78,.42)))),18.);
   gl_FragColor=vec4(vec3(.34,.75,.97)*(rim*.91+ice*.69),rim*.48+ice*.31);
   #include <colorspace_fragment>
 }`});
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,7),waterMetal,120);
 const obj=new T.Object3D(),dust=new T.BufferGeometry(),d=new Float32Array(690*3);
 let rng=17652;const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const starts=Array.from({length:bubbles.count},()=>[(rand()-.5)*15,-rand()*7.1,(rand()-.5)*22,.023+rand()*.094,rand()]);
 for(let i=0;i<d.length;i+=3){d[i]=(rand()-.5)*32;d[i+1]=-rand()*7;d[i+2]=(rand()-.5)*44;}
 dust.setAttribute('position',new T.BufferAttribute(d,3));
 const silt=new T.Points(dust,new T.PointsMaterial({color:'#a2c6dc',size:.041,transparent:true,opacity:.54,depthWrite:false}));
 bubbles.frustumCulled=false;scene.add(bubbles,silt);
 let last=Number.NaN;
 function update(seconds:number,motion:boolean,particles:boolean){
   const t=motion?seconds:0;
   silt.visible=particles;bubbles.visible=particles;shafts.visible=particles;
   if(t===last)return;last=t;time.value=t;
   silt.rotation.y=.014*Math.sin(t*.23);
   for(const [i,a] of starts.entries()){const [x,y,z,r,s]=a;obj.position.set(x+.13*Math.cos(t+s*20),-7.42+((7.42+y+t*(.48+s*.51))%7.3),z+.2*Math.sin(t*.6+s*8));obj.scale.setScalar(r);obj.updateMatrix();bubbles.setMatrixAt(i,obj.matrix);}
   bubbles.instanceMatrix.needsUpdate=true;
 }
 return {update};
}
