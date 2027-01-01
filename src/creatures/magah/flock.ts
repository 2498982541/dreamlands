import { DoubleSide, Group, MathUtils, Object3D, Vector3 } from 'three'
import type { SiteDef } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL, tools } from '../../render/realms/index.ts'
import type { Resources } from '../../render/resources.ts'
import { release, upload } from '../../travel/shapes.ts'
import { magah } from './model.ts'

// The outer shoots of the three orange trees on the roadside at Lake Yath.
const branches=[
  [1730.06,7.36,8224.05],[1729.37,7.6,8223.93],[1730.51,8.92,8224.10],
  [1736.20,7.77,8224.03],[1735.56,7.84,8224.35],[1736.87,9.70,8224.15],
  [1723.74,8.47,8222.89],[1722.63,9.84,8223.32],
]
const plumage:MaterialFactory=({object,uniforms})=>{
  uniforms.poses=object.userData.poses
  uniforms.stroke=object.userData.stroke
  uniforms.tool={value:tools.fur}
  return {
    side:DoubleSide,discard:'bool clipped(){return false;}',
    vertex:`
      in vec3 pigment;
      in float part;
      uniform mat4 poses[8];
      uniform vec4 stroke[8];
      mat2 turn(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        mat4 pose=poses[gl_InstanceID];
        vec4 beat=stroke[gl_InstanceID];
        float f=beat.x, phase=beat.y;
        vColour=pigment;
        vChart=p.xz;
        if(part==1.){
          float side=sign(p.x);
          vec3 rest=vec3(side*(.137+p.y-.24),.238+.36*p.z,.08-.81*(abs(p.x)-.1));
          float reach=abs(p.x)-.1;
          mat2 wing=turn(side*(.16+.86*sin(phase-.94*reach)));
          vec2 joint=vec2(.10*side,.24);
          p.xy=joint+wing*(p.xy-joint);
          n.xy=wing*n.xy;
          p=mix(rest,p,f);
          n=mix(vec3(side,.1,.16),n,f);
        } else if(part==2.) {
          mat2 fan=turn(.3*(1.-f)+.106*sin(phase*.5));
          p.yz=fan*(p.yz-vec2(.2,-.17))+vec2(.2,-.17);
          n.yz=fan*n.yz;
        } else if(part==3.) p.y+=.097*f;
        else if(part==4. || p.y>.29) {
          mat2 look=turn(beat.z*smoothstep(.29,.4,p.y));
          p.xz=look*(p.xz-vec2(0.,.24))+vec2(0.,.24);
          n.xz=look*n.xz;
        }
        p=(pose*vec4(p,1.)).xyz;
        n=normalize(mat3(pose)*n);
        t=normalize(cross(n,mat3(pose)*vec3(.02,0.,1.)));
      }`,
    surface:realmGLSL+`
      vec3 surface(){
        settle();
        vec3 n=normalize(vNormal);
        if(!gl_FrontFacing)n=-n;
        brush=.64;
        return aired(lightUp(Matter(vColour,.45,vec3(0.,0.,1.),.89,1.),n,n,normalize(vFlow),vChart));
      }`,
  }
}

export async function flock(gpu:Resources,site:SiteDef) {
  const root=new Group()
  root.name='road-orchard'
  const birds=[magah(true),magah(false)]
  for(const bird of birds) {
    bird.userData.poses={value:new Float32Array(branches.length*16)}
    bird.userData.stroke={value:new Float32Array(branches.length*4)}
    root.add(bird)
  }
  await upload(root,gpu,site,plumage)
  const body=new Object3D(), to=new Vector3()
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const [ex,ey,ez]=f.eye
    for(const bird of birds) {
      bird.visible=false
      bird.geometry.instanceCount=0
    }
    if(f.frame!=='surface' || Math.hypot(ex-1730,ez-8224)>370) return
    const t=f.uniforms.uTime.value/30, player=f.uniforms.uTraveller.value
    for(const [i,[x,y,z]] of branches.entries()) {
      const elapsed=(t+72-.29*i)%72
      const a=Math.min(1,elapsed/15)*Math.PI*2, radius=13+.59*i
      const air=MathUtils.smoothstep(elapsed,0,.42)*(1-MathUtils.smoothstep(elapsed,14.1,15))
      const phase=elapsed*(17.4+i*.175)+i*.97
      body.position.set(x+radius*(1-Math.cos(a))-ex,
        y+(.44+.14*i)*(1-Math.cos(a))+9*Math.sin(a*.5)+air*.088*Math.sin(phase)-ey,
        z-radius*Math.sin(a)-ez)
      to.set(player.x-x,0,player.z-z)
      const watch=(1-MathUtils.smoothstep(to.length(),3,12))*to.normalize().x
      const yaw= Math.PI-a+(1-air)*.68*Math.sin(i*4.26+2.3)
      body.rotation.set(air*(-.21*Math.cos(a*.5)+.08*Math.sin(phase)),yaw,.34*air,'YXZ')
      body.scale.setScalar(1.12+.11*Math.sin(4*i))
      body.updateMatrix()
      const bird=birds[body.position.length()<17 && birds[0].geometry.instanceCount<3?0:1]
      const k=bird.geometry.instanceCount++
      bird.visible=true
      body.matrix.toArray(bird.userData.poses.value,16*k)
      bird.userData.stroke.value.set([air,phase,(1-air)*(.71*watch+.36*Math.sin(2*t+i*3.25)),0],4*k)
    }
  })
  return ()=>{ off(); release(root) }
}
