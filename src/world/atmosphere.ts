import {Reflector} from 'three/addons/objects/Reflector.js';
import * as T from 'three';
import {moonSky} from './zones/moon-night';
export function environment(scene:T.Scene, lunar=false){
 scene.background=new T.Color('#182e4c');
 scene.fog=new T.FogExp2(lunar?'#19354e':'#243847',lunar?.0061:.0135);
 scene.add(new T.HemisphereLight(lunar?'#badbff':'#a7b7c7',lunar?'#6c3f37':'#7b5d56',lunar?1.17:1.32));
 const key=new T.DirectionalLight(lunar?'#b2d7ff':'#c0d5ff',lunar?1.56:1.42);
 key.position.set(-14,20,-11);key.target.position.set(0,0,1);scene.add(key,key.target);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 key.shadow.camera.left=-29;key.shadow.camera.right=29;key.shadow.camera.top=30;key.shadow.camera.bottom=-30;
 key.shadow.camera.near=1;key.shadow.camera.far=76;key.shadow.bias=-.00028;key.shadow.normalBias=.045;
 for(const [x,y,z,intensity] of (lunar?[[-3.50,.62,5.72,28],[3.5,.62,5.72,28],[-2,.85,-1.8,30],[2,.85,-1.8,30],[0,3.9,-3.50,36],[-2,1.65,23,19],[2,1.65,17,26],[0,6.72,7.60,17]]:[[-2.13,2.1,24.0,29],[2.13,2.1,17.0,31],[-4.3,3.08,6.8,50],[4.2,3.08,-5,43],[-25.1,2.23,-9.2,38],[3,3.2,-24.5,47]])){
    const l=new T.PointLight(lunar&&z===-3.50?'#9fdbff':'#ffad76',intensity,10.2,2);l.position.set(x,y,z);scene.add(l);
 }
 const sky=new T.Mesh(new T.SphereGeometry(145,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:`
 varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:lunar?moonSky:`
 varying vec3 v; void main(){vec3 d=normalize(v); float h=clamp(d.y*2.4+.04,0.,1.);
 vec3 c=mix(vec3(.19,.29,.34),mix(vec3(.075,.14,.24),vec3(.032,.054,.105),smoothstep(.1,.96,h)),smoothstep(0.,.72,h));
 vec3 moon=normalize(vec3(-.34,.23,-.92)); float dist=length(d-moon);
 float lon=atan(d.x,-d.z);
 // Three smooth moving-looking strata drawn analytically; no image maps.
 float tint=sin(lon*4.9+.7)*.013+cos(lon*13.7)*.003;
 float haze0=exp(-pow((d.y-(.074+tint))/.022,2.))*(.57+.43*cos(lon*4.6-.64));
 float haze1=exp(-pow((d.y-(.141+tint*.65))/.012,2.))*(.56+.44*sin(lon*9.7+1.2));
 float haze2=exp(-pow((d.y-(.189+tint*.57))/.0075,2.))*(.57+.43*cos(lon*7.4-2.1));
 c+=haze0*vec3(.017,.043,.061)+haze1*vec3(.033,.057,.074)+haze2*vec3(.074,.061,.085);
 
 // Scattered jade and violet airglow, strongest over the far canal and kept off the eaves.
 float bend=.296+.026*sin(lon*3.2+.4)+.012*cos(lon*8.5);
 float jade=exp(-pow((d.y-bend)/.026,2.))*exp(-pow((lon+.57)/.56,2.));
 float lilac=exp(-pow((d.y-bend-.071)/.037,2.))*exp(-pow((lon+.98)/.79,2.));
 c+=jade*vec3(.005,.078,.079)+lilac*vec3(.039,.018,.064);
 c+=vec3(.9,.58,.28)*.43*exp(-39.*dist);
 vec3 lunar=d-moon; float grain=sin(lunar.x*330.+sin(lunar.y*237.)*1.8)*sin(lunar.z*501.+lunar.y*186.);
 float patches=sin(lunar.x*122.+lunar.z*175.)*sin(lunar.y*221.-lunar.x*176.);
 float disc=1.-smoothstep(.030,.033,dist);
 c=mix(c,vec3(1.35,1.57,1.95)*(.70+.14*grain+.13*patches),disc);
 
 vec2 q=vec2(atan(d.x,-d.z),d.y)*vec2(122.,95.);vec2 cell=floor(q);
 float r=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
 c+=vec3(.65,.82,1.)*(1.-smoothstep(.018,.13,length(fract(q)-vec2(.5,r))))*step(.925,r)*smoothstep(.02,.46,d.y)*smoothstep(.06,.1,dist)*(1.-.45*haze1);
 gl_FragColor=vec4(c,1.);
 }`}));
 sky.renderOrder=-100;scene.add(sky);
 const clock={value:0};
 const mirror = new Reflector(new T.PlaneGeometry(520,520),{
   clipBias:.002, textureWidth:lunar?896:512, textureHeight:lunar?640:512, multisample:0,
   shader:{name:'OriginalRippleMirror',
   uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},time:{value:0}},
   vertexShader:`
    uniform mat4 textureMatrix; varying vec4 uvMirror; varying vec3 world;
    void main(){uvMirror=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    uniform sampler2D tDiffuse; uniform float time;
    varying vec4 uvMirror; varying vec3 world;
    void main(){
      vec2 uv=uvMirror.xy/uvMirror.w;
      vec2 ripple=vec2(sin(world.z*2.3+world.x*.91+time*.8),sin(world.z*3.+world.x*.58-time*1.3));
      uv=clamp(uv+ripple*vec2(${lunar?".00165,.0046":".0018,.0029"}),vec2(0.002),vec2(.998));
      vec3 reflected=texture2D(tDiffuse,uv).rgb;
      vec3 cameraRay=normalize(cameraPosition-world);
      float grazing=pow(1.-clamp(cameraRay.y,0.,1.),2.);
      vec3 base=mix(vec3(.006,.019,.028),vec3(${lunar?".009,.037,.070":".016,.043,.062"}),grazing);
      vec3 c=mix(base,reflected,${lunar?".45+.46*grazing":".37+.39*grazing"});
      c+=vec3(.006,.021,.026)*pow(max(0.,ripple.y),6.)*(1.-grazing);
      float mist=smoothstep(64.,180.,distance(world,cameraPosition));
      c=mix(c,vec3(${lunar?".018,.064,.119":".14,.232,.282"}),mist*${lunar?".45":".91"});
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
   `}});
 mirror.rotation.x=-Math.PI/2;mirror.position.y=-1.3;mirror.visible=false;scene.add(mirror);
 // Reproject only when the view moves; the ripple shader still runs each frame.
 const drawMirror=mirror.onBeforeRender.bind(mirror);
 const lastPosition=new T.Vector3(),lastRotation=new T.Quaternion();let lastFov=0,lastAspect=0,lastMirrorAt=-Infinity,actorsMoving=false;
 mirror.onBeforeRender=(...args:Parameters<typeof drawMirror>)=>{
   const camera=args[2] as T.PerspectiveCamera, now=performance.now();
   const cameraChanged=lastPosition.distanceToSquared(camera.position)>.00041||
     1-Math.abs(lastRotation.dot(camera.quaternion))>.000009||lastAspect!==camera.aspect||lastFov!==camera.fov;
   // Always capture the first frame; cap expensive mirror passes during motion.
   if(lastMirrorAt===-Infinity || (cameraChanged && now-lastMirrorAt>=49)||(actorsMoving&&now-lastMirrorAt>=105)){
     drawMirror(...args);
     lastPosition.copy(camera.position);lastRotation.copy(camera.quaternion);
     lastAspect=camera.aspect;lastFov=camera.fov;lastMirrorAt=now;
   }
 };

 const water=new T.Mesh(new T.PlaneGeometry(520,520),new T.ShaderMaterial({uniforms:{time:clock},vertexShader:`
 varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
 `,fragmentShader:`
 varying vec3 w; uniform float time; void main(){
 float wave=sin(w.z*5.+sin(w.x*.67+w.z*.36)*2.3-time*.85)*sin(w.x*.55+w.z*.34+time*.42);
 float spec=pow(max(wave,0.),7.); float horizon=smoothstep(18.,100.,distance(cameraPosition,w)); 
 vec3 c=mix(vec3(.025,.065,.075),vec3(.145,.225,.255),horizon);
 float glow=exp(-abs(w.x+.18*w.z)*.12)*exp(-abs(w.z+7.)*.025);
 c+=vec3(.23,.096,.047)*glow*(.32+spec);
 c+=vec3(.09,.22,.23)*spec*(1.-horizon);
 gl_FragColor=vec4(c,1.); }`}));
 water.rotation.x=-Math.PI/2;water.position.y=-1.3;scene.add(water);
 const silhouettes=new T.Group();
 const layers=[[-77,'#4c778c',16],[-60,'#345870',12],[-48,'#29485e',8]] as const;
 for(const [depth,color,height] of layers){
   const shape=new T.Shape(); shape.moveTo(-235,-12);
   for(let i=0;i<=210;i++){const x=-235+i*470/210;const h=height*(.49+.22*Math.sin(i*.216+depth)+.14*Math.sin(i*.49+9)+.07*Math.sin(i*.97)+.04*Math.cos(i*2.1));shape.lineTo(x,h);}
   shape.lineTo(235,-12);shape.closePath();
   const m=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color,fog:false,side:T.DoubleSide}));m.position.z=depth;silhouettes.add(m);
 }
 if(!lunar)scene.add(silhouettes);else {silhouettes.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});}
 const core=new T.SphereGeometry(.072,8,6);
 const mat=new T.MeshBasicMaterial({color:'#ffc896'});
 const lamps=new T.InstancedMesh(core,mat,28);const marker=new T.Object3D();lamps.frustumCulled=false;scene.add(lamps);
 return {shadow:key.shadow,animate(time:number,animate:boolean,fx:boolean,reflect:boolean,movement=false){
   actorsMoving=movement&&animate;
   clock.value=animate?time:0;lamps.visible=fx&&!lunar;
   ;(mirror.material as T.ShaderMaterial).uniforms.time.value=clock.value;
   if(reflect&&!mirror.visible)lastMirrorAt=-Infinity;
   mirror.visible=reflect;water.visible=!reflect;
   if(fx&&!lunar){for(let i=0;i<28;i++){
       marker.position.set(Math.sin(i*2.41)*15,2.25+(i%9)*.66+(animate?Math.sin(time*.6+i)*.37:0),-24+(i*7%43));
       marker.updateMatrix();lamps.setMatrixAt(i,marker.matrix);
     }lamps.instanceMatrix.needsUpdate=true;}
 },dispose(){mirror.dispose();lamps.dispose();}};
}
