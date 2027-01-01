import { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { Stone, type Point } from './masonry.ts'

type Section=[number,number,number,number,number]

// Run the whole scarp through the same bedding breaks. End-on, a chain
// of separate slabs would draw every hidden face all the way to the sea.
export function ridge(g:Stone,body:Stone,sky:Stone,key:string,n:number,dx:number,dz:number,place:(i:number)=>Section) {
  const rng=random(key)
  const spurs=Array.from({length:n+1},(_,i)=>place(i))
  const profile:Point[]=[[0,0],[.13,.02],[.31,.08],[.325,.143],[.36,.105],[.56,.15],
    [.615,.17],[.63,.22],[.66,.216],[.81,.26],[.941,.34],[1,.44],[.91,.56],[.45,.78],[0,1]]
  const spine=Array.from({length:n*6+1},(_,i)=>{
    const k=Math.min(n-1,Math.floor(i/6)),t=i/6-k
    const [x,z,foot,top,breadth]=spurs[k].map((a,j)=>a+t*(spurs[k+1][j]-a))
    const split=[0,.047,.052,.006,.032,.012][i%6]
    const height=top-foot,tip=(rng()-.52)*.16
    return profile.map(([r,b]):Vec3=>{
      const depth=(b+split+.017*(rng()-.48))*breadth
      const h=foot+height*(r+.016*(rng()-.51)+tip*r**2)
      const lean=(r*.17+.017*(rng()-.45))*breadth
      return [x+dx*depth+dz*lean,h,z+dz*depth-dx*lean]
    })
  })
  g.frame=body.frame=sky.frame=new Matrix4()
  const skin=profile.map((_,i)=>spine.map(p=>p[i]))
  g.strip(skin,.81,false)
  for(const cap of [spine[0],spine.at(-1)!.toReversed()]) {
    const [x,y,z]=cap[0],[u,,v]=cap.at(-1)!
    const heart:Vec3=[(x+u)*.5,(y+Math.max(...cap.map(p=>p[1])))*.5,(z+v)*.5]
    for(let i=0;i<cap.length;i++) g.face([cap[i],cap[(i+1)%cap.length],heart],.72)
  }
  const rows=(cuts:number[],stride:number)=>cuts.map(i=>skin[i].filter((_,k)=>k%stride===0))
  body.strip(rows([0,2,5,9,11,12,14],2),1,false)
  sky.strip(rows([0,11,14],6),.78,false)
}
