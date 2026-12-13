import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

const noise = `
float hash21(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),u.x),
             mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p){
  float a=.52,v=0.;
  for(int i=0;i<5;i++){v+=a*noise2(p);p=mat2(1.68,1.24,-1.24,1.68)*p+vec2(4.4,6.1);a*=.49;}
  return v;
}`
const finish = `
  #include <colorspace_fragment>
}`
const sky = `
varying vec3 ray;
${noise}
void main(){
  vec3 d=normalize(ray);
  float y=max(d.y,0.);
  vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  float sd=length(d-normalize(vec3(-.074,.105,-1.)));
  vec3 c=mix(vec3(.52,.235,.255),vec3(.119,.072,.185),smoothstep(.0,.77,y));
  float glow=exp(-sd*4.25);
  c+=vec3(.72,.45,.256)*glow;
  float streak=fbm(uv*vec2(5.,61.)+77.);
  c+=vec3(.14,.083,.056)*(streak-.48);
  vec2 p=uv*vec2(4.,6.)+vec2(3.21,7.14);
  float f=fbm(p);
  float cloud=f*.45+.66*smoothstep(.08,.36,y+.23*uv.x+.12*f-.07);
  float edge=smoothstep(.42,.71,cloud);
  c=mix(c,vec3(.125,.073,.16)+vec3(.26,.135,.104)*glow+.092*(f-.36),edge*.92);
  c+=vec3(1.,.62,.38)*smoothstep(.28,.49,cloud)*(1.-edge)*glow*1.68;
  c+=vec3(.56,.3,.18)*exp(-sd*14.);
  c+=vec3(2.9,2.45,2.1)*(1.-smoothstep(.0175,.0187,sd));
  gl_FragColor=vec4(c,1.);
${finish}`

const wood = `
varying vec3 wp,wn;
uniform float upright;
${noise}
void main(){
 vec3 n=normalize(wn);
 vec2 v=mix(vec2(wp.x,wp.y+.77*wp.z),vec2(wp.y,wp.x+wp.z*.73),upright);
 float streak=fbm(vec2(v.x*2.7,v.y*45.+1.5*noise2(v*4.)));
 float rim=pow(1.-abs(dot(normalize(cameraPosition-wp),n)),3.);
 float side=clamp(.45-.68*n.x+.30*n.y-.046*wp.x,.025,1.);
 vec3 color=mix(vec3(.085,.003,.008),vec3(.36,.022,.012),side)*(.51+.97*streak);
 if(upright>.5){
   float mottling=fbm(vec2(wp.x+.72*wp.z,wp.y)*7.);
   color=mix(vec3(.053,.029,.045)*(.22+1.73*mottling),color,smoothstep(.89,1.32,wp.y+.43*(mottling-.5)));
 }
 color+=vec3(.33,.13,.05)*rim*max(.0,-n.x);
 color+=vec3(.07,.025,.016)*exp(-.11*length(wp-vec3(-1.6,6.,0.)));
 gl_FragColor=vec4(color,1.);
${finish}`

