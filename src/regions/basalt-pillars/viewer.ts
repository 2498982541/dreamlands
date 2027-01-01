import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { stableId } from '../../core/random.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { edge } from '../../render/extensions/water.ts'
import { ocean, waterfall } from '../../terrain/water.ts'
import { release, upload } from '../../travel/shapes.ts'
import { galley } from '../../vehicles/galley.ts'
import { painted } from '../../vehicles/paint.ts'
import { origin, west } from './range.ts'

// Isolated site views have no terrain. Use the world grids in their
// original frame so both rows meet at precisely the play-time brink.
export async function viewer({root,gpu,site}:SiteRuntime) {
  const sea=new Group()
  sea.position.set(...origin).negate()
  root.add(sea)
  for(const fall of [true,false]) {
    const mesh=new Mesh(fall?waterfall():ocean(),new MeshBasicMaterial())
    mesh.name=fall?'brink':'ocean'
    mesh.frustumCulled=false
    sea.add(mesh)
    await gpu.mesh(mesh,{site,factory:({uniforms})=>{
      uniforms.uId.value=stableId('world/'+mesh.name)
      return {
        vertex:`
          uniform vec3 uWorldEye;
          ${edge}
          void deform(inout vec3 p,inout vec3 n,inout vec3 t){
            p.z=clamp(uWorldEye.z+uv.y,-14336.,14336.);
            p.x=${fall?'brink(p.z)-uv.x':'max(uWorldEye.x+uv.x,brink(p.z))'};
            vUv=p.xz;
          }`,
        discard:'bool clipped(){ return false; }',side:DoubleSide,
        surface:`uniform sampler2D uNoise;
          vec3 surface(){
            float crest=texture(uNoise,vUv/vec2(400.,220.)).r;
            return vec3(.032,.061,.092)*(.28+crest);
          }`,
      }
    }})
  }
  gpu.frame.uRealm.value.set(1,0,0)
  const ship=galley(true)
  ship.root.position.set(west-17,-2,0)
  ship.root.rotation.set(-.17,Math.PI*.5,.045,'YXZ')
  ship.animate(1.72,1)
  root.add(ship.root)
  await upload(ship.root,gpu,site,painted())
  return ()=>{release(ship.root);release(sea)}
}
