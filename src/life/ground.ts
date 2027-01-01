import { Mesh } from 'three'
import type { SiteDef } from '../core/site.ts'
import { chartX, chartZ } from '../terrain/field.ts'
import type { createWorld } from '../terrain/index.ts'
import { channel, road } from '../terrain/lines.ts'
import { footprints } from '../terrain/places.ts'
import { deckHeight } from '../terrain/decks.ts'
import paths from '../../content/world/roads.json' with {type:'json'}
import waters from '../../content/world/waters.json' with {type:'json'}
import type { Fields } from '../flora/cover.ts'

type Strip={x:number;z:number;dx:number;dz:number;length:number;radius:number;river:boolean}
const bin=(value:number)=>Math.floor(value/128)
const lines=new Map<number,Strip[]>()
function add(path:number[],step:number,radius:number,river:boolean) {
  for(let i=step;i<path.length;i+=step) {
    const x=chartX(path[i-step]), z=chartZ(path[i-step+1])
    const a=chartX(path[i]), b=chartZ(path[i+1])
    const length=Math.hypot(a-x,b-z)
    const strip={x,z,dx:(a-x)/length,dz:(b-z)/length,length,radius,river}
    for(let j=bin(Math.min(z,b)-radius);j<=bin(Math.max(z,b)+radius);j++)
      for(let k=bin(Math.min(x,a)-radius);k<=bin(Math.max(x,a)+radius);k++) {
        const key=j*512+k
        if(!lines.has(key)) lines.set(key,[])
        lines.get(key)!.push(strip)
      }
  }
}
for(const path of Object.values(paths)) if(Array.isArray(path)) add(road(path),2,4.1,false)
const skai=waters.rivers.find(r=>r.name==='Skai')!
add(channel(skai.line),3,skai.width/2+15,true)

type World=Awaited<ReturnType<typeof createWorld>>
export function planting(world:World,sites:SiteDef[]) {
  const buildings:Pick<SiteDef,'frame'|'radius'|'origin'>[]=sites.filter(s=>(!footprints[s.id] || s.id==='enchanted-wood') && s.id!=='sentinels')
  // Where the three bridges meet, a bough of the open land would come through a parapet.
  const crossing=sites.find(s=>s.id==='oukranos')
  if(crossing) buildings.push({origin:crossing.origin,frame:crossing.frame,radius:30})
  const centres=new Map(world.places.filter(p=>p.frame==='surface' && !footprints[p.id]).map(p=>[p.id,p]))
  world.root.traverse(mesh=>{
    const p=centres.get(mesh.name)
    if(!p || !(mesh instanceof Mesh)) return
    const box=mesh.geometry.boundingBox!
    buildings.push({origin:p.position,frame:p.frame,radius:Math.max(-box.min.x,box.max.x,-box.min.z,box.max.z)+1})
  })
  const empty=world.sample('void',0,0)
  const fields:Fields={
    land:world.land,water:world.water,realm:world.realm,
    sample(frame,x,z) {
      if(frame!=='surface') return empty
      const g=world.sample(frame,x,z)
      if(!g.hasGround || g.ground==='road' || g.nightfall>0 || g.height<=.4 || g.ground==='sand' && g.height<24 ||
        deckHeight(frame,x,g.height,z)>g.height-.2) return empty
      const nearby=lines.get(bin(z)*512+bin(x))
      if(nearby) for(let i=0;i<nearby.length;i++) {
        const s=nearby[i], a=x-s.x, b=z-s.z
        const d=Math.max(0,Math.min(s.length,a*s.dx+b*s.dz))
        if((a-s.dx*d)**2+(b-s.dz*d)**2>=s.radius*s.radius) continue
        if(!s.river) return empty
        if(g.wetness>.57) g.ground='reeds'
      }
      if(g.ground==='silt') return empty
      if(z< -5260 && z> -6420 && Math.abs(x+400)<1750 && g.wetness<.45) g.ground='dead'
      return g
    },
  }
  return {fields,buildings}
}