export function buildDusk(scene:T.Scene) {
  const root=new T.Group()
  root.name='夕映 · tidal lanterns'
  scene.add(root)
  const add=<G extends T.BufferGeometry>(g:G,m:T.Material,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(g,m)
    obj.position.set(x,y,z);root.add(obj);return obj
  }
  const dome=add(new T.SphereGeometry(278,48,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader:sky
  }))
  dome.frustumCulled=false;dome.renderOrder=-100
  const mobile=typeof window!=='undefined'&&window.innerWidth<760
  const water=new Reflector(new T.PlaneGeometry(860,860),{
    textureWidth:mobile?640:1280,textureHeight:mobile?740:768,multisample:0,
    shader:{
      name:'Dusk water',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},clock:{value:0}},
      vertexShader:`uniform mat4 textureMatrix;varying vec4 mirror;varying vec3 wp;
        void main(){mirror=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        uniform sampler2D tDiffuse;uniform float clock;varying vec4 mirror;varying vec3 wp;
        ${noise}
        void main(){
          vec2 p=wp.xz;
          float dist=length(cameraPosition-wp);
          float w=noise2(p*vec2(4.,23.)+clock*.48)+.53*noise2(p*vec2(7.,53.)-clock*.36)-.765;
          float a=noise2(p*vec2(.76,8.)-clock*.31)-.5;
          float t=1.-smoothstep(8.,85.,dist);
          vec2 uv=mirror.xy/mirror.w+vec2(.0032*w,.005*a+.001*w)*t;
          vec2 duv=vec2(.00051,.00072)*t;
          vec3 c=texture2D(tDiffuse,uv).rgb*.58;
          c+=.21*(texture2D(tDiffuse,uv+duv).rgb+texture2D(tDiffuse,uv-duv).rgb);
          vec3 viewDir=normalize(wp-cameraPosition);
          float sun=exp(-32.*abs(viewDir.x+.074))*max(0.,-viewDir.z);
          c=c*vec3(.69,.61,.75)+vec3(.016,.009,.026);
          c+=vec3(.36,.24,.12)*sun*max(0.,.23+2.*w)*t;
          c+=.025*(a+w)*t;
          gl_FragColor=vec4(max(vec3(0.),c),1.);
        ${finish}`
    }
  })
  water.rotateX(-Math.PI/2);root.add(water)
  const wm=water.material as T.ShaderMaterial
  wm.toneMapped=false
  const timber=(upright:number)=>new T.ShaderMaterial({toneMapped:false,uniforms:{upright:{value:upright}},
    vertexShader:`varying vec3 wp,wn;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;wn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:wood})
  const pillar=timber(1),beam=timber(0)
  const solid=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false})
  const brass=solid(0xb06e37),cap=solid(0x382134),lip=solid(0x694043)
  function box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    return add(new T.BoxGeometry(w,h,d),m,x,y,z)
  }
  function ring(m:T.Material,x:number,y:number,z:number,r:number,h:number){
    add(new T.CylinderGeometry(r,r*.998,h,44),m,x,y,z)
  }
  for(const s of [-1,1]){
    const x=3.78*s
    add(new T.CylinderGeometry(.452,.556,8.47,56),pillar,x,3.99,0)
    ring(cap,x,.11,0,.57,.18);ring(brass,x,.215,0,.563,.042)
    ring(lip,x,8,0,.53,.18);ring(brass,x,7.89,0,.48,.038)
    ring(cap,x,8.17,0,.604,.15)
    for(const z of [-2.67,2.67]){
      add(new T.CylinderGeometry(.287,.328,5.61,32),pillar,x,2.6,z)
      ring(cap,x,.055,z,.34,.095);ring(brass,x,.112,z,.342,.023)
      ring(brass,x,5.13,z,.311,.04);ring(lip,x,5.28,z,.36,.125)
      box(beam,x,5.39,z,.89,.11,.84);box(cap,x,5.475,z,1,.068,.94)
    }
    for(const h of [2.33,4.64]){
      box(beam,x,h,0,.32,.45,6.33)
      for(const side of [-1,1])box(brass,x,h,side*3.18,.285,.4,.055)
    }
    for(const dx of [-.68,.68])box(beam,x+dx,6.85,0,.295,.18,.79)
    box(cap,6.03*s,6.43,0,.116,.71,.51)
  }
  box(beam,0,6.43,0,12,.69,.49)
  function sweep(m:T.Material,y:number,w:number,h:number,d:number,taper:number){
    const g=new T.BoxGeometry(w,h,d,60,1,1),p=g.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)*2/w
      p.setX(i,p.getX(i)*(p.getY(i)<0?1-taper:1));p.setY(i,p.getY(i)+.33*u*u)
    }
    g.computeVertexNormals();add(g,m,0,y,0)
  }
  sweep(beam,8.64,14.23,.96,.92,.062)
  sweep(lip,9.135,14.56,.098,1.18,.012)
  sweep(cap,9.24,14.9,.145,1.27,.023)
  for(const s of [-1,1])for(const x of [3.02,5.56]){
    for(const z of [-1,1]){
      add(new T.SphereGeometry(.053,12,8),brass,s*x,6.42,z*.258)
      add(new T.SphereGeometry(.049,12,8),brass,s*x,8.62+.33*(x/7)**2,z*.472)
    }
  }
  function painted(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!)
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
    return new T.MeshBasicMaterial({map:tex,toneMapped:false})
  }
  const plaque=painted(256,360,ctx=>{
    ctx.fillStyle='#44222b';ctx.fillRect(0,0,256,360)
    ctx.lineWidth=5;ctx.strokeStyle='#cea465';ctx.strokeRect(8,8,240,344)
    ctx.fillStyle='#ffda91';ctx.font='86px serif';ctx.textAlign='center'
    ctx.fillText('夕',128,154);ctx.fillText('映',128,276)
  })
  box(cap,0,7.45,0,1.028,1.421,1.014)
  for(const s of [-1,1])add(new T.PlaneGeometry(.98,1.38),plaque,0,7.45,s*.513).rotation.y=s===1?0:Math.PI
  const paper=painted(384,640,c=>{
    const g=c.createRadialGradient(188,392,50,188,382,427)
    g.addColorStop(0,'#fffef1');g.addColorStop(.63,'#ffe8c2');g.addColorStop(1,'#f38a4b')
    c.fillStyle=g;c.fillRect(0,0,384,640)
    c.fillStyle='#562b1b';c.beginPath();c.moveTo(0,0);c.lineTo(384,0);c.lineTo(384,122)
    c.bezierCurveTo(325,-21,60,-21,0,122);c.fill()
    c.fillStyle='#cb7944';c.beginPath();c.arc(192,314,51,.95,5.38)
    c.bezierCurveTo(137,262,137,364,222,356);c.fill()
    c.strokeStyle='#c2814f';c.lineWidth=1.5
    for(const r of [66,70]){c.beginPath();c.arc(192,314,r,0,Math.PI*2);c.stroke()}
    c.fillText('✦',211,308)
    c.strokeStyle='#d4a576';c.lineWidth=1.2
    for(let j=0;j<3;j++)for(let i=-1;i<6;i++)for(let r=26;r<=36;r+=5){
      c.beginPath();c.arc(i*72+(j%2)*36,569+j*32,r,Math.PI,Math.PI*2);c.stroke()
    }
    c.fillStyle='#411f1a';c.fillRect(0,0,11,640);c.fillRect(373,0,11,640)
    for(const y of [40,588]){c.fillStyle='#b77841';c.fillRect(0,y,17,15);c.fillRect(367,y,17,15)}
  })
  paper.color.setRGB(1.26,1.04,1)
  const positions:number[][]=[
    [-.01,8.25,.45],[-3.82,4.08,.66],[2.72,6.38,.35],[5.96,2.32,.29],
    [-8.44,3.87,.53],[6.27,5.75,.51],[-.79,.12,.23],[2.9,3.27,.63],
    [-3.26,9.74,.38],[8.9,1.62,.22],[-6.31,6.17,.27]
  ]
  let seed=87468
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let i=0;i<2490;i++){
    const angle=rand()*Math.PI*2,r=28+rand()*119
    positions.push([Math.cos(angle)*r,Math.sin(angle)*r,rand()*1.57])
  }
  const crate=solid(0x432421)
  function fleet(m:T.Material,w:number,h:number,cy:number,nearOnly=false){
    const count=nearOnly?11:positions.length
    const inst=new T.InstancedMesh(new T.BoxGeometry(w,h,w),m,count)
    const o=new T.Object3D()
    for(let i=0;i<count;i++){
      const p=positions[i]!
      o.position.set(p[0]!,cy,p[1]!);o.rotation.y=p[2]!
      o.updateMatrix();inst.setMatrixAt(i,o.matrix)
    }
    inst.computeBoundingSphere();root.add(inst);return inst
  }
  fleet(paper,.269,.412,.263);fleet(crate,.321,.059,.023)
  fleet(brass,.295,.011,.057,true);fleet(crate,.287,.027,.47,true)
  fleet(brass,.265,.005,.486,true)
  return {
    update(timeSeconds:number,motion:boolean){wm.uniforms['clock']!.value=motion?timeSeconds:0},
    dispose(){
      water.dispose()
      const mats=new Set<T.Material>()
      root.traverse(o=>{
        if(o instanceof T.Mesh){o.geometry.dispose();mats.add(o.material)
          if(o instanceof T.InstancedMesh)o.dispose()
        }
      })
      mats.forEach(m=>{if(m instanceof T.MeshBasicMaterial)m.map?.dispose();if(m!==wm)m.dispose()})
      scene.remove(root)
    }
  }
}
