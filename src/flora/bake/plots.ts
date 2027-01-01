import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { heavy } from '../../../tools/heavy.ts'
import { readBinary, writeBinary } from '../../../tools/bake/binary.ts'
import { siteIds } from '../../../tools/bake/sites.ts'
import { step } from '../../../tools/bake/step.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { instanceBytes, type AssetManifest } from '../../core/assets.ts'
import { localToFrame } from '../../core/coordinates.ts'
import { geometryOf, step as unit } from '../../core/mesh.ts'
import { plotCells, plotSide, plotStride } from '../plots.ts'

// Where something stands or lies on the land of the surface: one bit for each quarter of a
// metre that a wall, a floor, a step or a boat touches between the soil and a man's hip.
// Plants and loose stones do not count, the turf grows through them.
const loose=/^(foliage-|herbs|petal|meadow|windfall|grass|turf|sedge|rush|weed|reed|needles|hawthorn|roses|near-|withered|lilies|blossom|cloud|branches|flock|spray|gust|ivy|garland|leaf|fall|snow)|pebble|stone-\d|gravel|shingle|scree|flint|shards|splinter|debris|bristles|lighters|punt/
const low=.12, high=.85, cell=plotSide/plotCells

using _slot=await heavy()
const ids=siteIds.filter(id=>!id.startsWith('_') && existsSync('build/assets/sites/'+id+'/manifest.json'))
step('plots',['src/flora/bake/plots.ts','src/flora/plots.ts','build/assets/world/atlas.json','build/world-composition.json',...ids.map(id=>'build/assets/sites/'+id+'/manifest.json')],()=>{
  const {sample}=bakedTerrain('build/assets/world')
  type Tile={x:number;z:number;soil:Float32Array;bits:Uint8Array;used:boolean}
  let tiles=new Map<string,Tile>()
  const all=new Map<string,Tile>(), land=createHash('sha256')
  for(const f of ['src/flora/bake/plots.ts','src/flora/plots.ts','build/world-composition.json']) land.update(readFileSync(f))
  const ground=land.digest('hex').slice(0,16)
  mkdirSync('build/plots',{recursive:true})
  const n=plotSide+1
  function tileAt(x:number,z:number) {
    const i=Math.floor(x/plotSide), j=Math.floor(z/plotSide), key=i+'/'+j
    let t=tiles.get(key)
    if(!t) {
      const soil=new Float32Array(n*n)
      for(let b=0;b<n;b++) for(let a=0;a<n;a++) soil[b*n+a]=sample.height('surface',i*plotSide+a,j*plotSide+b)
      tiles.set(key,t={x:i,z:j,soil,bits:new Uint8Array(plotStride),used:false})
    }
    return t
  }
  function soilAt(x:number,z:number) {
    const t=tileAt(x,z), u=x-t.x*plotSide, v=z-t.z*plotSide, a=Math.floor(u), b=Math.floor(v), f=u-a, g=v-b, k=b*n+a
    return (t.soil[k]*(1-f)+t.soil[k+1]*f)*(1-g)+(t.soil[k+n]*(1-f)+t.soil[k+n+1]*f)*g
  }
  function face(ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number) {
    const mx=(ax+bx+cx)/3, mz=(az+bz+cz)/3, h=soilAt(mx,mz)
    const ab=(ax-bx)**2+(ay-by)**2+(az-bz)**2, bc=(bx-cx)**2+(by-cy)**2+(bz-cz)**2, ca=(cx-ax)**2+(cy-ay)**2+(cz-az)**2
    const long=Math.max(ab,bc,ca), slack=long<.05 ? 0 : 1.3*Math.sqrt(long)
    if(!(Math.min(ay,by,cy)<=h+high+slack && Math.max(ay,by,cy)>=h-low-slack)) return
    if(long<.05) {
      const t=tileAt(mx,mz), i=Math.floor((mx-t.x*plotSide)/cell), j=Math.floor((mz-t.z*plotSide)/cell), k=j*plotCells+i
      t.bits[k>>3]|=1<<(k&7)
      t.used=true
      return
    }
    if(long===ab) {
      const x=(ax+bx)/2,y=(ay+by)/2,z=(az+bz)/2
      face(ax,ay,az,x,y,z,cx,cy,cz)
      face(x,y,z,bx,by,bz,cx,cy,cz)
    } else if(long===bc) {
      const x=(bx+cx)/2,y=(by+cy)/2,z=(bz+cz)/2
      face(ax,ay,az,bx,by,bz,x,y,z)
      face(ax,ay,az,x,y,z,cx,cy,cz)
    } else {
      const x=(cx+ax)/2,y=(cy+ay)/2,z=(cz+az)/2
      face(ax,ay,az,bx,by,bz,x,y,z)
      face(x,y,z,bx,by,bz,cx,cy,cz)
    }
  }
  const p=new Vector3()
  for(const id of ids) {
    const dir='build/assets/sites/'+id+'/', site:AssetManifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
    if(site.frame!=='surface') continue
    // One changed place must not cost the tour of all the others.
    const cache='build/plots/'+id+'.bin', mark='build/plots/'+id+'.txt', stamp=ground+site.key
    if(existsSync(mark) && readFileSync(mark,'utf8')===stamp) { merge(Uint8Array.from(readBinary(cache))); continue }
    tiles=new Map()
    const began=performance.now()
    const place=new Matrix4().makeRotationY(site.yaw).setPosition(...localToFrame(site,[0,0,0]))
    function soup(xyz:ArrayLike<number>,index:ArrayLike<number>|undefined,m:Matrix4) {
      const count=index?.length ?? xyz.length/3, out=new Float64Array(xyz.length)
      for(let i=0;i<xyz.length;i+=3) p.set(xyz[i],xyz[i+1],xyz[i+2]).applyMatrix4(m).toArray(out,i)
      for(let i=0;i<count;i+=3) {
        const [a,b,c]=index ? [index[i]*3,index[i+1]*3,index[i+2]*3] : [i*3,i*3+3,i*3+6]
        face(out[a],out[a+1],out[a+2],out[b],out[b+1],out[b+2],out[c],out[c+1],out[c+2])
      }
    }
    for(const mesh of site.meshes) {
      // Authored parts are flames, veils and moving things. The houses of Ulthar are the exception.
      if(loose.test(mesh.name) || mesh.authored && !mesh.name.startsWith('shell-')) continue
      const pivot=place.clone().multiply(new Matrix4().makeTranslation(...mesh.position))
      const poses:Matrix4[]=mesh.cells ? mesh.cells.flatMap(c=>{
        const f=new Float32Array(Uint8Array.from(readBinary(dir+c.path)).buffer)
        return Array.from({length:c.bytes/instanceBytes},(_,i)=>pivot.clone().multiply(new Matrix4().fromArray(f,16*i)))
      }) : [pivot]
      for(const chunk of mesh.lods[0]) {
        const g=geometryOf(chunk,Uint8Array.from(readBinary(dir+chunk.path)).buffer), q=g.attributes.position.array
        const xyz=Float32Array.from(q,(v,i)=>v*unit+chunk.offset[i%3])
        for(const m of poses) soup(xyz,g.index!.array,m)
      }
    }
    // The trunks of the grove leave their own small ring.
    for(const c of site.colliders) if(c.name!=='grove') soup(new Float32Array(Uint8Array.from(readBinary(dir+c.path)).buffer),undefined,place)
    if(performance.now()-began>4000) console.log('  plots of',id,Math.round(performance.now()-began)+' ms')
    const own=pack(tiles)
    writeBinary(cache,own)
    writeFileSync(mark,stamp)
    merge(own)
  }
  const data=pack(all)
  mkdirSync('build/assets/plots',{recursive:true})
  writeBinary('build/assets/plots/plots.bin',data)
  console.log(all.size,'plots')
  return ['build/assets/plots/plots.bin']

  function pack(from:Map<string,Tile>) {
    const list=[...from.values()].filter(t=>t.used), data=new Uint8Array(4+list.length*(8+plotStride)), head=new Int32Array(data.buffer,0,1+2*list.length)
    head[0]=list.length
    for(const [i,t] of list.entries()) {
      head.set([t.x,t.z],1+2*i)
      data.set(t.bits,4+8*list.length+i*plotStride)
    }
    return data
  }
  function merge(data:Uint8Array) {
    const count=new Int32Array(data.buffer,0,1)[0], head=new Int32Array(data.buffer,4,2*count)
    for(let i=0;i<count;i++) {
      const [x,z]=head.subarray(2*i), key=x+'/'+z, bits=data.subarray(4+8*count+i*plotStride,4+8*count+(i+1)*plotStride), t=all.get(key)
      if(!t) all.set(key,{x,z,soil:new Float32Array(0),bits:bits.slice(),used:true})
      else for(let k=0;k<plotStride;k++) t.bits[k]|=bits[k]
    }
  }
})
