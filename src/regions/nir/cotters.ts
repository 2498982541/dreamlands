import type { BakeContext } from '../../core/site.ts'
import { Paint, tau } from '../hatheg-kla/paint.ts'
import { oak } from './cottage.ts'

export function textiles(ctx:BakeContext) {
  const bolts=new Paint(),stand=new Paint()
  for(const s of [-1,1]) stand.rod([9,0,s*3],[9,3.15,s*3],.089,.067,oak)
  stand.rod([9,3,-3.33],[9,3,3.33],.074,.074,oak)
  for(let i=0;i<4;i++) {
    const z=-2.91+1.48*i
    bolts.grid(14,9,(u,v)=>[9+.088*Math.sin(3*u*tau)+.29*(1-v),.43+2.58*v+.07*Math.cos(11*u)*(1-v),z+1.39*u],
      [0x973f38,0x458b8a,0x935d87,0xb9754a][i])
  }
  ctx.mesh(stand.surface('dyers'))
  bolts.authored(ctx,'lustre')
}
