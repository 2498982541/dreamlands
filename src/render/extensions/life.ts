import { Frustum, Matrix4, Sphere, Vector3 } from 'three'
import { load } from '../../life/animation.ts'
import type { Family } from '../../life/data.ts'
import { write, type Actor, type Motion } from '../../life/motion.ts'
import type { Frame, RenderExtension } from '../graph.ts'
import type { Resources } from '../resources.ts'
import type { SiteDef } from '../../core/site.ts'

type Batch=Awaited<ReturnType<typeof load>>
export const limit:Record<Family,number>={people:220,cat:220,gull:96,raven:96,camel:24,zebra:24}
const frustum=new Frustum(), projection=new Matrix4(), bounds=new Sphere()
const focus=new Vector3()

function inView(f:Frame,size:number) {
  if(frustum.intersectsSphere(bounds)) return true
  const sun=f.uniforms.uSun.value
  if(f.frame!=='surface' || sun.y<=0) return false
  // Retain an actor just outside the view whose shadow crosses the street.
  const reach=size/Math.max(.14,sun.y)
  bounds.center.addScaledVector(sun,-reach)
  bounds.radius+=reach
  return frustum.intersectsSphere(bounds)
}

function batcher(family:Family,assets:Batch) {
  const {levels}=assets, people=family==='people'
  const previous=new WeakMap<Actor,Vector3>()
  const list:Motion[]=[], visible:Actor[]=[]
  const radius=people ? 1.3 : family==='cat' ? .65 : 2.4
  function draw(f:Frame,t:number,near:Actor[] | undefined) {
    const eye=f.eye
    visible.length=0
    const hour=t%2880/120
    for(let i=0;i<list.length;i++) {
      const motion=list[i], {group,still,body:b}=motion
      if (group) {
        const {area,awake,count}=group
        const {x,y,z}=area.center
        bounds.center.set(x-eye[0],y-eye[1],z-eye[2])
        bounds.radius=area.radius+radius*1.04+(people?.87:.36)
        const asleep=awake && (awake[0]<awake[1] ? hour<awake[0] || hour>=awake[1] : hour<awake[0] && hour>=awake[1])
        if (asleep || b.frame!==f.frame || bounds.center.lengthSq()>(area.radius+(people?185:364))**2 ||
            !inView(f,radius)) {
          i+=count-1
          continue
        }
      }
      // Moving mounts follow the rider. Townspeople on distant loops need only 20 poses per second.
      const far=people && (b.x-eye[0])**2+(b.z-eye[2])**2>55**2
      const time=far ? Math.floor(t*20)/20 : t
      if (!still && (!people || motion.updated!==time)) {
        motion.move(time)
        motion.updated=time
      }
      if (b.frame!==f.frame || !b.visible) continue
      const dx=b.x-eye[0], dy=b.y-eye[1]+(people ? .87 : .36), dz=b.z-eye[2]
      const reach=people ? 185 : 350*b.size, square=dx*dx+dy*dy+dz*dz
      if (near && square<14**2 && family!=='camel' && family!=='zebra') near.push(b)
      if (square>=reach*reach) continue
      bounds.center.set(dx,dy,dz)
      bounds.radius=radius*b.size
      if (!inView(f,bounds.radius)) continue
      if (still && motion.updated!==time) {
        motion.move(time)
        motion.updated=time
      }
      b.distance=Math.sqrt(square)
      visible.push(b)
    }
    visible.sort((a,b)=>a.distance-b.distance)
    const count=Math.min(visible.length,limit[family])
    for (let l=0;l<4;l++) {
      const {mesh,geometry,material}=levels[l]
      if (!mesh.parent) f.scene.add(mesh)
      geometry.instanceCount=0
      geometry.setDrawRange(0,0)
      material.uniforms.carvedWeight.value=+(f.site.realm.id==='carved')
    }
    const cost=levels[3].limit
    let spare=(people ? 300000 : 180000)-cost*count
    for (let i=0;i<count;i++) {
      const b=visible[i]
      const d=b.distance/(radius*b.size*f.gpu.quality.lodScale)
      let l=d<7.5 ? 0 : d<18 ? 1 : d<36 ? 2 : 3
      if (people && count>90) l=Math.max(l,i<17 ? 0 : i<47 ? 1 : i<110 ? 2 : 3)
      while(l<3 && levels[l].limit-cost>spare) l++
      const {geometry,poses,limit}=levels[l]
      const last=previous.get(b)
      const shift=levels[l].material.uniforms.travelDelta.value, k=3*geometry.instanceCount
      shift[k]=last ? last.x-b.x : 0
      shift[k+1]=last ? last.y-b.y : 0
      shift[k+2]=last ? last.z-b.z : 0
      if(last) last.set(b.x,b.y,b.z)
      else previous.set(b,new Vector3(b.x,b.y,b.z))
      spare-=limit-cost
      write(b,poses,16*geometry.instanceCount++,l,eye,focus)
      geometry.drawRange.count=Math.max(geometry.drawRange.count,b.model.levels[l].count)
    }
    for(let i=0;i<4;i++) levels[i].mesh.visible=levels[i].geometry.instanceCount>0
  }
  return {family,list,draw,assets}
}

