import { DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Sphere, Vector3, type DataTexture, type Group } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { kindNames } from '../../flora/kinds.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { Frame } from '../../render/graph.ts'
import type { Drawable, SurfaceMaterial } from '../../render/material.ts'
import { library } from '../../flora/forest.ts'
import { sprouting, type Foliage } from './ink.ts'
import { kinds, record, type Kind } from './plan.ts'

interface Habit { near: [number,number,number]; spread?: number; reach: number; size: number; room: [number,number,number,number] }
const oak: Habit={ near:[9.5,21,46],spread:7,reach:120,size:19,room:[9,32,76,140] }
const cap: Habit={ near:[3.8,8.5,18],reach:64,size:.9,room:[70,190,360,900] }
const habits: Record<string,Habit>={
  arch:oak, bough:{ near:[10,21,42],spread:6,reach:105,size:16,room:[16,44,90,170] }, dead:{ near:[14,30,60],reach:120,size:8,room:[4,4,4,4] },
  log:{ near:[9,20,44],spread:3,reach:90,size:6,room:[4,4,4,4] }, rootwork:{ near:[6.5,14,28],spread:4,reach:70,size:7,room:[26,60,110,220] },
  crown:{ near:[28,64,135],reach:100,size:9.5,room:[40,120,400,3900] },
  bonnet:cap,puffball:cap,trumpet:cap,coral:cap,bracket:{ ...cap,reach:80 },
  fern:{ near:[5,10,19],reach:36,size:.9,room:[130,330,800,1700] }, moss:{ near:[4,9,18],reach:32,size:1,room:[160,420,1100,2100] },
  burrow:{ near:[9,20,44],reach:90,size:3,room:[13,13,13,13] },
}
const cell=16, across=64
// Four tenths of a second, in the thirty dream seconds that one of ours takes.
const change=12
const up=new Vector3(0,1,0)

export async function foliageOf({gpu}: SiteRuntime): Promise<Foliage> {
  const { leaves,spray }=(await library(gpu)).uniforms
  return { leaves,spray:spray.value[kindNames.indexOf('oak')] }
}

export async function levelsOf(rt: SiteRuntime,name: string,count: number,room: readonly number[],foliage: Foliage) {
  const factory=sprouting(name.split('-')[0],foliage), levels: (InstancedMesh & Drawable)[]=[]
  await Promise.all(Array.from({length:count},async (_,l)=> {
    const loaded=await rt.use(name+'/'+l,factory)
    const {geometry,material}=loaded.children[0] as Drawable
    const mesh=new InstancedMesh(geometry,material,room[l])
    mesh.name=name
    mesh.renderOrder=l-2 // near before far, trunks before the ground
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(room[l]*2).fill(1).map((x,i)=>i%2 ? x : 0),2)
    geometry.setAttribute('sprout',new InstancedBufferAttribute(new Float32Array(room[l]*4),4).setUsage(DynamicDrawUsage))
    mesh.frustumCulled=false
    mesh.matrixAutoUpdate=false
    mesh.count=1 // so that the upload can warm the program
    const offset=(material as SurfaceMaterial).uniforms.uOffset.value.toArray()
    await rt.gpu.mesh(mesh,{site:rt.site,chunk:{name,offset},factory,textures:rt.textures})
    mesh.count=0
    // The shade of moss is lost in the shade of the trees, and that of far mushrooms too.
    if (/^(fern|moss)/.test(name) || l>1 && /^(bonnet|puffball|trumpet|coral|bracket)/.test(name)) (material as SurfaceMaterial).caster.visible=false
    levels[l]=mesh
  }))
  return levels
}

