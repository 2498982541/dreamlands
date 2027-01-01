import { DoubleSide, Group, InstancedBufferGeometry, Mesh, MeshBasicMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SiteDef } from '../core/site.ts'
import { shantaks } from '../creatures/shantak/mount.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'
import { gaunt } from '../travel/models.ts'
import { release } from '../travel/shapes.ts'

async function procession(gpu:Resources,site:SiteDef) {
  const parts=gaunt().root.children as Mesh[]
  const g=mergeGeometries(parts.map(m=>m.geometry.applyMatrix4(m.matrix.makeTranslation(m.position))))
  const geometry=new InstancedBufferGeometry()
  geometry.index=g.index
  geometry.attributes=g.attributes
  geometry.instanceCount=4
  const row=new Mesh(geometry,new MeshBasicMaterial())
  row.frustumCulled=false
  row.name='road-gaunts'
  const beat={value:0}
  const material=await gpu.mesh(row,{site,factory({uniforms}){
    uniforms.beat=beat
    return {
      side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`
        uniform float beat;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          float i=float(gl_InstanceID)-1.5, r=abs(p.x);
          p.y+=.34*r*sin(beat-.3*r+1.1*i)+.02*r*r*sin(.5*beat+i);
          p.z+=.03*r*cos(beat-.3*r+i);
          p+=vec3(6.2*i,-3.2+.7*sin(2.3*i),1.5*i);
        }`,
      surface:`
        vec3 surface(){
          float rim=1.-abs(dot(normalize(vNormal),normalize(vView)));
          return vec3(.0006,.0008,.0012)+vec3(.043,.065,.086)*rim*rim*rim;
        }`,
    }
  }})
  material.caster.visible=false
  return {row,beat}
}

export async function heights(gpu:Resources,site:SiteDef) {
  const [brood,{row,beat}]=await Promise.all([shantaks(gpu,site),procession(gpu,site)])
  const birds=Array.from({length:5},()=>brood.create())
  const root=new Group()
  root.name='road-heights'
  root.add(row,...birds.map(b=>b.root))
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const [ex,ey,ez]=f.eye, t=f.uniforms.uTime.value/30
    const north=f.frame==='surface' && Math.hypot(ex-1850,ez+5650)<2260
    for(const [i,b] of birds.entries()) {
      b.root.visible=north
      if(!north) continue
      const a=(t-120*13.45)/18+i*.107
      const x=1672+207*(1-Math.cos(a)),z=-5650+339*Math.sin(a)
      b.root.position.set(x-ex,641-ey+53*(1-Math.cos(a))+6*Math.sin(a+i*.67),z-ez)
      b.root.rotation.set(-.025,Math.atan2(-207*Math.sin(a),-339*Math.cos(a)),.24*Math.cos(a),'YXZ')
      b.animate(t+i*.815,1)
      // The distant line need never pay for a rider's close-up.
      const levels=b.root.children[0].children
      if(levels[0].visible||levels[1].visible) {
        levels[0].visible=levels[1].visible=false
        levels[2].visible=true
      }
      b.root.updateMatrixWorld()
    }
    // One passage on a full-moon night, seen from the stones of Oriab's north-east shore.
    const s=t%(28*2880)-(24*13+21.7)*120
    row.visible=f.frame==='surface' && Math.abs(s)<115 && Math.hypot(ex-2136,ez-8388)<1200
    if(!row.visible) return
    const moon=f.uniforms.uMoon.value
    beat.value=4.2*t
    // Wings spread across the line of sight. They drift over the disc and then climb away.
    row.rotation.y=Math.atan2(-moon.x,-moon.z)
    row.position.set(2136-ex,2.6-ey,8388-ez).addScaledVector(moon,150)
    row.position.x-=moon.z*3.5*s
    row.position.z+=moon.x*3.5*s+.012*s*s
    row.position.y+=.012*s*s
    row.updateMatrixWorld()
  })
  return ()=>{ off(); release(root); brood.dispose() }
}
