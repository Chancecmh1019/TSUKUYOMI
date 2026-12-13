import * as T from 'three';
const structure = `
 varying vec3 vSurfaceWorld;
 float hash3(vec3 p){p=fract(p*.3183099+vec3(.11,.51,.27))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float surfaceNoise(vec3 p){
   vec3 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(mix(hash3(a),hash3(a+vec3(1,0,0)),f.x),mix(hash3(a+vec3(0,1,0)),hash3(a+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(a+vec3(0,0,1)),hash3(a+vec3(1,0,1)),f.x),mix(hash3(a+vec3(0,1,1)),hash3(a+vec3(1,1,1)),f.x),f.y),f.z);
 }
`;
export function agedSurface(material:T.MeshStandardMaterial,kind:'structure'|'roof'|'foliage',surfaceDetail?:{value:number}){
 material.onBeforeCompile = (shader)=>{
   shader.uniforms.surfaceDetail=surfaceDetail??{value:1};
   shader.vertexShader='varying vec3 vSurfaceWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
     #include <worldpos_vertex>
     vec4 pLocal=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       pLocal=instanceMatrix*pLocal;
     #endif
     vSurfaceWorld=(modelMatrix*pLocal).xyz;
   `);
   shader.fragmentShader=structure+'uniform float surfaceDetail;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=vSurfaceWorld;
     float macros=surfaceNoise(p*2.4);
     float fine=surfaceNoise(p*47.0);
     float age=surfaceNoise(p*.54+vec3(8.,2.,12.));
     ${kind==='structure'?`
       float warmMask=smoothstep(.012,.105,diffuseColor.r-diffuseColor.b);
       float woodNoise=surfaceNoise(p*vec3(27.,1.65,29.));
       float weather=surfaceNoise(p*vec3(12.0,2.5,11.8));
       float grain=max(0.,sin((p.x+p.z*.78)*103.+weather*4.+macros));
       float stone=mix(.69,1.16,macros)*mix(.86,1.11,fine);
       float timber=mix(.66,1.13,woodNoise)*mix(.88,1.045,grain)*mix(.75,1.16,age);
       diffuseColor.rgb*=mix(.91,mix(stone,timber,warmMask),surfaceDetail);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.85,.91,1.03),smoothstep(.55,.07,p.y)*.24);
     `:kind==='roof'?`
       float row=abs(fract(p.z*3.3+p.x*.06)-.5);
       float rib=smoothstep(.39,.47,row);
       diffuseColor.rgb*=mix(.91,mix(.63,1.17,macros)*mix(1.04,.69,rib)*mix(.87,1.04,fine),surfaceDetail);
     `:`
       diffuseColor.rgb*=mix(.86,mix(.59,1.37,macros)*mix(.81,1.11,fine),surfaceDetail);
     `}
   `).replace('smoothstep(.55,.07,p.y)','(1.-smoothstep(.07,.55,p.y))');
 };
 material.customProgramCacheKey=()=> 'night-aged-'+kind;
 return material;
}

export function ricePaper(material:T.MeshBasicMaterial){
 material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vPaperPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaperPoint=position;');
   shader.fragmentShader='varying vec3 vPaperPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float y=clamp(vPaperPoint.y,-1.,1.);
   float corners=pow(abs(y),2.5);
   float seam=sin(y*18.85)*.018;
   float fiber=sin(vPaperPoint.x*209.+sin(y*63.)*2.8)*sin(y*137.+vPaperPoint.z*98.)*.012;
   vec3 translucent=mix(vec3(1.17,1.11,1.03),vec3(.74,.55,.36),corners);
   diffuseColor.rgb*=1.38*translucent*(1.+seam+fiber);
   `);
 };
 material.customProgramCacheKey=()=> 'rice-paper';
 return material;
}
