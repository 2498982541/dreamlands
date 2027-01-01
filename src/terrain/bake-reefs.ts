import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { heavy } from '../../tools/heavy.ts'
import { readBinary } from '../../tools/bake/binary.ts'
import { siteIds } from '../../tools/bake/sites.ts'
import { step } from '../../tools/bake/step.ts'
import { bakedTerrain } from '../../tools/world/runtime.ts'
import type { AssetManifest } from '../core/assets.ts'
import { localToFrame } from '../core/coordinates.ts'
import { reefCell, reefKey } from './reefs.ts'

// From the keel to the rail, with the swell.
const low=-4, high=5

using _slot=await heavy()
const dirs=siteIds.filter(id=>!id.startsWith('_')).map(id=>'build/assets/sites/'+id+'/').filter(d=>existsSync(d+'manifest.json'))
step('reefs',['src/terrain/{bake-reefs,reefs}.ts','build/world-composition.json',...dirs.map(d=>d+'manifest.json')],()=>{
  const {depth}=bakedTerrain('build/assets/world')
  const cells=new Set<number>(), dry=new Set<number>()
  function mark(x:number,z:number) {
    const key=reefKey(x,z)
    if(cells.has(key) || dry.has(key)) return
    const a=Math.floor(x/reefCell)*reefCell, b=Math.floor(z/reefCell)*reefCell
    const wet=[0,.5,1].some(u=>[0,.5,1].some(v=>depth(a+u*reefCell,b+v*reefCell)>0))
    ;(wet ? cells : dry).add(key)
  }
  function face(a:Vector3,b:Vector3,c:Vector3) {
    if(Math.min(a.y,b.y,c.y)>high || Math.max(a.y,b.y,c.y)<low) return
    const ab=a.distanceTo(b), bc=b.distanceTo(c), ca=c.distanceTo(a), long=Math.max(ab,bc,ca)
    if(long<reefCell/3) return mark((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3)
    const [p,q,r]=long===ab ? [a,b,c] : long===bc ? [b,c,a] : [c,a,b]
    const m=p.clone().add(q).multiplyScalar(.5)
    face(p,m,r)
    face(m,q,r)
  }
  for(const dir of dirs) {
    const site:AssetManifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
    if(site.frame!=='surface') continue
    const place=new Matrix4().makeRotationY(site.yaw).setPosition(...localToFrame(site,[0,0,0]))
    for(const {path} of site.colliders) {
      const xyz=new Float32Array(Uint8Array.from(readBinary(dir+path)).buffer)
      for(let i=0;i<xyz.length;i+=9) {
        const [a,b,c]=[0,3,6].map(k=>new Vector3().fromArray(xyz,i+k).applyMatrix4(place))
        face(a,b,c)
      }
    }
  }
  const file='build/assets/world/reefs.json'
  writeFileSync(file,JSON.stringify([...cells].sort((a,b)=>a-b)))
  console.log(cells.size,'cells of reef')
  return [file]
})
