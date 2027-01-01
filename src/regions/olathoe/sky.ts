import { BackSide, DataTexture, Mesh, MeshBasicMaterial, RedIntegerFormat, SphereGeometry, UnsignedIntType } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { filterGLSL } from '../../render/patterns.ts'
import { release } from '../../travel/shapes.ts'
import { polarAir } from './atmosphere.ts'
import { pole } from './plan.ts'

export async function firmament({gpu,root,site}:SiteRuntime) {
  const sky=new Mesh(new SphereGeometry(1,24,16),new MeshBasicMaterial())
  sky.name='polar-night'
  sky.frustumCulled=false
  sky.renderOrder=-50
  const opacity={value:1}
  // Before the world has rendered, the entire view is sky. Integer
  // samplers require an integer attachment even during shader warm-up.
  const empty=new DataTexture(new Uint32Array(1),1,1,RedIntegerFormat,UnsignedIntType)
  await gpu.texture(empty,4)
  const mat=await gpu.mesh(sky,{site,factory:ctx=>{
    ctx.uniforms.veil=opacity
    ctx.uniforms.ready={value:false}
    ctx.uniforms.objects={value:empty}
    ctx.uniforms.depthMap={value:null}
    ctx.uniforms.surfaceMap={value:null}
    return {...plain(ctx),side:BackSide,alpha:'opacity',
      vertex:`void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        p=32000.*p-modelMatrix[3].xyz;
      }`,
      surface:`
      ${filterGLSL}
      uniform mat4 viewMatrix;
      uniform float veil,uTime;
      uniform vec3 uDay;
      uniform highp sampler2D uNoise;

      ${polarAir}
      float beams(vec2 q,float blur) {
        vec2 p=abs(q);
        float r=length(q);
        float axis=exp(-min(p.x,p.y)/blur);
        float diagonal=exp(-abs(p.x-p.y)/blur);
        return (axis+.41*diagonal)*exp(-r*34.);
      }
      vec3 surface() {
        vec3 dir=normalize(vView)*mat3(viewMatrix);
        opacity=veil;
        if(ready) {
          ivec2 pixel=ivec2(gl_FragCoord.xy);
          uint id=texelFetch(objects,pixel,0).r;
          if(id!=0u) return air(id,pixel,dir);
        }
        float h=max(dir.y,0.);
        float turn=atan(dir.x,-dir.z);
        vec2 sky=vec2(turn*20.37183,dir.y*28.);
        vec4 a=filteredNoise(uNoise,sky*.5);
        vec4 b=filteredNoise(uNoise,sky+1.39*a.rg);
        vec4 c=filteredNoise(uNoise,sky*2.+2.2*b.rg);
        vec4 d=filteredNoise(uNoise,sky*4.+2.*c.ba+b.gb);
        float billow=.51*a.r+.26*b.g+.16*c.b+.07*d.a;
        float edge=1.-smoothstep(.01,.21,abs(billow-.56));
        float brush=mix(.68+.42*d.g,1.,smoothstep(.58,1.,h));
        float high=1.-smoothstep(.38,.95,h);
        float cloud=high*(.8*smoothstep(.41,.88,billow)+.13*edge)*brush;
        float rim=exp(-6.8*abs(h-.052));
        vec3 night=mix(vec3(.003,.0045,.011),vec3(.25,.266,.32),rim*rim);
        night+=cloud*vec3(.09,.096,.13)*(.38+1.41*rim);
        vec3 day=mix(vec3(.12,.16,.232),vec3(.72,.737,.758),rim);
        day+=vec3(.63,.611,.58)*cloud;
        vec3 skyWash=mix(night,day,uDay.x*.76);
        skyWash+=uDay.y*vec3(.23,.111,.073)*rim;

        vec3 moon=normalize(vec3(.277,.345,-1.));
        vec3 side=normalize(cross(moon,vec3(0,1,0)));
        vec3 up=cross(side,moon);
        vec2 p=vec2(dot(dir,side),dot(dir,up));
        float w=max(.00039,fwidth(p.x));
        float radius=.051;
        float full=1.-smoothstep(radius-w,radius+w,length(p));
        float bitten=smoothstep(.052-w,.052+w,length(p-vec2(.016,.011)));
        float arc=full*bitten*step(.0,dot(dir,moon));
        vec3 light=mix(vec3(1.,.87,.69),vec3(1.,.37,.21),uDay.y);
        skyWash+=light*(.21*exp(-length(dir-moon)*14.)+arc*(1.18+.77*b.r));

        vec3 star=vec3(${pole.join(',')});
        vec2 q=vec2(dir.x,dot(dir,vec3(0.,-star.z,star.y)));
        float r=length(dir-star);
        float pulse=.56+.44*smoothstep(-.38,.1,sin(.237*uTime)+.37*sin(.791*uTime));
        float glare=3.8*exp(-r*108.)+.37*exp(-r*20.);
        skyWash+=vec3(.91,.94,1.)*pulse*(glare+3.4*beams(q,.00162)+18.*exp(-r*r*80000.));

        float az=.148+.00007272*(uTime-82800.);
        vec3 bull=normalize(vec3(sin(az),.268,-cos(az)));
        float low=length(dir-bull);
        float red=.75+.25*sin(uTime*.088);
        skyWash+=vec3(1.,.066,.024)*red*(.42*exp(-low*48.)+4.2*exp(-low*298.));
        return skyWash;
      }`}
  }})
  root.add(sky)
  function extent(weight:number) {
    opacity.value=weight
    sky.visible=weight>0
    sky.name=weight===1?'firmament':'polar-night'
    if(mat.uniforms.ready.value || !window.dreamlands?.game) return
    const {id,distance,surface}=window.dreamlands.graph.buffers
    mat.uniforms.objects.value=id
    mat.uniforms.depthMap.value=distance
    mat.uniforms.surfaceMap.value=surface
    mat.uniforms.ready.value=true
    mat.depthTest=false
  }
  return {extent,dispose(){release(sky);empty.dispose()}}
}
