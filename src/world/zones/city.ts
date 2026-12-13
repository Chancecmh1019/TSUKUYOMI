import * as THREE from 'three'

/** The tide district. All facades face their own quay; no lights or water passes added. */
export function buildCity(): THREE.Group {
  const city = new THREE.Group()
  city.name = 'Tide district · distant shores'
  let seed = 681371
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const range = (a:number,b:number) => a+(b-a)*rand()
  const pick = <T,>(list:T[]) => list[Math.floor(rand()*list.length)]!
  const box = new THREE.BoxGeometry()
  const plane = new THREE.PlaneGeometry()
  // Bake moonlight into the static shell; preserve renderer fog and per-instance tints.
  const shade:number[] = []
  const n = box.getAttribute('normal')
  for(let i=0;i<n.count;i++){
    const k = n.getY(i)>0 ? 1.35 : n.getY(i)<0 ? 0.26 : n.getX(i)<0 ? 0.72 : n.getX(i)>0 ? 0.52 : 1
    shade.push(k,k,k)
  }
  box.setAttribute('color',new THREE.Float32BufferAttribute(shade,3))
  // A bell-cast hip: four triangular slopes and four trapezoidal eaves, with swept tips.
  const tile = new THREE.BufferGeometry()
  const pos:number[]=[], tones:number[]=[]
  type Point = [number,number,number]
  function facet(a:Point,b:Point,c:Point,k:number) {
    pos.push(...a,...b,...c)
    for(const p of [a,b,c]){
      const f=k*(0.83+p[1]*0.42)
      tones.push(f,f,f)
    }
  }
  const hx=[-.5,0,.5,.5,.5,0,-.5,-.5], hz=[.5,.5,.5,0,-.5,-.5,-.5,0]
  const edge=(i:number,inner:boolean):Point=>[hx[i%8]!*(inner?.70:1),inner?.21:i%2===0?.095:0,hz[i%8]!*(inner?.70:1)]
  const peak=(i:number):Point=>[hx[i%8]!*0.44,1,0]
  for(let i=0;i<8;i++){
    const f=[1.1,1.1,.59,.59,.85,.85,1.32,1.32][i]!
    const a=edge(i,false),b=edge(i+1,false),c=edge(i+1,true),d=edge(i,true),e=peak(i),g=peak(i+1)
    facet(a,b,c,f); facet(a,c,d,f); facet(d,c,g,f*.86)
    if(e[0]!==g[0]) facet(d,g,e,f*.86)
    const below=(p:Point):Point=>[p[0],p[1]-.095,p[2]]
    facet(a,below(a),below(b),f*.62); facet(a,below(b),b,f*.62)
  }
  tile.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  tile.setAttribute('color',new THREE.Float32BufferAttribute(tones,3))
  tile.computeVertexNormals()
  const shell = new THREE.MeshBasicMaterial({vertexColors:true})
  const glass = new THREE.MeshBasicMaterial()
  // Small weather marks and facade texture break the flat unlit distance shells.
  shell.onBeforeCompile=(shader)=>{
    shader.vertexShader='varying vec3 terracedWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 wp=vec4(position,1.);
      #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
      #endif
      terracedWorld=(modelMatrix*wp).xyz;
    `);
    shader.fragmentShader='varying vec3 terracedWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 v=terracedWorld;
      float aged=sin(v.x*3.93+cos(v.y*5.7))*sin(v.z*7.97+sin(v.y*3.4));
      float board=sin((v.x+v.z)*42.+sin(v.y*.83)*.74);
      float trim=smoothstep(.39,.49,abs(fract(v.y*2.27)-.5));
      float sinceWater=(1.-smoothstep(-1.3,3.0,v.y));
      diffuseColor.rgb *= (.95+.085*aged+.027*board-.118*trim)*(1.-.19*sinceWater);
    `);
  };
  shell.customProgramCacheKey=()=> 'tide-weather-v1';
  glass.onBeforeCompile=(shader)=>{
    shader.vertexShader='varying vec2 panePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanePoint=uv;');
    shader.fragmentShader='varying vec2 panePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=panePoint;
      float center=max(0.,1.-length((p-vec2(.44,.35))*vec2(1.20,.55)));
      float fabric=.96+.038*sin(p.x*39.0)*sin(p.y*11.0);
      diffuseColor.rgb *= (.81+.33*center)*fabric;
    `);
  };
  glass.customProgramCacheKey=()=> 'tide-panes-v1';

  type Batch = { geo:THREE.BufferGeometry; mat:THREE.Material; m:THREE.Matrix4[]; c:THREE.Color[] }
  const batch=(geo:THREE.BufferGeometry,mat:THREE.Material):Batch=>({geo,mat,m:[],c:[]})
  const walls=batch(box,shell),lights=batch(plane,glass),roofs=batch(tile,shell)
  const tmp=new THREE.Object3D()
  let ox=0,oz=0,yaw=0,cs=1,sn=0
  function origin(x:number,z:number,a:number){
    ox=x;oz=z;yaw=a;cs=Math.cos(a);sn=Math.sin(a)
  }
  function add(t:Batch,x:number,y:number,z:number,w:number,h:number,d:number,color:number,a=0,power=1){
    tmp.position.set(ox+cs*x+sn*z,y,oz-sn*x+cs*z)
    tmp.rotation.set(0,yaw+a,0);tmp.scale.set(w,h,d);tmp.updateMatrix()
    t.m.push(tmp.matrix.clone());t.c.push(new THREE.Color(color).multiplyScalar(power))
  }
  let buildings=0, calls=0, triangles=0
  function flush(label:string){
    for(const b of [walls,lights,roofs]){
      if(!b.m.length) continue
      const mesh=new THREE.InstancedMesh(b.geo,b.mat,b.m.length)
      mesh.name=label+(b===lights?' · screens':b===walls?' · stone and timber':' · slate')
      b.m.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,b.c[i]!)})
      mesh.computeBoundingSphere()
      city.add(mesh)
      triangles+=mesh.count*(b.geo.index?.count??b.geo.getAttribute('position').count)/3
      calls++;b.m.length=0;b.c.length=0
    }
  }
  const timber=0x201a2a, shadow=0x111526, bronze=0x73504a
  const papers=[0xffb464,0xffce8a,0xf9a05e,0xffdb9c,0xff9061,0xffce85,0xaad9e4]
  function roof(x:number,z:number,y:number,w:number,d:number,h:number,col:number){
    add(walls,x,y-.13,z,w*.94,.22,d*.94,timber)
    add(roofs,x,y,z,w,h,d,col)
    add(walls,x,y+h,z,w*.47,.15,.22,0x52617a)
  }
  // Screen assemblies sit inside a continuous dark bay, with wood rails and transoms.
  function facade(x:number,z:number,a:number,w:number,y:number,count:number,near:boolean){
    const ux=Math.cos(a),uz=-Math.sin(a)
    function face(t:Batch,u:number,v:number,out:number,s:number,h:number,col:number,gain=1){
      add(t,x+ux*u-uz*out,v,z+uz*u+ux*out,s,h,t===lights?1:.09,col,a,gain)
    }
    const bays=Math.max(2,Math.floor(w/range(1.53,2.18)))
    const pitch=(w-.54)/bays
    for(let f=0;f<count;f++){
      const cy=y+1.39+f*2.72
      const wh=near&&f===0?1.78:1.3
      const paper=pick(papers)
      const occ=range(.32,.88)
      face(lights,0,cy,.018,w-.31,wh+.22,shadow)
      for(let k=0;k<bays;k++){
        const u=(k-(bays-1)/2)*pitch
        const lit=rand()<occ
        const gain=lit?range(.38,1.55):range(.025,.115)
        const tint=lit?paper:0x93aeda
        face(lights,u,cy,.033,pitch*.82,wh,tint,gain)
        if(near){
          face(lights,u,cy,.055,.054,wh,timber)
          if(lit) face(lights,u,cy+wh*.23,.058,pitch*.84,.057,timber)
        }
      }
      if(near){
        face(walls,0,cy-wh/2-.075,.085,w-.08,.11,bronze)
        face(walls,0,cy+wh/2+.14,.105,w+.09,.18,timber)
      }
    }
  }
  function house(w:number,d:number,tier:number){
    buildings++
    const near=tier===0
    const y=.16+tier*1.17+range(0,.54)
    const count=(near?1:tier+1)+Math.floor(range(0,near?2.48:2.86))
    const h=count*2.72,top=y+h
    const wall=pick([0x514052,0x454354,0x494664,0x644c54,0x373854,0x584859])
    const slate=pick([0x253353,0x35405b,0x334965,0x3b3753,0x22304e])
    const f=d/2
    add(walls,0,(y-2.1)/2,0,w+.46,y+2.1,d+.52,0x26304b)
    add(walls,0,y-.13,0,w+.61,.26,d+.66,0x47506b)
    add(walls,0,y+h/2,0,w,h,d,wall)
    facade(0,f,0,w,y,count,near)
    for(const side of [-1,1]){
      if(tier<2)facade(side*w/2,0,side*Math.PI/2,d,y,count,false)
      if(near)add(walls,side*(w/2-.105),y+h/2,f+.085,.21,h,.24,timber)
    }
    roof(0,0,top,w+1.18,d+1.22,range(1.05,2.13),slate)
    if(tier<2&&count>1){
      // Continuous overhanging shopfront canopy, upper gallery and timber balustrade.
      add(walls,0,y+2.63,f+.47,w+.48,.16,1.31,slate)
      add(walls,0,y+2.52,f+1.09,w+.56,.10,.13,bronze)
      if(near&&rand()<.72){
        for(let u=-w/2;u<=w/2;u+=.76)add(walls,u,y+3.1,f+.94,.066,.85,.085,timber)
        add(walls,0,y+3.54,f+.94,w+.2,.11,.13,0x885444)
      }
    }
    if(near){
      add(walls,0,y-.23,f+1.02,w+.94,.24,1.66,0x503b42)
      for(const s of [-1,1]){
        const u=s*(w/2-.42)
        add(walls,u,(y-2)/2,f+1.65,.22,y+2.44,.22,timber)
        add(walls,u,y+.24,f+1.65,.26,.09,.26,bronze)
        if(rand()<.64){
          add(walls,u,y+2.39,f+.69,.055,.43,.055,timber)
          add(walls,u,y+1.96,f+.69,.38,.61,.37,pick([0xff7340,0xffbc64]),0,1.9)
          add(walls,u,y+1.62,f+.69,.32,.07,.32,timber)
        }
      }
      if(rand()<.54){
        const wing=w*.39,xc=pick([-1,1])*(w-wing)*.46
        add(walls,xc,y+1.15,f+.81,wing,2.3,1.61,wall)
        facade(xc,f+1.62,0,wing,y,1,false)
        roof(xc,f+1.03,y+2.38,wing+.61,2.46,.71,slate)
      }
    }
    if(tier>0&&rand()<.58){
      const sw=w*range(.38,.65),sx=(w-sw)*range(-.34,.34)
      add(walls,sx,top+1.63,0,sw,3.26,d*.62,wall)
      facade(sx,d*.31,0,sw,top+.54,1,false)
      roof(sx,0,top+3.29,sw+.77,d*.62+.77,1.06,slate)
    }
  }
  for(const sign of [-1,1]){
    for(let tier=0;tier<3;tier++){
      const a=-sign*Math.PI/2
      let z=-33.4
      while(z<58){
        const w=range(5.1,9.8),d=range(4.9,7.6)
        origin(sign*(36.6+tier*10.65+d/2+range(-.78,1.37)),z+w/2,a+range(-.062,.062))
        house(w,d,tier)
        z+=w+range(1.12,2.24)
      }
    }
    flush(sign<0?'West quay':'East quay')
  }
  for(const sign of [-1,1]){
    for(let tier=0;tier<4;tier++){
      let x=18.9
      while(x<57){
        const w=range(5.6,10.1),d=range(5.3,7.83)
        origin(sign*(x+w/2),-37.1-tier*10.88-d/2+range(-.66,1.05),-sign*range(.025,.19))
        house(w,d,tier)
        x+=w+range(1.33,2.66)
      }
    }
  }
  // A distant upper street, not a continuation of the accessible central axis.
  // Recessed clerestories and offset ridges keep the high skyline asymmetrical.
  function crest(x:number,z:number,w:number,d:number,floors:number,y:number,offset:number){
    origin(x,z,-x*.004)
    buildings++
    const stone=pick([0x323854,0x42435c,0x434058])
    const slate=pick([0x334763,0x343c58,0x303e5b])
    const h=floors*2.72,top=y+h
    add(walls,0,(y-2)/2,0,w+.35,y+2,d+.4,0x242c42)
    add(walls,0,y+h/2,0,w,h,d,stone)
    facade(0,d/2,0,w,y,floors,false)
    for(let i=2;i<floors;i+=3)
      add(walls,0,y+i*2.72,0,w+.44,.19,d+.42,0x263049)
    roof(0,0,top,w+.93,d+.92,1.23,slate)
    const sw=w*.69,sd=d*.64
    add(walls,offset,top+1.65,0,sw,3.3,sd,stone)
    facade(offset,sd/2,0,sw,top+.64,1,false)
    roof(offset,0,top+3.31,sw+.85,sd+.83,1.35,slate)
  }
  crest(-13.2,-80.3,6.5,5.6,6,4.2,.52)
  crest(-5.2,-79.7,7.1,5.8,8,5.1,-.75)
  crest(3.35,-80.6,7.3,5.4,6,5.4,.6)
  crest(12.1,-80.1,7.9,5.7,7,5.5,-.68)
  flush('Upper tide')
  city.userData.budget={buildings,calls,triangles}
  return city
}
