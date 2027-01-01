import { CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { cuts } from '../../render/realms/engraving.ts'
import { night } from '../../render/realms/night.ts'
import { skyLight } from '../../render/realms/sky.ts'

export const weather=`
  uniform mat4 viewMatrix;
  uniform vec3 uWorldEye,uHorizon,uSun,uDay,uDirect;
  uniform float uTime;
  uniform highp sampler2D uNoise;
  vec3 noiseAt(vec2 p){return texture(uNoise,p/128.).rgb;}
  float cloud(vec2 p){
    return .52*noiseAt(p).x+.28*noiseAt(2.16*p).y+.135*noiseAt(5.1*p).z+.065*noiseAt(12.*p).r;
  }
`

export async function overcast({gpu,site,root}:SiteRuntime){
  const air=new Mesh(new CylinderGeometry(1260,1260,1070,48,1,true),new MeshBasicMaterial())
  air.position.set(-232,482,117)
  air.renderOrder=-10
  await gpu.mesh(air,{site,factory:ctx=>({...plain(ctx),side:DoubleSide,alpha:'veil',
    surface:weather+skyLight+`
      uniform int uLayer;
      float skyNoise(vec2 p){
        return dot(vec4(textureLod(uNoise,p/128.,0.).r,textureLod(uNoise,p*(2.16/128.),0.).g,
          textureLod(uNoise,p*(5.1/128.),0.).b,textureLod(uNoise,p*(12./128.),0.).r),vec4(.52,.28,.135,.065));
      }
      const float period=.32;
      vec4 noise4(vec2 p){return texture(uNoise,p/128.);}
      float storm(vec2 p){return cloud(p);}
      ${cuts}
      ${night}
      float veil;
      vec3 surface(){
        vec3 r=normalize(vView)*mat3(viewMatrix);
        vec2 q=vec2(r.x*.56+r.z,r.y)*vec2(4.,17.);
        q.x+=.00041*uTime;
        q+=vec2(1.3,1.8)*skyNoise(q*.61);
        float fold=skyNoise(q);
        float wave=skyNoise(q*2.41+2.7*fold);
        float scud=cloud(q*5.43+wave);
        float bank=.56*fold+.29*wave+.15*scud;
        float silver=pow(max(0.,dot(r,uMoon)),9.);
        float distanceToLake=length(uWorldEye-vec3(-8232.,39.,4612.));
        float wet=1.-smoothstep(508.,756.,distanceToLake);
        float base=1.-smoothstep(.20,.57,r.y+.30*(.5-bank));
        float opening=smoothstep(.965,.994,dot(r,uMoon));
        float cover=base*mix(.98,.05,opening);
        veil=wet*cover*(1.-smoothstep(.82,1.,vUv.y));
        float high=smoothstep(.0,.27,r.y);
        float fringe=smoothstep(.44,.73,bank);
        vec3 c=mix(vec3(.016,.029,.038),vec3(.005,.008,.018),high);
        c+=(.17+silver)*fringe*vec3(.073,.11,.133);
        // Standalone sublime views have a fixed sunset behind the sky.
        if(uLayer==0){
          vec3 sky=constellations(r,0.,0.)+nightAir(r.y);
          c=mix(moonFace(sky,r,uMoon,.049,6.2831853*uDay.z,0.),c,cover);
          veil=mix(wet,veil,uDay.x);
        }
        vec3 sunset=evening(r)*(.40+.55*bank);
        vec3 day=mix(uHorizon*vec3(.82,.89,.81),vec3(.23,.31,.39),high)*(.43+.91*bank);
        return mix(c,mix(day,sunset,uDay.y),uDay.x);
      }`,
  })})
  root.add(air)
  return air
}
