import { FrontSide, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, type DataTexture } from 'three'
import type { Attach } from '../../core/site.ts'
import { attachLife } from '../../life/index.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { mount, sheet } from '../_kit-baharna/use.ts'
import { paintCity } from './paint.ts'
import { population } from './life.ts'
import { port, thal, thon } from './plan.ts'

// The two baskets of flame need a broader aureole than the lamps on the stairs.
const glow:MaterialFactory=()=>({
  side:FrontSide,discard:'bool clipped(){return false;}',
  vertex:`
    out float beacon;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      float size=instanceMatrix[1].y;
      beacon=step(4.,size);
      float d=length((modelViewMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz);
      p=transpose(mat3(modelViewMatrix))*p*max(1.,min(3.,d/(170.*size)));
    }`,
  surface:`
    in float beacon;
    uniform float uTime;
    float halo;
    vec3 surface() {
      vec2 q=vUv-.5;
      float r=dot(q,q);
      float d=length(vView);
      float fade=mix(1.-smoothstep(120.,480.,d),1.-smoothstep(370.,1590.,d),beacon);
      halo=(.44*exp(-88.*r)+.122*exp(-21.*r))*fade*(.93+.07*sin(uTime*.36));
      return vec3(2.42,.91,.19);
    }`,alpha:'halo',
})

export const attach:Attach=async rt=>{
  const preview=sheet(rt,[22,18.35,21,12,22,18.45,21,21,11])
  attachGarden(rt)
  await mount(rt,paintCity,{reveal:58,shutters:58,flower:41,potter:46,grazing:98,lantern:142,arcade:240,
    'foliage-rose':46,'foliage-lavender':46,'foliage-grass':48,'foliage-cypress':258})
  const data=new Uint16Array(((rt.textures.get('haloes/0/0') as DataTexture).image.data as Uint8Array).buffer)
  const n=data.length/4
  const halo=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial(),n+2)
  const add=(i:number,x:number,y:number,z:number,r:number)=>halo.setMatrixAt(i,new Matrix4().makeScale(r,r,r).setPosition(x,y,z))
  for(let i=0;i<n;i++) add(i,data[i*4]/128-180,data[i*4+1]/128,data[i*4+2]/128-180,2.84)
  add(n,thon[0],40,thon[1],31)
  add(n+1,thal[0],33,thal[1],27)
  await rt.gpu.mesh(halo,{site:rt.site,factory:glow})
  rt.root.add(halo)
  const people=await attachLife(rt,population())
  const distant=rt.root.getObjectByName('distant')!
  const near=rt.root.children.filter(m=>!['distant','thon','thal','still-water'].includes(m.name) && m!==halo)
  const levels=beforePlants(rt.gpu,({eye})=>{
    const d=Math.hypot(eye[0]-port.origin[0],eye[1],eye[2]-port.origin[2])
    distant.visible=d>638
    for(const m of near) m.visible=!distant.visible
  })
  return ()=>{
    preview?.()
    levels()
    people()
    halo.removeFromParent()
    halo.geometry.dispose()
    halo.material.dispose()
    halo.dispose()
  }
}
