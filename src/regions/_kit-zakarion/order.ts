import { InstancedMesh, Mesh, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'

// The renderer groups by material and would paint whole rooms behind the wall one stands at.
// Here what is near comes first, wide floors last, so that hidden faces fail the depth test.
export function nearestFirst(rt:SiteRuntime,wide:RegExp) {
  const centre=new Vector3()
  return beforePlants(rt.gpu,()=>{
    for(const pivot of rt.root.children) {
      const last=wide.test(pivot.name)
      pivot.traverseVisible(mesh=>{
        if(!(mesh instanceof Mesh)||mesh.material.transparent) return
        let sphere=mesh instanceof InstancedMesh?mesh.boundingSphere:mesh.geometry.boundingSphere
        if(!sphere) { mesh.geometry.computeBoundingSphere(); sphere=mesh.geometry.boundingSphere }
        const d=centre.copy(sphere!.center).applyMatrix4(mesh.matrixWorld).length()-.6*sphere!.radius
        mesh.renderOrder=last?-1:Math.round(Math.min(-2,-200+Math.max(0,d)))
      })
    }
  })
}
