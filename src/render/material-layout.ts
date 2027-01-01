import catalogue from '../../content/materials.json' with { type:'json' }

export const materialSide = 1024
export const fallbackSide = 512
export const lowMaterialMip = 1
export type MaterialName = keyof typeof catalogue.materials
export const names = Object.keys(catalogue.materials) as MaterialName[]
export const materials: Record<MaterialName,{layer:number;metres:number}> = Object.fromEntries(
  names.map((name,layer)=>[name,{layer,metres:catalogue.materials[name].metres}]),
) as typeof materials

export function arrayUnits(name: MaterialName, bc7: boolean) {
  const side = bc7 ? materialSide : fallbackSide
  const prefix = (bc7 ? 'bc7/' : 'rgba/') + name
  const levels = Array.from({length:1+Math.log2(side)},(_,level)=>{
    const width = side >> level
    const bytes = bc7 ? Math.max(4,width)**2 : 4*width**2
    return {level,width,rows:width,y:0,bytes}
  })
  // One full top mip exceeds the decimal MB limit even in BC7.
  const half = side/2
  const top = [0,1].flatMap(map=>[0,half].map(y=>{
    const bytes = levels[0].bytes/2
    return {path:prefix+'-'+map+'-'+y+'.bin',bytes,parts:[{...levels[0],map,y,rows:half,bytes}]}
  }))
  const parts = [0,1].flatMap(map=>levels.slice(1).map(level=>({...level,map})))
  const tail = {path:prefix+'-mips.bin',bytes:parts.reduce((n,p)=>n+p.bytes,0),parts}
  return {top,tail}
}
