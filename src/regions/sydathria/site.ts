import { place,view } from '../_kit-west/plan.ts'
export const site=place('sydathria',64.125,'well-house',107,36,(x,z)=>Math.max(0,Math.hypot(x,z)-59)*.18,(x,z)=>{
  const r=Math.hypot(x,z)
  if(r<7) return 'stone'
  const walk=Math.min(Math.abs(x),Math.abs(z))<Math.min(3.7,72-r)
  // Leaves lie under the rings of trees, bare soil between them.
  return walk || r<63 && Math.cos(.698*(r-16))<-.1?'road':r<63?'forest':'meadow'
},[
  view([.4,2.12,38],[0,5,0],42),view([29,68,38],[0,2,-2],55),view([.2,2.12,8],[0,1.91,0]),
])
site.matter={'':['limestone','shingles','oak','bronze','plain']}
