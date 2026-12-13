import * as T from 'three';
const vertex=`
 varying vec2 tex;
 void main(){tex=uv;gl_Position=vec4(position.xy,0.0,1.0);}
`;
export function makeOptics(renderer:T.WebGLRenderer,lunar=false){
 const sceneTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const soft=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const flare=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const geo=new T.PlaneGeometry(2,2),quad=new T.Mesh(geo);
 quad.frustumCulled=false;
 const pass=new T.Scene();pass.add(quad);const passCam=new T.Camera();const size=new T.Vector2();
 const bright=new T.ShaderMaterial({vertexShader:vertex,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{image:{value:sceneTarget.texture},pixel:{value:new T.Vector2(1,1)}},fragmentShader:`
 varying vec2 tex; uniform sampler2D image; uniform vec2 pixel;
 vec3 fetchBright(vec2 p){vec3 c=texture2D(image,p).rgb;float l=max(c.r,max(c.g,c.b));return c*smoothstep(${lunar?"1.10,2.15":".77,1.57"},l)*min(1.,4./max(1.,l));}
 void main(){
  vec3 c=fetchBright(tex)*.32;
  c+=(fetchBright(tex+pixel*vec2(1.5,1.5))+fetchBright(tex+pixel*vec2(-1.5,1.5))+fetchBright(tex+pixel*vec2(1.5,-1.5))+fetchBright(tex+pixel*vec2(-1.5,-1.5)))*.17;
  gl_FragColor=vec4(c,1.);
 }`});
 const streak=new T.ShaderMaterial({vertexShader:vertex,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{mask:{value:soft.texture},pixel:{value:new T.Vector2(1,1)}},fragmentShader:`
 varying vec2 tex;uniform sampler2D mask;uniform vec2 pixel;
 void main(){
  vec3 v=texture2D(mask,tex).rgb*.20;
  for(int j=1;j<=9;j++){
   float k=float(j),d=k+pow(k/2.,1.48)*2.6,w=exp(-k*.28)*.095;
   v+=(texture2D(mask,tex+vec2(d*pixel.x,0.)).rgb+texture2D(mask,tex-vec2(d*pixel.x,0.)).rgb)*w;
  }
  gl_FragColor=vec4(v,1.);
 }`});
 const compose=new T.ShaderMaterial({vertexShader:vertex,depthWrite:false,depthTest:false,uniforms:{image:{value:sceneTarget.texture},mask:{value:soft.texture},streaks:{value:flare.texture},pixel:{value:new T.Vector2(1,1)},imSize:{value:new T.Vector2(1,1)}},fragmentShader:`
 varying vec2 tex;uniform sampler2D image,mask,streaks;uniform vec2 pixel,imSize;
 float rand(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){
  vec2 q=tex-.5;
  float lens=dot(q*vec2(1.,.68),q*vec2(1.,.68));
  // Very light edge compression and lateral colour displacement, not a HUD letterbox.
  vec2 p=clamp(tex+q*lens*.019,vec2(.001),vec2(.999));
  vec2 colorOffset=q*lens*${lunar?".00062":".0019"};
  vec3 c=vec3(texture2D(image,p+colorOffset).r,texture2D(image,p).g,texture2D(image,p-colorOffset).b);
  vec3 bloom=texture2D(mask,p).rgb*.41;
  for(int j=1;j<=3;j++){vec2 v=vec2(0.,float(j)*pixel.y*1.1);bloom+=(texture2D(mask,p+v).rgb+texture2D(mask,p-v).rgb)*(.14/float(j));}
  vec3 streak=texture2D(streaks,p).rgb*.67;
  vec3 ghost=texture2D(mask,clamp(vec2(.5)-q*.93,.005,.995)).rgb*vec3(.024,.040,.061)*smoothstep(.22,.02,lens);
  c=(c+bloom*${lunar?".17":".42"}+streak*vec3(${lunar?".30,.52,.70":".45,.80,1.08"})+ghost*${lunar?".045":"1."})*(1.-.24*smoothstep(.16,.45,lens));
  c+=vec3((rand(floor(tex*imSize))-.5)*${lunar?".0022":".006"});
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`.replace('smoothstep(.22,.02,lens)','(1.-smoothstep(.02,.22,lens))')});
 let w=0,h=0;
 function configure(){
   renderer.getDrawingBufferSize(size);
   const scale=Math.min(1,2200/Math.max(1,size.x),1460/Math.max(1,size.y));
   const width=Math.max(4,Math.floor(size.x*scale)),height=Math.max(4,Math.floor(size.y*scale));
   if(w===width&&h===height)return;
   w=width;h=height;const fW=Math.ceil(w/4),fH=Math.ceil(h/4);
   sceneTarget.setSize(w,h);soft.setSize(fW,fH);flare.setSize(fW,fH);
   bright.uniforms.pixel.value.set(1/w,1/h);
   streak.uniforms.pixel.value.set(1/fW,1/fH);
   compose.uniforms.pixel.value.set(1/fW,1/fH);
   compose.uniforms.imSize.value.set(w,h);
 }
 return {render(scene:T.Scene,camera:T.Camera){
    configure();
    renderer.setRenderTarget(sceneTarget);renderer.render(scene,camera);
    quad.material=bright; renderer.setRenderTarget(soft); renderer.render(pass,passCam);
    quad.material=streak;renderer.setRenderTarget(flare);renderer.render(pass,passCam);
    quad.material=compose;renderer.setRenderTarget(null);renderer.render(pass,passCam);
 },dispose(){sceneTarget.dispose();soft.dispose();flare.dispose();bright.dispose();streak.dispose();compose.dispose();geo.dispose();}};
}
