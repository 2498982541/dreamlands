import { Frustum, Group, Matrix4, Sphere, Vector3, type Object3D } from 'three'
import type { FrameId, Vec3 } from '../core/frames.ts'
import { random } from '../core/random.ts'
import type { Ground, SiteDef } from '../core/site.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'
import type { Fields as Land } from '../terrain/shader.ts'
import { parcelAt, sides, tilled, type Parcel } from './fields.ts'
import { awaitPlants, stand } from './forest.ts'
import { habit, individuals, kindNames, type Kind } from './kinds.ts'
import { propNames, propRow, scattered, type PropName } from './props.ts'
import { row, write } from './rows.ts'
import { plots as footprints } from './plots.ts'
import { turf } from './turf.ts'

interface Region { palette:number; impasto:number; carved:number; sublime:number }
export interface Fields {
  land?:Land // the maps of the terrain, where there is one
  sample(frame:FrameId,x:number,z:number): Ground & { normal:Vec3; hasGround:boolean; nightfall:number }
  water(frame:FrameId,x:number,z:number): {depth:number}|null
  realm(frame:FrameId,zone:string,x:number,z:number,result:Region): Region
}
type Footprint=Pick<SiteDef,'radius'|'frame'|'origin'>
type Spot=ReturnType<Fields['sample']>

const blocks=propNames.map(n=>({boulder:.82,block:.8} as Partial<Record<PropName,number>>)[n]??0)
const cell=48, reach=33, side=2*reach+1
const smooth=(a:number,b:number,x:number)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t) }
// Woods, clearings and heaths are larger than a cell and agree across it.
const wave=(x:number,z:number,k:number)=>
  .5+.25*(Math.sin(x/k+2.1*Math.sin(z/(k*1.7)))+Math.sin(z/(k*.83)+1.7*Math.sin(x/(k*1.31)+2)))

const pick=<T>(list:readonly T[],r:number)=>list[Math.min(list.length-1,Math.floor(r*list.length))]
const lowland:readonly Kind[]=['oak','ash','elm','oak','birch','elm']
const highland:readonly Kind[]=['pine','larch','pine','birch','thorn']
const south:readonly Kind[]=['umbrella','olive','cypress','umbrella','olive','thorn']
const [,,,parg,oukranos]=tilled

function kindOf(x:number,z:number,g:Spot,area:Region,u:number,a:number):Kind {
  const near=([p,q,r]:readonly [number,number,number])=>Math.hypot(x-p,z-q)<r
  if(Math.hypot(x-1200,z-895)<900) return u<.8 ? 'gold-ginkgo' : 'ginkgo'
  if(area.carved>.5 && !near(parg)) return u<.45 ? 'thorn' : u<.8 ? 'pine' : 'oak'
  if(g.height>250 || g.height>120 && g.normal[1]<.90) return g.height>420 ? u<.6 ? 'larch' : 'pine' : pick(highland,u)
  if(near(parg)) return u<.45 ? 'parasol' : pick(lowland,a)
  if(near(oukranos) && u<.16) return 'lamp'
  if(g.wetness>.70) return u<.55 ? 'willow' : u<.72 ? 'poplar' : u<.86 ? 'birch' : 'ash'
  if(x< -2800 && g.height<120 || x>1500 && z>1400) return pick(south,u)
  // Stands of one kind, with strangers among them.
  return u<.72 ? pick(lowland,wave(x+900,z,71)) : pick(lowland,a)
}

