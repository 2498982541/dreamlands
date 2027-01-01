import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { backdrop } from '../hatheg-kla/display.ts'
import { illumination } from './marble.ts'
import { firmament } from './sky.ts'
import { release } from '../../travel/shapes.ts'

export async function air(rt:SiteRuntime,extent:number) {
  const ground=await backdrop(rt,extent,0x858391)
  const params=new URLSearchParams(location.search)
  const sky=params.has('shot')||params.has('fly')?await firmament(rt):undefined
  sky?.extent(1)
  const valley=rt.site.id==='banof'||rt.site.id==='gnophkehs'||rt.site.id==='daikos'
  const lamp=illumination()
  const off=rt.events.on('tick',({clock})=>{
    if(valley) {
      // The three low sites sit behind the watershed. Keep the high view
      // on approach by air, but omit their full detail from the next valley.
      const delta=rt.root.parent!.position
      const visible=delta.y< -510 || delta.lengthSq()<740**2
      for(const obj of rt.root.children) obj.visible=visible
      if(!visible) return
    }
    if(params.has('shot')) clock.hours=params.get('view')==='1'?10.8:23
    lamp.light(clock.hour)
    rt.root.traverse(obj=>{if(obj instanceof Mesh) lamp.apply(obj)})
  })
  return ()=>{off();ground();sky?.dispose()}
}

// Rock, wind-packed snow and old ice of the two watchers, read from the shape itself:
// snow keeps to ledges and couloirs, the wind sweeps the ribs, ice shows blue in the clefts.
const frozen:MaterialFactory=ctx=>({...plain(ctx),
  vertex:`out vec3 crest;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){crest=p*8.;vChart=crest.xz;}`,
  surface:realmGLSL+rockGLSL+`
    in vec3 crest;
    vec3 surface(){
      settle();
      vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), lean, other;
      px=dFdx(crest); py=dFdy(crest);
      float broad=fleck(crest.xz*.043+crest.y*.019), fault=fleck(crest.xz*.11+crest.y*.05);
      vec3 bed=vec3(crest.x,crest.y+.13*crest.x-.09*crest.z+1.9*fault,crest.z);
      Matter m=cragAt(${materials.strata.layer},${materials.granite.layer},bed,N,smoothstep(.38,.74,broad),lean);
      // Pale and dark beds lie on each other. That is what shows how the mountain is tilted.
      float laidBed=fleck(vec2(bed.y*.31,.4*broad))*.6+fleck(vec2(bed.y*1.07,3.+broad))*.4;
      m.colour=mix(vec3(grey(m.colour)),m.colour,.14)*mix(vec3(.74,.79,.92),vec3(1.36,1.36,1.42),smoothstep(.15,.85,laidBed))*mix(.75,1.15,fault);
      lean*=1.35;

      vec2 combed=vec2(crest.x+.6*crest.z,crest.y*.9+.5*crest.z);
      float fine=fleck(crest.xz*.37+crest.y*.21), drift=fleck(combed*vec2(.9,2.7)), cleft=vColour.r, fill=vColour.g;
      float glaze=smoothstep(.40,.62,cleft+.30*(fault-.5)+.16*(fine-.5))*(1.-smoothstep(.72,.86,N.y+.12*(fine-.5)));
      if(glaze>.02) {
        Matter ice=laid(${materials.ice.layer},abs(N.x)>abs(N.z)?0:2,vec3(crest.x,crest.y*.55,crest.z),N,2.3,other);
        // Light sinks into it and comes back blue. The deeper the cleft, the older the ice.
        float deep=smoothstep(.45,.95,cleft)*(.6+.7*broad);
        ice.colour=ice.colour*mix(vec3(.80,.90,.97),vec3(.20,.37,.50),deep)+vec3(.0,.006,.014)*deep;
        ice.rough=.24;
        m=two(m,ice,glaze,lean,other);
      }
      float hold=N.y+.10*(broad-.5)+.10*(fine-.5)+.22*(.5-m.height)+.26*fill-.30*glaze+.06*smoothstep(0.,.5,vCurvature*-1.);
      float snow=smoothstep(.60,.70,hold);
      if(snow>0.) {
        vec3 white=vec3(.70,.755,.83)*(.88+.20*drift);
        // Sastrugi: the wind has laid the drifts in tongues.
        vec3 tongue=vec3(.30*(drift-.5),0.,.24*(fine-.5));
        m.colour=mix(m.colour,white,snow);
        lean=mix(lean,tongue,snow);
        m.rough=mix(m.rough,.58,snow);
        m.cavity=mix(m.cavity,1.,snow);
        m.height=mix(m.height,.5,snow);
      }
      vec3 n=normalize(g+mat3(viewMatrix)*lean);
      // The air of the plateau is laid on once, over everything, in atmosphere.ts.
      vec3 c=lightUp(m,n,g,normalize(vFlow),vec2(crest.x-.62*crest.z,bed.y));
      // Lower down the open land goes on, greyer and in broken light. The two meet in a wide torn belt.
      float foot=smoothstep(.50,.90,length(crest.xz)/${ctx.site.id==='mt-noton'?247:301}.+.34*(broad-.5)+.14*(fault-.5));
      return mix(c,mix(vec3(grey(c)),c,.6)*vec3(.70,.69,.72),foot);
    }`})

