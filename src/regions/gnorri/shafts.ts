import type { P, Paint, Point, Stone } from '../_kit-baharna/stone.ts'

// A shaft whose end was never dressed, or has broken: every side stops at its own height.
export function broken(m:Stone,paint:Paint,profile:readonly Point[],rng:()=>number,sides=12,ragged=1.6,x=0,z=0) {
  const lean=rng()*6.3, bite=Array.from({length:sides},(_,i)=>ragged*(.5+.5*Math.cos(i*2*Math.PI/sides-lean)+.7*(rng()-.5)))
  const ring=([y,r]:Point,last:boolean)=>Array.from({length:sides},(_,i):P=>{
    const a=i*2*Math.PI/sides, k=r*(i%2 ? .95 : 1.03)
    return [x+k*Math.sin(a),y-(last ? bite[i] : 0),z+k*Math.cos(a)]
  })
  let from=ring(profile[0],false)
  for(const [i,step] of profile.slice(1).entries()) {
    const to=ring(step,i===profile.length-2)
    for(let k=0;k<sides;k++) {
      const n=(k+1)%sides
      m.face(paint,[from[k],from[n],to[n]])
      m.face(paint,[from[k],to[n],to[k]])
    }
    from=to
  }
  const [top,wide]=profile.at(-1)!, core:P=[x+.3*wide*Math.sin(lean),top-ragged*.75,z+.3*wide*Math.cos(lean)]
  for(let i=0;i<sides;i++) m.face(paint,[from[i],from[(i+1)%sides],core])
}

// Long blades that hang about a shaft and lean with the current, x downstream.
export function weed(m:Stone,x:number,y:number,z:number,r:number,rng:()=>number,blades:number,long:number) {
  const paints:Paint[]=[[0x4b6b3c,8],[0x6f7f3a,8],[0x35564a,8]]
  for(let k=0;k<blades;k++) {
    const a=rng()*6.3, l=long*(.4+.8*rng()), wide=.17+.2*rng(), drift=.12+.3*rng(), bend=rng()*6
    const at=(t:number,s:number):P=>[x+(r+.05)*Math.sin(a)+drift*l*t*t+.10*Math.sin(5*t+bend)*l*.3+s*wide*(1-t*.85)*Math.cos(a),y-l*t*(1-.25*t),
      z+(r+.05)*Math.cos(a)+.12*l*Math.sin(3*t+bend)*t-s*wide*(1-t*.85)*Math.sin(a)]
    let last=[at(0,-1),at(0,1)]
    const paint=paints[Math.floor(rng()*3)]
    for(let i=1;i<=5;i++) {
      const next=[at(i/5,-1),at(i/5,1)]
      m.face(paint,[last[0],last[1],next[1]])
      m.face(paint,[last[0],next[1],next[0]])
      last=next
    }
  }
}
