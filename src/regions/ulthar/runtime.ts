import type { Attach } from '../../core/site.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import { castShadows } from '../../render/sunmap.ts'
import { floats, open } from '../_kit-ulthar/open.ts'
import { cats, people } from './life.ts'
import { evening } from './bell.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { prism } from '../_kit-ulthar/yard.ts'

export const attach:Attach=async rt=>{
  attachGarden(rt)
  await open(rt)
  const shades=floats(rt,'shades'), blocks=[]
  for(let i=0;i+7<shades.length && shades[i+4];i+=8) blocks.push(prism(shades.subarray(i,i+8)))
  const remove=await castShadows(rt,blocks)
  const stacks=floats(rt,'stacks'), hearths=[]
  for(let i=0;i+2<stacks.length && stacks[i+1];i+=9) hearths.push(Array.from(stacks.subarray(i,i+3)))
  const clear=await smoke(rt,hearths)
  const herd=cats(rt,floats(rt,'perches'))
  const stop=beforePlants(rt.gpu,herd.watch)
  // The bell of the temple calls at sundown, before the lamps are lit.
  const silent=evening(rt)
  const [gone,left]=await Promise.all([herd.list,people(rt)])
  return ()=>{ silent(); stop(); left(); gone(); clear(); remove() }
}