// Snow smokes from the horn and the great ribs, always to the lee. Each plume turns about
// the wind towards the eye.
async function smoke({gpu,site,root}:SiteRuntime) {
  const west=site.id==='mt-noton',from=west?[[1,13,0],[-9,5,6],[14,-2,-9],[-22,-17,-16]]:[[1,9,0],[12,1,8],[-15,-6,4],[-6,-9,-21],[26,-19,10]]
  const plumes=new InstancedMesh(new PlaneGeometry(1,1,16,1),new MeshBasicMaterial(),from.length),march={value:0}
  from.forEach(([x,y,z],i)=>plumes.setMatrixAt(i,new Matrix4().makeScale(i?38+7*i:74,i?9:15,1).setPosition(x,y,z)))
  plumes.frustumCulled=false
  await gpu.mesh(plumes,{site,factory:ctx=>{
    ctx.uniforms.wind=march
    return {...plain(ctx),alpha:'veil',side:DoubleSide,
      vertex:`out vec3 way;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vec3 lee=normalize(vec3(.93,.05,.36)), eye=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
          float u=p.x+.5, reach=instanceMatrix[0].x, tall=instanceMatrix[1].y;
          way=vec3(u,p.y*2.,float(gl_InstanceID)*3.7);
          vec3 up=normalize(cross(lee,eye));
          up*=up.y<0. ? -1. : 1.;
          vec3 at=lee*u*reach+up*(p.y*tall*(.22+1.15*u)+tall*.42*u*u);
          p=at/vec3(reach,tall,1.);
        }`,
      surface:`in vec3 way;
        uniform highp sampler2D uNoise;
        uniform vec3 uDirect,uAmbient;
        uniform float wind;
        float veil;
        vec3 surface(){
          vec2 q=vec2(way.x*7.+way.z-wind*.9,way.y*1.5+way.z);
          vec4 a=texture(uNoise,q/128.), b=texture(uNoise,(q*vec2(2.3,2.9)+1.8*a.rg)/128.), c=texture(uNoise,(q*vec2(5.1,7.)+2.*b.rg)/128.);
          float torn=.5*a.g+.32*b.r+.18*c.b;
          float body=smoothstep(1.,.1,abs(way.y)+.8*(torn-.5))*smoothstep(0.,.07,way.x)*pow(max(0.,1.-way.x),1.2)*smoothstep(1.,.8,abs(way.y));
          veil=.55*body*smoothstep(.25,.72,torn+.22*(1.-way.x))*smoothstep(4.,30.,length(vView));
          return vec3(.70,.74,.80)*(uAmbient*.75+uDirect*(.45+.3*b.g));
        }`}
  }})
  root.add(plumes)
  return {march,dispose(){plumes.dispose();release(plumes)}}
}

export const alpine:Attach=async rt=>{
  const name=rt.site.owns[rt.site.id]
  const [cap,plumes,dispose]=await Promise.all([rt.use(name,frozen),smoke(rt),air(rt,1250)])
  cap.scale.setScalar(8)
  rt.root.getObjectByName(name)!.add(cap)
  const off=rt.events.on('tick',({seconds})=>{plumes.march.value+=seconds})
  return ()=>{off();plumes.dispose();dispose();cap.removeFromParent()}
}
