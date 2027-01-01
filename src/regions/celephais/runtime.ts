import { shelters } from './depth.ts'
import { houseLevels, ranges } from '../../stream/cells.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { attachLife } from '../../life/index.ts'
import { population } from './life.ts'
import { glaze } from './kit/crystal.ts'
import { InstancedMesh, Vector3 } from 'three'
import { localToFrame } from '../../core/coordinates.ts'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import { sites } from '../../stream/registry.ts'
import { openSite, selectLod } from '../../stream/site.ts'
import { coast } from './coast.ts'
import { shade } from '../_kit-west/live.ts'
import { jet } from '../_kit-oukranos/jet.ts'
import { site as city } from './site.ts'
import { names, offset, type Quarter } from './plan.ts'

// Gameplay streams the quarters independently. Shots start with just the named site.
async function panorama({site,root,gpu,events}:SiteRuntime, view:number) {
  const eye=localToFrame(site,site.views[view].eye)
  const streams=await Promise.all(names.slice(1).map(async id=>{
    const s=openSite(id,gpu,events)
    const d=new Vector3(...eye).distanceTo(new Vector3(...sites[id].origin))
    s.rebase(eye,1)
    await s.request(selectLod(d,200,0,1))
    s.rebase(eye,1)
    s.root.position.set(...offset(id))
    s.root.rotation.y=0
    root.add(s.root)
    return s
  }))
  return ()=>{ for(const stream of streams) stream.dispose() }
}

// A cell may be several chunks in one version and a single one in the other. Both have the same first instance.
function sameCell(a:InstancedMesh,b:InstancedMesh) {
  const p=a.instanceMatrix.array, q=b.instanceMatrix.array
  return p[12]===q[12] && p[13]===q[13] && p[14]===q[14]
}

function levels({root}:SiteRuntime) {
  for(const pivot of root.children) {
    const name=pivot.name
    const house=name.startsWith('house-')
    const paired=house||name.startsWith('statue-')||name==='wall-24'
    const distance=house?4:name==='blind-bay'?14:paired?42:/^ornament-/.test(name)?12:
      /^(hall-|pendentive|sanctuary|pavement|shell-field|porch-ceiling|entrance-wall|door-|great-spray|frieze-)/.test(name)?56:
      /^(foliage-(rose|lavender|iris)|urn|bench|planter|leaf|stall-|awning-|nets|cart|basin|tub-tree)/.test(name)?58:
      /^(crates|jars|carpet|game-table|sacks|casks)/.test(name)?36:
      name==='lamp-garland'?80:/^(lamp|banner|lighters|foliage-)/.test(name)?160:0
    if(!distance) continue
    const cells=paired?root.getObjectByName('far-'+name)!.children as InstancedMesh[]:undefined
    const middles=house?root.getObjectByName('mid-'+name)!.children as InstancedMesh[]:undefined
    for(const mesh of pivot.children) {
      if(!(mesh instanceof InstancedMesh)) continue
      const same=(cell:InstancedMesh)=>sameCell(mesh,cell)
      const far=cells?.find(same), mid=middles?.find(same), range=distance+mesh.boundingSphere!.radius*.62
      if(mid && far) {
        houseLevels(mesh,mid,far,range)
        continue
      }
      ranges.set(mesh,d=>{
        mesh.visible=d<range
        if(far) far.visible=!mesh.visible
      })
    }
  }
}

export const attach:Attach=async rt=>{
  const {site}=rt
  const params=new URLSearchParams(location.search)
  const preview=params.get('shot')==='celephais'
  const n=Number(params.get('view'))
  const cleanup:(()=>void)[]=[]
  const dusk=preview && city.views[n].name==='harbour-dusk'
  attachGarden(rt)
  levels(rt)
  cleanup.push(await shelters(rt),await attachLife(rt,population(site.id as Quarter)))
  if(rt.root.getObjectByName('jets')) cleanup.push(await shade(rt,'jets',jet))
  if(site.id==='celephais-gardens') cleanup.push(glaze(rt.root.getObjectByName('rose-crystal')!))
  if (site.id==='celephais') {
    if (preview) {
      cleanup.push(await panorama(rt,n))
      const light=site.light
      site.light=dusk?{...light,time:{mode:'fixed',hour:17.94},direct:0xeb8543,ambient:0x544879,horizon:0xffb88e}
        :{...light,time:{mode:'fixed',hour:15.2}}
      cleanup.push(()=>{site.light=light})
    }
    cleanup.push(await coast(rt,preview))
  }
  return ()=>{ for (const release of cleanup.reverse()) release() }
}
