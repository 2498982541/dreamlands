import { clamp, place, view } from '../_kit-west/plan.ts'

export function valley(x:number,z:number) {
  const d=Math.abs(x+11*Math.sin(z*.031))
  let y=.14*Math.max(0,Math.abs(z)-73)
  for(let i=0;i<5;i++) y+=2.5*clamp((d-20-9*i)/4)
  return y+42*clamp((d-68)/(36+13*Math.sin(z*.049)))
}
export const site=place('narthos',43,'crooked-tree',172,61,valley,
  (x,z)=>{
    const row=Math.abs(x+11*Math.sin(z*.031))
    if(row>=66 || Math.abs(x)<4.3 && Math.abs(z)<5) return 'stone'
    if(z>0 && Math.abs(x-1.84*Math.sin(.123*z))<3.2) return 'road'
    if(row>20) return (row-20)%9<2.85?'meadow':'road'
    const furrow=Math.abs(row-14+1.29*Math.sin(.19*z))
    return furrow<2.2?'road':'meadow'
  },[
    view([-6.5,2.71,23.5],[1,7.4,-1],48),view([-42,65,72],[0,6,0]),view([2,2.1,11],[1,3,-1]),
])
site.matter={'':['plasterPale','thatch','oak','dryStone','oakBark']}
