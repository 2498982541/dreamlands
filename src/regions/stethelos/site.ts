import { place,view,clamp } from '../_kit-west/plan.ts'

export const mills=[-17,6,29].flatMap((z,j)=>[-1,1].flatMap((s,i)=>[
  {x:19*s,z,y:0,a:-s*Math.PI/2,type:(i+j)%3},
  {x:(34+2*j)*s,z:z+4,y:0,a:-s*Math.PI/2,type:i===1&&j===1?4:(i+2*j)%3},
]))
export function cataract(x:number,z:number) {
  const cliff=clamp((-z-43+.11*Math.max(0,Math.abs(x)-16))/12)
  return cliff*(81+clamp((Math.abs(x)-25)/24)*(16+9*Math.sin(x*.33)))
    *clamp((113-Math.abs(x))/51)*clamp((164+z)/82)
    +clamp((Math.abs(x)-46)/20)*clamp((87-Math.abs(z))/32)*11
}
export const site=place('stethelos',13,'sluices',199,61,cataract,
  (x,z)=>Math.abs(x)<7?'silt':z< -43?'stone':'meadow',[
    view([-9,2.3,56],[1,26,-28],52),view([83,99,82],[0,18,-17],58),view([1.8,2.15,-14],[1,14,-34],72),
  ])

site.matter={escarpment:'strata','debris-':'granite',eaves:'timber',wheels:'oak',sluices:['timber','plasterPale','shingles',['limestone',.55],'oak','plain'],'house-':['timber','plasterPale','shingles',['limestone',.55],'oak','plain']}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
