import { DoubleSide, Group, MathUtils, Vector3, Vector4 } from 'three'
import type { SiteDef } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { materials } from '../../render/material-layout.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL, tools } from '../../render/realms/index.ts'
import type { Resources } from '../../render/resources.ts'
import { release } from '../../travel/shapes.ts'
import type { Simulation } from '../../travel/simulation.ts'
import { buopoth, legs } from './body.ts'

const smooth=MathUtils.smoothstep
export function bank(distance:number,along=0) {
  return {x:-1152.118-.457*distance+.889*along,z:2613.791+.889*distance+.457*along}
}

export async function ford(gpu:Resources,site:SiteDef,sim:Simulation) {
  const root=new Group(), mesh=buopoth()
  root.name='road-ford'
  root.add(mesh)
  const neck=new Vector4(), steps=legs.map(()=>new Vector3())
  const skin:MaterialFactory=({uniforms})=>{
    uniforms.neck={value:neck}
    uniforms.foot={value:steps}
    uniforms.tool={value:tools.fur}
    return {
      side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`
        in vec3 pigment;
        in float part;
        uniform vec4 neck;
        uniform vec3 foot[4];
        mat2 turn(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          // The hind quarters are still in the shadow of the wood.
          vColour=pigment*mix(.55,1.15,smoothstep(-1.1,1.3,p.z));
          vChart=abs(n.x)>.44?p.zy:p.xz;
          vInk=${materials.leather.layer};
          float back=smoothstep(.57,1.82,p.y);
          p.y+=neck.z*back;
          if(part==1. || part==2.){
            if(part==2.){
              float s=sign(p.x);
              mat2 ear=turn(neck.w*s);
              vec2 joint=vec2(s*.38,2.26);
              p.xy=joint+ear*(p.xy-joint);
              n.xy=ear*n.xy;
            }
            // The neck bends along its length, so the muzzle reaches the water.
            float bend=smoothstep(.9,1.9,p.z);
            mat2 dip=turn(neck.x*bend), look=turn(neck.y*bend);
            vec3 pivot=vec3(0.,2.09,1.04);
            p-=pivot;
            p.yz=dip*p.yz;
            n.yz=dip*n.yz;
            p.xz=look*p.xz;
            n.xz=look*n.xz;
            p+=pivot;
          } else if(part>=3.) {
            vec3 stepAt=foot[int(part)-3];
            p.z+=stepAt.x*(1.-smoothstep(.12,1.78,p.y));
            p.y+=stepAt.y*(1.-smoothstep(.23,1.43,p.y));
            p.z+=stepAt.z*(1.-smoothstep(.0,.64,abs(p.y-.76)));
          }
          t=normalize(cross(n,vec3(.07,1.,-.05)));
        }`,
      surface:realmGLSL+`
        vec3 surface() {
          settle();
          vec3 n=normalize(vNormal);
          if(!gl_FrontFacing)n=-n;
          return wrought(n,normalize(vFlow),vChart,1.,vColour,vInk,1.,.92);
        }`,
    }
  }
  await gpu.mesh(mesh,{site,factory:skin})
  const {terrain}=sim.world.contact, gaze=new Vector3(), to=new Vector3()
  const floor=(d:number,a:number)=>{
    const {x,z}=bank(d,a)
    return terrain.sample('surface',x,z).height
  }
  mesh.rotation.y=Math.atan2(.457,-.889)
  let noticed=-Infinity, previous=-Infinity
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const [ex,ey,ez]=f.eye
    mesh.visible=f.frame==='surface'&&Math.hypot(ex+1152,ez-2614)<380
    if(!mesh.visible) return
    const t=f.uniforms.uTime.value/30, dusk=Math.floor(t/2880)*2880+16.9*120
    if(Math.abs(t-previous)>1) noticed=-Infinity
    previous=t
    // At other hours it is still there, screened by the willows.
    const back=Math.min(dusk+179,noticed>=dusk && noticed<=t?noticed+2.5:Infinity)
    const retreat=Math.max(0,t-back), elapsed=t-dusk
    const outward=smooth(elapsed,0,34), inward=smooth(retreat,0,29)
    const d=27.6-25.31*outward*(1-inward)
    const pace=1.27*(smooth(d,2.29,4.8)*(1-smooth(d,25,27.6)))
    const aside=sim.position, across=(aside.x+1152.118)*.889+(aside.z-2613.791)*.457
    const longitudinal=(aside.x+1152.118)*-.457+(aside.z-2613.791)*.889
    const dodge=(1-smooth(Math.abs(longitudinal-d),3.4,8))*(1-smooth(Math.abs(across),0,3))
    const side=-.98*smooth(d,3,9)*(1-smooth(d,11,18))+(across<0?1:-1)*1.92*dodge
    const {x,z}=bank(d,side), y=floor(d,side)
    to.set(x-ex,y+1.76-ey,z-ez)
    if(d<2.4 && back>t && noticed<dusk && to.length()<34 &&
        f.camera.getWorldDirection(gaze).dot(to.normalize())>.87) noticed=t
    const alert=noticed>=dusk && noticed<=t?smooth(t-noticed,.5,2.15):0
    const drink=(1-alert)*(1-smooth(d,2.29,4.2))
    neck.set(.11+drink*(.7+.03*Math.sin(t*1.78))+.034*Math.sin(.91*t),
      alert*.36*Math.tanh(across*.25)+.054*Math.sin(t*.8),.027*Math.sin(t*1.84)+pace*.023*Math.sin(d*6.58),
      -.17+.09*Math.sin(t*2.1)+alert*.36)
    for(const [i,[a,b]] of legs.entries()) {
      // The loaded foot stays at the same point on the bank while the shoulder passes it.
      const u=(d/1.92+[0,.5,.74,.24][i])%1
      const dz=(u-.31-smooth(u,.62,1))*1.92*Math.min(1,pace)
      const lift=u<.62?0:Math.sin((u-.62)*Math.PI/.38)*.19*pace
      steps[i].set(dz,floor(d-b-dz,side-a)-y+lift,(i<2?1:-1)*lift*.97)
    }
    mesh.position.set(x-ex,y-ey,z-ez)
    mesh.updateMatrixWorld()
  })
  return ()=>{ off(); release(root) }
}
