import { DoubleSide, Group, MathUtils } from 'three'
import type { SiteDef } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { realmGLSL, tools } from '../../render/realms/index.ts'
import type { Resources } from '../../render/resources.ts'
import { Shapes, release, tau, upload } from '../../travel/shapes.ts'
import type { Simulation } from '../../travel/simulation.ts'
import { bank } from '../buopoth/ford.ts'

const dusk=0x2b3749, milk=0xfff5d8, grey=0x91a5ac, amber=0xefab3e, stone=0x5b6e80
function fisher() {
  const m=new Shapes()
  const chest=[
    [-.51,.646,.017,.008],[-.38,.652,.089,.048],[-.18,.616,.149,.122],
    [.055,.618,.183,.186],[.189,.603,.144,.187],[.285,.632,.088,.138],[.318,.665,.03,.068],
  ]
  m.grid(16,6,(u,v)=>Math.cos(u*tau)<-.49?milk:v<.22?dusk:grey,(u,v)=>{
    const [z,y,w,h]=chest[Math.round(6*v)]
    return [w*Math.sin(u*tau),y+h*Math.cos(u*tau),z]
  })
  const line=[
    [.171,.676,.102],[.246,.803,.084],[.245,.901,.062],[.169,.993,.056],
    [.121,1.121,.055],[.141,1.259,.053],[.18,1.33,.06],[.262,1.356,.073],
    [.343,1.353,.081],[.418,1.349,.046],[.536,1.347,.022],[.728,1.32,.002],
  ]
  m.grid(16,line.length-1,(u,v)=>v>.795?amber:v>.58&&Math.sin(u*tau)<-.32?dusk:milk,(u,v)=>{
    const i=Math.round((line.length-1)*v),[z,y,w]=line[i]
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)]
    const r=Math.atan2(b[0]-a[0],b[1]-a[1]),d=w*Math.sin(u*tau)
    return [w*Math.cos(u*tau),y-d*Math.sin(r),z+d*Math.cos(r)]
  })
  for(const side of [-1,1]) {
    m.oval(amber,[side*.068,1.372,.352],[.015,.023,.025],8)
    m.oval(0x111421,[side*.081,1.372,.356],[.006,.014,.013],6)
    m.grid(2,9,dusk,(u,v)=>[side*(.047+v*.029+(u-.5)*.027),1.398+.051*Math.sin(3.8*v),.302-.423*v])
    const leg=side*.058
    m.rod(0x918248,[leg,.575,.027],[leg,.261,-.04],.032,.018)
    m.rod(0xc3a35b,[leg,.269,-.04],[leg,.012,side*.076],.021,.012)
    for(let j=0;j<3;j++) m.rod(0xc3a35b,[leg,.012,side*.076],[leg+(j-1)*.082,.006,.164+side*.076],.014,.004)
    for(let j=0;j<12;j++) {
      const f=j/11
      m.grid(2,5,(_,v)=>v>.89?dusk:j%3?stone:grey,(u,v)=>[
        side*(.134+.079*Math.sin(f*3)-v*v*.066),.741-.17*f-.107*f*v+(u-.5)*.082*(1-.9*v**4),
        .183-.11*f-v*(.683-.311*f),
      ])
    }
  }
  return m.mesh('road-heron')
}

export async function shallows(gpu:Resources,site:SiteDef,sim:Simulation) {
  const root=new Group(), bird=fisher(), dip={value:0}
  root.name='road-reeds'
  root.add(bird)
  await upload(root,gpu,site,({uniforms})=>{
    uniforms.dip=dip
    uniforms.tool={value:tools.fur}
    return {side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`
        uniform float dip;
        in vec3 pigment;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          float a=dip*smoothstep(.686,.844,p.y);
          mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
          p.yz=r*(p.yz-vec2(.69,.22))+vec2(.69,.22);
          n.yz=r*n.yz;
          vColour=pigment;
          vChart=p.zy;
          t=normalize(cross(n,vec3(.01,1.,.07)));
        }`,
      surface:realmGLSL+`
        vec3 surface(){
          settle();
          vec3 n=normalize(vNormal);
          if(!gl_FrontFacing)n=-n;
          return aired(lightUp(Matter(vColour,.6,vec3(0.,0.,1.),.87,1.),n,n,normalize(vFlow),vChart));
        }`}
  })
  const {x,z}=bank(-2.61,-4.5)
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const [ex,ey,ez]=f.eye
    bird.visible=f.frame==='surface'&&Math.hypot(ex-x,ez-z)<320
    if(!bird.visible) return
    const t=f.uniforms.uTime.value/30, age=t%11
    const strike=MathUtils.smoothstep(age,6.4,6.73)*(1-MathUtils.smoothstep(age,6.99,8.38))
    dip.value=.09+.11*Math.sin(t*1.74)+1.65*strike
    bird.position.set(x-ex,sim.world.contact.terrain.sample('surface',x,z).height-ey,z-ez)
    bird.scale.setScalar(1.36)
    bird.rotation.y=2.88+.14*Math.sin(t*.81)
    bird.updateMatrixWorld()
  })
  return ()=>{off();release(root)}
}