function system(gpu:Resources) {
  const cast:{people?:boolean; animals?:boolean; cats?:number; extra?:boolean}={}
  const pending=new Map<Family,{users:number; batch:Promise<ReturnType<typeof batcher>>}>()
  const active:ReturnType<typeof batcher>[]=[]
  let dreamer:Vector3|undefined, nearby:Actor[]|undefined
  async function add(site:SiteDef,family:Family,create:(models:Batch['models'])=>Motion[]) {
    let entry=pending.get(family)
    if (!entry) pending.set(family,entry={users:0,batch:load(gpu,site,family,limit[family]).then(data=>{
      const batch=batcher(family,data)
      active.push(batch)
      return batch
    })})
    // Counted before the wait: a site leaving must not take the family from under one arriving.
    entry.users++
    const {list,assets}=await entry.batch
    const members=create(assets.models)
    list.push(...members)
    if (cast.extra && family==='people') {
      const more=create(assets.models)
      for (let i=0;i<more.length;) {
        const count=more[i].group?.count??1
        if (!more[i].still && more[i].group) for (const m of more.slice(i,i+count)) {
          const move=m.move
          m.move=t=>move(t+3.7)
          members.push(m)
          list.push(m)
        }
        i+=count
      }
    }
    return ()=>{
      if (members.length) list.splice(list.indexOf(members[0]),members.length)
      if (!--entry.users) {
        assets.dispose()
        active.splice(active.findIndex(b=>b.assets===assets),1)
        pending.delete(family)
      }
    }
  }
  function render(f:Frame) {
    if (!active.length) return
    projection.multiplyMatrices(f.camera.projectionMatrix,f.camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection,f.camera.coordinateSystem,f.camera.reversedDepth)
    if (dreamer) focus.copy(dreamer)
    else focus.set(f.eye[0],f.eye[1],f.eye[2])
    if (nearby) nearby.length=0
    for (const batch of active) {
      if ((batch.family==='people' ? cast.people : cast.animals)===false) continue
      const time=batch.family==='cat' && cast.cats!==undefined ? cast.cats : f.uniforms.uTime.value/30
      batch.draw(f,time,nearby)
    }
  }
  return {cast,add,render,watch(point:Vector3,bodies:Actor[]){dreamer=point; nearby=bodies}}
}

const systems=new WeakMap<Resources,ReturnType<typeof system>>()
export const life=(gpu:Resources)=>systems.get(gpu)!
export default function install(gpu:Resources):RenderExtension {
  const residents=system(gpu)
  systems.set(gpu,residents)
  return {passes:[{
    stage:'shadow',render:residents.render,setSize(){},dispose(){ systems.delete(gpu) },
  }]}
}