export async function groundCover(gpu:Resources,parent:Object3D,site:SiteDef,fields:Fields,sites:readonly Footprint[],initial:Vec3,initialFrame:FrameId) {
  const viewer=new Vector3(...initial), feet=viewer.clone(), root=new Group()
  root.name='cover-land'
  const frame='surface'
  const standing=sites.filter(s=>s.frame===frame)
  const [trees,props,laid,grass]=await Promise.all([
    stand(gpu,site,root,true),scattered(gpu,site,root,viewer),footprints(gpu),
    fields.land && turf(gpu,site,root,fields.land,(x,z)=>fields.sample(frame,x,z).height),
  ])
  parent.add(root)

  // Every cell remembers its trees and its stones for as long as it lies in reach.
  const most=52
  const treeRows=new Float32Array(side*side*most*row), propRows=new Float32Array(side*side*most*propRow), propKinds=new Uint8Array(side*side*most)
  const treeCount=new Uint8Array(side*side), propCount=new Uint8Array(side*side)
  const columns=new Int32Array(side*side).fill(-999999), rows=new Int32Array(side*side), high=new Float32Array(side*side), low=new Float32Array(side*side)
  const order=Array.from({length:side*side},(_,i)=>[i%side-reach,Math.floor(i/side)-reach] as const)
    .filter(([x,z])=>Math.hypot(x,z)<=reach+.5).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
  const at=(x:number,z:number)=>((z%side+side)%side)*side+(x%side+side)%side
  const weights={palette:0,impasto:0,carved:0,sublime:0}
  const inside=(x:number,z:number,margin:number)=>{
    for(const s of standing) if((x-s.origin[0])**2+(z-s.origin[2])**2<(s.radius+margin)**2) return true
    return false
  }
  const near=(x:number,z:number,r:number)=>laid.built(x,z)||laid.built(x+r,z)||laid.built(x-r,z)||laid.built(x,z+r)||laid.built(x,z-r)
  const dry=(x:number,z:number)=>!(( fields.water(frame,x,z)?.depth ?? -1)>=-.2)

  function plant(cx:number,cz:number,k:number) {
    const rng=random('land/'+cx+'/'+cz)
    treeCount[k]=propCount[k]=0
    high[k]=-1e9
    low[k]=1e9
    const x0=cx*cell,z0=cz*cell
    const note=(y:number)=>{ high[k]=Math.max(high[k],y); low[k]=Math.min(low[k],y) }
    // From a kilometre away the ground is drawn with points 32 m apart, which cut a sharp crest off.
    // What grows there would hang in the sky.
    const crest=(x:number,z:number,y:number)=>y>60&&
      4*(y-8)>[[32,0],[-32,0],[0,32],[0,-32]].reduce((sum,[a,b])=>sum+fields.sample(frame,x+a,z+b).height,0)
    function tree(kind:Kind,x:number,z:number,g:Spot,size:number,dark=0) {
      if(treeCount[k]>=most||crest(x,z,g.height)) return
      note(g.height)
      const lean=Math.sqrt(Math.max(0,1/g.normal[1]**2-1))
      write(treeRows,(k*most+treeCount[k]++)*row,{kind,x,y:g.height-.05-.3*lean,z,yaw:rng()*6.283,size,individual:Math.floor(rng()*individuals),tint:rng(),dark})
    }
    function prop(name:PropName,x:number,z:number,g:Spot,size:number,yaw=rng()*6.283,sunk=0) {
      if(propCount[k]>=most) return
      note(g.height)
      const i=k*most+propCount[k]++, [nx,ny,nz]=g.normal
      propKinds[i]=propNames.indexOf(name)
      propRows.set([x,g.height-sunk,z,size,yaw,-nx/ny,-nz/ny,.78+.44*rng()],i*propRow)
    }
    // Room for the traveller and for whoever looks over their shoulder.
    const open=(x:number,z:number,r:number)=>fields.sample(frame,x+r,z).hasGround&&fields.sample(frame,x-r,z).hasGround&&
      fields.sample(frame,x,z+r).hasGround&&fields.sample(frame,x,z-r).hasGround

    const plots=new Map<string,Parcel>()
    if(tilled.some(([x,z,r])=>Math.hypot(x0-x,z0-z)<r+200)) for(let j=-1;j<=3;j++) for(let i=-1;i<=3;i++) {
      const p=parcelAt(x0+i*24,z0+j*24)
      if(p) plots.set(p.column+'/'+p.row,p)
    }
    // No one tills the lands of dread.
    if(fields.realm(frame,'ground',x0+24,z0+24,weights).carved>.02) plots.clear()
    for(const p of plots.values()) {
      if(p.border==='open') continue
      const fence=p.border==='wall'
      for(const [x,z,yaw] of sides(p,fence ? 2.5 : 2.1)) {
        if(x<x0||z<z0||x>=x0+cell||z>=z0+cell||inside(x,z,1)) continue
        const g=fields.sample(frame,x,z)
        if(!g.hasGround||g.normal[1]<.88||g.ground==='silt'||g.ground==='road'||g.wetness>.92||!dry(x,z)) continue
        if(fence) { if(rng()>.05) prop('wall',x,z,g,1.02+.1*rng(),yaw,.10) }
        else if(rng()<.055&&open(x,z,4)) tree(pick(lowland,rng()),x,z,g,.62+.35*rng())
        else tree(rng()<.93?'hawthorn':'gorse',x,z,g,.85+.4*rng())
      }
    }

    for(let j=0;j<6;j++) for(let i=0;i<6;i++) {
      const x=x0+(i+.08+.84*rng())*8, z=z0+(j+.08+.84*rng())*8, u=rng(), a=rng(), w=rng(), s=rng()
      if(near(x,z,1.2)) continue
      const g=fields.sample(frame,x,z)
      if(!g.hasGround||g.excluded||g.ground==='road'||g.nightfall>.03||g.normal[1]<.60||g.height>640) continue
      if(!dry(x,z)) continue
      if(inside(x,z,4)) {
        // Whoever laid out a place has chosen its trees and boulders. Small stones lie about everywhere.
        if(w<.05) prop('stone',x,z,g,.10+.18*s*s,undefined,.03)
        continue
      }
      const area=fields.realm(frame,'ground',x,z,weights), plot=area.carved>.02 ? undefined : parcelAt(x,z)
      const slope=Math.sqrt(1/g.normal[1]**2-1), bare=g.ground==='stone'||g.ground==='basalt'||g.ground==='dead'
      const north=smooth(-2300,-3300,z)
      // Scree gathers under steep faces, boulders lie on the heath.
      const rocky=(bare ? .34 : 0)+.20*smooth(.16,.5,slope)+.05*smooth(.60,.8,wave(x,z,130))
      if(!plot && w<rocky && g.ground!=='sand') {
        const big=s**5
        if(s>.62) prop(pick(['boulder','block','slab','boulder'] as const,a),x,z,g,.45+2.5*big*(bare||slope>.3?1:.55),undefined,.18+.5*big)
        for(let n=0;n<3;n++) {
          const p=x+(rng()-.5)*7,q=z+(rng()-.5)*7,h=fields.sample(frame,p,q)
          if(h.hasGround&&h.ground!=='road') prop('stone',p,q,h,.10+.26*rng()**2,undefined,.03)
        }
      } else if(!plot && w<rocky+.035 && !north) prop('stone',x,z,g,.12+.2*s,undefined,.03)
      if(bare&&w<.9||g.ground==='sand'||g.ground==='snow'||g.ground==='silt') continue
      const size=(.72+.42*s)*(1-.35*smooth(260,560,g.height))
      const forest=g.ground==='forest'
      let share=forest ? .56 : 0
      if(plot) {
        if(plot.crop==='copse') share=.62
        else {
          const [px,pz]=[x-Math.round(x/22)*22,z-Math.round(z/22)*22]
          if(plot.crop==='pasture'&&u<.022&&Math.hypot(px,pz)<14) {
            // A flock keeps together and mostly eats.
            for(let n=0;n<6;n++) {
              const p=x+(rng()-.5)*15,q=z+(rng()-.5)*15,h=fields.sample(frame,p,q)
              if(h.hasGround&&h.ground!=='road'&&h.normal[1]>.9&&parcelAt(p,q)?.crop==='pasture') prop(rng()<.72?'grazing':'sheep',p,q,h,(n===0?.59:.92)+.2*rng())
            }
          }
          if(plot.crop==='stubble'&&(i+j)%2===0&&u<.8&&slope<.3) prop('stook',x,z,g,.95+.15*s)
          share=plot.crop==='pasture' ? .010 : .003
        }
      } else if(!forest) {
        const grove=smooth(.70,.86,wave(x,z,167)+.10*(wave(z,x,41)-.5))
        share=Math.max(.014,.50*grove,g.wetness>.68?.085:0)*(1-.8*north)*(area.carved>.5?.35:1)
        share*=1-.6*smooth(.45,.9,slope)
      }
      if(u>=share||!open(x,z,g.ground==='forest'?3:4.5)) {
        // Bushes and brambles gather at the foot of woods and on slopes.
        if(!plot&&u<share+.028+.05*smooth(.55,.75,wave(x,z,60))) tree(w<.55?'hawthorn':w<.8?'gorse':'thorn',x,z,g,.55+.5*s,area.carved)
        continue
      }
      tree(kindOf(x,z,g,area,rng(),a),x,z,g,size,area.carved)
    }
  }

  let lastX=Infinity,lastZ=Infinity,cursor=0
  function next() {
    const cx=Math.floor(feet.x/cell),cz=Math.floor(feet.z/cell)
    if(cx!==lastX||cz!==lastZ) { lastX=cx; lastZ=cz; cursor=0 }
    while(cursor<order.length) {
      const [a,b]=order[cursor++], x=cx+a,z=cz+b,k=at(x,z)
      if(columns[k]===x&&rows[k]===z) continue
      columns[k]=x
      rows[k]=z
      plant(x,z,k)
      return true
    }
    return false
  }
  if(initialFrame===frame) for(let i=0;i<700&&next();i++);

  // The cells next to the feet come first. Without them the ground there is still bare.
  const unplanted=awaitPlants(gpu,()=>root.visible&&cursor<80)

  const frustum=new Frustum(), projection=new Matrix4(), sphere=new Sphere(), direction=new Vector3()
  const lastDirection=new Vector3(), lastEye=new Vector3(Infinity,0,0), turfDirection=new Vector3(), turfEye=new Vector3(Infinity,0,0)
  function submit() {
    const x=Math.floor(viewer.x/cell),z=Math.floor(viewer.z/cell)
    props.clear()
    trees.update(treeRows,viewer,viewer,take=>{
      for(const [a,b] of order) {
        const k=at(x+a,z+b)
        if(columns[k]!==x+a||rows[k]!==z+b||high[k]<low[k]) continue
        const px=(x+a+.5)*cell-viewer.x,pz=(z+b+.5)*cell-viewer.z,range=Math.hypot(px,pz)
        sphere.center.set(px,(high[k]+low[k])*.5+7-viewer.y,pz)
        // The picture is good for the next few steps and a small turn.
        sphere.radius=cell*.75+(high[k]-low[k])*.5+14+.09*range
        if(range>72&&!frustum.intersectsSphere(sphere)) continue
        for(let i=0;i<treeCount[k];i++) take((k*most+i)*row)
        for(let i=0;i<propCount[k];i++) {
          const j=k*most+i
          props.take(propKinds[j],j*propRow,Math.hypot(propRows[j*propRow]-viewer.x,propRows[j*propRow+1]-viewer.y,propRows[j*propRow+2]-viewer.z)/gpu.quality.lodScale)
        }
      }
    })
    props.flush(propRows)
  }

  const stop=beforePlants(gpu,f=>{
    const surface=f.frame===frame, roofed=!gpu.film&&gpu.frame.uClimate.value.y===1
    root.visible=surface&&!roofed
    if(!surface&&f.frame!=='threshold') return
    viewer.set(...f.eye)
    feet.copy(site.id==='traveller' ? gpu.frame.uTraveller.value : viewer)
    const until=performance.now()+.6
    let changed=false
    while(performance.now()<until&&next()) changed=true
    if(!root.visible) { lastEye.x=turfEye.x=Infinity; return }
    grass?.move(viewer,feet)
    f.camera.getWorldDirection(direction)
    projection.multiplyMatrices(f.camera.projectionMatrix,f.camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection,f.camera.coordinateSystem,f.camera.reversedDepth)
    const turned=turfEye.distanceToSquared(viewer)>.8||turfDirection.dot(direction)<.9985
    if(turned) {
      turfEye.copy(viewer)
      turfDirection.copy(direction)
    }
    grass?.update(frustum,turned)
    const waiting=trees.waiting||props.waiting||changed&&cursor<order.length
    // A busy queue must not keep a near tree in its far form after its body has arrived.
    if(lastEye.distanceToSquared(viewer)<(waiting?4:16)&&lastDirection.dot(direction)>.9976&&!trees.due&&!(waiting&&gpu.queue.pendingCount===0)) {
      // Only the origin of the picture moves with the eye.
      trees.eye.copy(viewer)
      trees.offset.copy(viewer)
      return
    }
    lastEye.copy(viewer)
    lastDirection.copy(direction)
    submit()
  })
  function push(p:Vector3,x:number,y:number,z:number,r:number,tall:number) {
    const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
    if(d>=r||d===0||p.y>y+tall||p.y<y-1.5) return
    p.x=x+dx*r/d
    p.z=z+dz*r/d
  }
  function fend(land:FrameId,p:Vector3,girth:number) {
    if(land!==frame) return
    // Stems lean over the border of their cell.
    for(let j=-1;j<=1;j+=2) for(let i=-1;i<=1;i+=2) {
      const cx=Math.floor((p.x+2.5*i)/cell),cz=Math.floor((p.z+2.5*j)/cell),k=at(cx,cz)
      if(columns[k]!==cx||rows[k]!==cz) continue
      for(let n=0;n<treeCount[k];n++) {
        const o=(k*most+n)*row,{solid}=habit(kindNames[Math.floor(treeRows[o+5]/individuals)])
        if(solid) push(p,treeRows[o],treeRows[o+1],treeRows[o+2],solid*treeRows[o+3]+girth,3)
      }
      for(let n=0;n<propCount[k];n++) {
        const o=(k*most+n)*propRow,size=propRows[o+3],stop=blocks[propKinds[k*most+n]]
        if(stop&&size>.55) push(p,propRows[o],propRows[o+1],propRows[o+2],stop*size+girth,.6*size)
      }
    }
  }
  return Object.assign(()=>{
    stop()
    unplanted()
    trees.dispose()
    props.dispose()
    grass?.dispose()
    root.removeFromParent()
  },{fend})
}
