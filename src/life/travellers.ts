import { Group, Vector3 } from 'three'
import type { Frame } from '../render/graph.ts'
import type { load } from './animation.ts'
import { write, type Actor } from './motion.ts'

type Book=Awaited<ReturnType<typeof load>>

// On the road the whole string has to be visible well beyond the street crowd's cutoff.
export function travellers(...books:Book[]) {
  const root=new Group()
  const point=new Vector3(), last=new WeakMap<Actor,Vector3>()
  const layers=books.flatMap(book=>book.levels)
  for(const {mesh} of layers) {
    mesh.name='road-'+mesh.name
    root.add(mesh)
  }
  function start(f:Frame) {
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return false
    for(const {mesh,geometry,material} of layers) {
      mesh.visible=false
      geometry.instanceCount=0
      geometry.setDrawRange(0,0)
      material.uniforms.carvedWeight.value=+(f.site.realm.id==='carved')
    }
    return f.frame==='surface'
  }
  function draw(f:Frame,b:Actor,book:Book,l:number) {
    const {mesh,poses,geometry,material}=book.levels[l]
    mesh.visible=true
    const k=geometry.instanceCount++, motion=material.uniforms.travelDelta.value
    write(b,poses,16*k,l,f.eye,f.uniforms.uTraveller.value)
    point.set(b.x,b.y,b.z)
    if(!last.has(b)) last.set(b,point.clone())
    const previous=last.get(b)!
    if(previous.distanceToSquared(point)>4) previous.copy(point)
    previous.sub(point).toArray(motion,3*k)
    previous.copy(point)
    geometry.drawRange.count=Math.max(geometry.drawRange.count,b.model.levels[l].count)
  }
  return {root,start,draw,dispose(){
    root.removeFromParent()
    for(const b of books) b.dispose()
  }}
}
