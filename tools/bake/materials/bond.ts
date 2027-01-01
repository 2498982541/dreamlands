import catalogue from '../../../content/materials.json' with {type:'json'}
import type { MaterialName } from '../../../src/render/material-layout.ts'

const wrap=(v:number)=>v-Math.floor(v)
const seam=(v:number)=>Math.abs(wrap(v+.5)-.5)

export function bond(name:MaterialName,rng:()=>number) {
  const {shift:[cols,pairs],metres}=catalogue.materials[name]
  if (cols<=1 || pairs===1 || name==='inlaidOnyx' || name==='silk') return
  const square=name==='turquoise' || name==='copper'
  const rows=square ? pairs : pairs*2
  const faces=Float32Array.from({length:cols*rows},()=>rng()*2-1)
  const marble=name==='marble' || name==='lichenMarble'
  const polish=square || marble
  const paving=name==='flagstones'
  const giant=name==='cyclopean'
  const soft=name==='mudBrick'
  const width=marble ? .0019 : square ? .0035 : giant ? .018 : soft ? .013 : paving ? .011 : .0075
  // Two unequal courses form one repeating unit, including the half-stone offset.
  const split=name==='porphyry' ? .41 : name==='limestone' ? .57 : name==='sandstone' ? .44 : .5
  return (u:number,v:number,vein:number,pits:number,grit:number,tone:number)=>{
    const warp=marble ? .0015 : soft ? .007 : giant ? .011 : 0
    u+=warp*(vein+.37*pits)/metres
    v+=warp*(pits+.66*vein)/metres
    const y=wrap(v)*pairs, t=wrap(y)
    const row=square ? Math.floor(y) : Math.floor(y)*2+Number(t>=split)
    const s=wrap(u)*cols+(!square && row%2 ? .5 : 0)
    let ex=seam(s)*metres/cols
    let ey=(square ? seam(y) : Math.min(seam(y),Math.abs(t-split)))*metres/pairs
    let stone=faces[row*cols+Math.floor(s)%cols]
    const decay=.55*pits+.28*grit+.25*vein-.009*tone
    if (name==='basaltPaving') {
      // The two interleaved lattices share a hexagon's diagonal bisectors.
      const x=u*cols,y=v*pairs
      const a=seam(x),b=seam(x+.5),c=seam(y),d=seam(y+.5)
      const odd=b*b+3*d*d<a*a+3*c*c
      const dx=odd ? b : a,dy=odd ? d : c
      ex=(.5-dx)*metres/cols
      ey=(.5-.5*dx-1.5*dy)*metres/cols
      const j=(2*Math.round(y-Number(odd)*.5)+Number(odd))%rows
      stone=faces[j*cols+Math.round(x-Number(odd)*.5)%cols]
    }
    const corner=polish ? .003 : (giant ? .083 : paving || soft ? .047 : .024)+.012*vein
    const cut=Math.max(0,corner-ex)*Math.max(0,corner-ey)/corner
    const edge=(Math.min(ex,ey)-cut)/width+decay*(polish ? .32 : .95)
    return {edge,stone,ex,ey,lap:wrap(v*rows)}
  }
}