// Thousands of plants, a few dozen draws. Each one picks its own level.
export async function grove(rt: SiteRuntime,parent: Group) {
  const parts=[...rt.textures].filter(([k])=>k.startsWith('grove-')).sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}))
    .map(([,t])=>(t as DataTexture).image.data as Uint8Array)
  const count=new DataView(parts[0].buffer,parts[0].byteOffset).getUint32(0,true)
  const all=new Uint8Array(4+count*record)
  parts.forEach((p,k)=>all.set(p.subarray(0,Math.min(999_996,all.length-k*999_996)),k*999_996))
  const view=new DataView(all.buffer)
  const kind=new Uint8Array(count), spot=new Float32Array(count*3), matrices=new Float32Array(count*16), sprouts=new Float32Array(count*2)
  const small: number[][]=[], large: number[][]=[]
  const m=new Matrix4(), q=new Quaternion(), r=new Quaternion(), p=new Vector3(), s=new Vector3(), axis=new Vector3()
  const present=new Set<number>()
  for (let i=0;i<count;i++) {
    const o=4+i*record
    const x=view.getInt16(o,true)/64, y=view.getInt16(o+2,true)/64, z=view.getInt16(o+4,true)/64
    const k=kind[i]=view.getUint8(o+8), scale=view.getUint8(o+10)/64, tx=view.getInt8(o+11)/127, tz=view.getInt8(o+12)/127
    present.add(k)
    q.setFromAxisAngle(up,view.getUint8(o+9)/256*Math.PI*2)
    if (tx || tz) q.multiply(r.setFromAxisAngle(axis.set(tx,0,tz).normalize(),Math.hypot(tx,tz)))
    m.compose(p.set(x,y,z),q,s.setScalar(scale)).toArray(matrices,i*16)
    spot.set([x,y,z],i*3)
    sprouts[i*2]=view.getInt16(o+6,true)/64
    sprouts[i*2+1]=view.getUint8(o+13)/256
    const at=Math.floor(z/cell+across/2)*across+Math.floor(x/cell+across/2)
    ;((/^(fern|moss)/.test(kinds[k]) ? small : large)[at]??=[]).push(i)
  }
  const foliage=await foliageOf(rt)
  // The film sees every plant in its finest form from much further off, and has room for all of them.
  const wide=Math.max(1,rt.gpu.quality.lodScale/1.25), amount=new Uint32Array(256)
  for (const k of kind) amount[k]++
  const stands: { habit: Habit; levels: (InstancedMesh & Drawable)[]; far: boolean; soft: boolean }[]=[]
  await Promise.all([...present].map(async k=> {
    const name=kinds[k] as Kind, own=habits[name.split('-')[0]], n=amount[k]
    // Trunks, roots and crowns are big enough to be seen changing their form.
    const soft=wide===1 && name!=='crown-1' && /^(arch|bough|dead|log|rootwork|burrow|crown)/.test(name)
    const habit: Habit=wide===1 ? own : {...own,near:own.near.map(d=>d*wide) as Habit['near'],reach:own.reach*wide,room:[n,n,n,n]}
    // One between two forms takes a place in both, so the big ones have some places to spare.
    const levels=await levelsOf(rt,name,4,soft ? habit.room.map(r=>Math.ceil(r*1.3)) : habit.room,foliage)
    for (const mesh of levels) parent.add(mesh)
    stands[k]={ habit,levels,soft,far:name.startsWith('crown') || name.startsWith('arch') }
  }))

  const frustum=new Frustum(), projection=new Matrix4(), ball=new Sphere(), last=new Vector3(Infinity), facing=new Vector3(), now=new Vector3()
  const [east,level,south]=rt.site.origin
  const near: number[]=[], distance=new Float32Array(across*across)
  // Which form each plant had in the last list, which one it left, and when.
  const form=new Uint8Array(count), before=new Uint8Array(count), since=new Float32Array(count), stamp=new Uint32Array(count)
  let build=1, time=0
  function put(mesh: InstancedMesh,n: number,reach: number,form: number) {
    const c=mesh.count, to=mesh.instanceMatrix.array, from=n*16
    for (let b=0;b<16;b++) to[c*16+b]=matrices[from+b]
    const sp=mesh.geometry.attributes.sprout.array
    sp[c*4]=sprouts[n*2]; sp[c*4+1]=sprouts[n*2+1]; sp[c*4+2]=form; sp[c*4+3]=reach
    mesh.count=c+1
  }
  function gather(cells: number[][],reach: number,ex: number,ey: number,ez: number,px: number,py: number,pz: number,sky: number) {
    const i0=Math.max(0,Math.floor((ex-reach)/cell+across/2)), i1=Math.min(across-1,Math.floor((ex+reach)/cell+across/2))
    const j0=Math.max(0,Math.floor((ez-reach)/cell+across/2)), j1=Math.min(across-1,Math.floor((ez+reach)/cell+across/2))
    near.length=0
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const at=j*across+i
      if (!cells[at]) continue
      distance[at]=Math.hypot((i+.5-across/2)*cell-ex,(j+.5-across/2)*cell-ez)
      if (distance[at]<=reach+12) near.push(at)
    }
    // Nearest first, so that what a trunk hides is not painted before it.
    for (const at of near.sort((a,b)=>distance[a]-distance[b])) {
      const list=cells[at]
      for (const n of list) {
        const x=spot[n*3], y=spot[n*3+1], z=spot[n*3+2], {habit,levels,soft,far:tall}=stands[kind[n]]
        const seen=Math.hypot(x-ex,y-ey,z-ez), d=Math.min(seen,Math.hypot(x-px,y-py,z-pz)+1.5)
        if (d>(tall ? habit.reach+(levels[0].name.startsWith('crown') ? sky : sky*.06) : habit.reach)) continue
        ball.center.set(x-ex,y-ey,z-ez)
        ball.radius=habit.size+1.6+d*.07
        if (!frustum.intersectsSphere(ball)) continue
        // Under the roof its leaves are only black. Their shape is seen from the plain.
        // From out there the first trunks stand in their own shadow and need less.
        // The roots of an oak reach far beyond its middle. What lies at the feet is not twelve metres away.
        const d1=sky<200 ? Math.max(0,d-(habit.spread ?? 0)) : d*2.2
        // The back rows only fill gaps on the skyline.
        if (sky>=200 && d>230 && sprouts[n*2+1]>.45) continue
        const turns=soft && sky<200, known=turns && stamp[n]===build-1
        let l=levels[0].name==='crown-1' && sky<200 ? 3 : d1<habit.near[0] ? 0 : d1<habit.near[1] ? 1 : d1<habit.near[2] ? 2 : 3
        // A step back and forth on the line must not set a plant changing again.
        if (known) for (l=0;l<3 && d1>=habit.near[l]+(form[n]>l ? -.6 : .6);) l++
        while (l<3 && levels[l].count>=habit.room[l]) l++
        if (levels[l].count>=habit.room[l]) continue
        if (turns) {
          if (!known) since[n]=0
          else if (form[n]!==l) { before[n]=form[n]; since[n]=time }
          form[n]=l
          stamp[n]=build
          // While it changes it is drawn in both forms, and the shader shares the pixels between them.
          const old=levels[before[n]]
          if (since[n] && time-since[n]<change && old.count<old.instanceMatrix.count) {
            put(old,n,habit.reach,-since[n])
            put(levels[l],n,habit.reach,since[n])
            continue
          }
        }
        put(levels[l],n,habit.reach,1)
      }
    }
  }
  function step(f: Frame) {
    if (f.frame!==rt.site.frame) return
    const {camera,eye,uniforms}=f, u=uniforms.uDreamer.value
    camera.getWorldDirection(now)
    // The lists keep a margin, so a small move or turn draws from the last ones.
    if (last.distanceToSquared(ball.center.set(...eye))<.8 && facing.dot(now)>.9985) return
    // After a leap everything is new, and nothing is seen to change.
    build+=last.distanceToSquared(ball.center)>36 ? 2 : 1
    time=uniforms.uTime.value
    last.set(...eye)
    facing.copy(now)
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth)
    for (const stand of stands) if (stand) for (const mesh of stand.levels) mesh.count=0
    const ex=eye[0]-east, ey=eye[1]-level, ez=eye[2]-south
    const [px,py,pz]=u.w>0 ? [ex+u.x,ey+u.y,ez+u.z] : [ex,ey,ez]
    // Out on the plain only the leaves and the first trunks count, but from far away.
    const sky=wide>1 && ey>14 ? 1300 : 1300*Math.max(0,1-uniforms.uClimate.value.y*1.6)
    gather(large,122*wide+sky,ex,ey,ez,px,py,pz,sky)
    gather(small,44*wide,ex,ey,ez,px,py,pz,0)
    let bytes=0
    for (const stand of stands) if (stand) for (const mesh of stand.levels) bytes+=mesh.count*80
    if (!bytes) return
    for (const stand of stands) if (stand) for (const mesh of stand.levels) {
      mesh.visible=mesh.count>0
      if (!mesh.count) continue
      for (const [a,n] of [[mesh.instanceMatrix,16],[mesh.geometry.attributes.sprout as InstancedBufferAttribute,4]] as const) {
        a.clearUpdateRanges()
        a.addUpdateRange(0,mesh.count*n)
        a.needsUpdate=true
      }
    }
  }
  const stop=beforePlants(rt.gpu,step)
  return ()=> {
    stop()
    for (const stand of stands) if (stand) for (const mesh of stand.levels) {
      mesh.removeFromParent()
      ;(mesh.material as SurfaceMaterial).dispose()
      mesh.dispose()
    }
  }
}
export { Mesh }
