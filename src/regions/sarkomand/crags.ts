import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { circle, pose, Stone, tau, type Point } from './masonry.ts'

// The long fissures follow the stone through the bedding breaks.
function split(g:Stone,rng:()=>number,w:number,d:number,h:number,tip:number,lean:number) {
  const corners=Array.from({length:7},(_,i)=>{
    const a=(i+rng()*.24)*tau/7
    return [Math.sin(a)*(.76+.24*rng()),Math.cos(a)*(.72+.28*rng()),rng()*.16]
  })
  const rim=corners.flatMap(([x,z,y],i)=>{
    const [u,v]=corners[(i+1)%7]
    return (w<1?[.08,.92]:[.06,.24,.38,.446,.69,.91]).map((t,j)=>{
      const c=j===2?.86:j===3?.95:1
      return [(x+t*(u-x))*c,(z+t*(v-z))*c,y]
    })
  })
  const cut=.24+.22*rng(),ledge=.58+.19*rng()
  const levels:Point[]=[[-.36,.98],[0,1],[.16,.94],[cut,.926],[cut+.016,.86],[cut+.049,.9],
    [ledge-.052,.83],[ledge,.78],[ledge+.021,.68],[ledge+.079,.691],[.854,.52],[.937,.49],[1,.24]]
  const skew=.12+.22*rng()
  const rows=levels.filter((_,i)=>w>=1 || [0,1,8,12].includes(i)).map(([t,r])=>rim.map(([u,v,y]):Vec3=>{
    const crown=Math.max(0,t)
    const b=r*(1+(tip-1)*crown**2)*(1+.08*(rng()-.5))
    const pitch=1+y*.63+skew*.6*u+.08*v
    return [w*(u*b+crown*lean),h*(t*pitch+.039*v+.005*rng()),d*(v*b-.087*crown)]
  }))
  g.strip(rows,.75+rng()*.21)
  const top=rows.at(-1)!
  for(let i=0;i<top.length;i++) g.face([top[i],top[(i+1)%top.length],[lean*w,h*1.19,-.087*d]],.92)
  return rows
}

export function escarpment(ctx:BakeContext,body:Stone,sky:Stone) {
  const rng=random(ctx.site.id+' joint planes')
  const library=Array.from({length:10},(_,i)=>{
    const stone=new Stone(),shard=i%2===0
    const rows=split(stone,rng,8,7,shard?34:22,shard?.37:1.12,(rng()-.4)*.84)
    return {stone,rows,placements:[] as Matrix4[],height:shard?34:22}
  })
  function peak(x:number,y:number,z:number,w:number,d:number,h:number,a:number,main=false) {
    const piece=library[Math.floor(rng()*library.length)]
    const m=pose(x,y,z,a).scale(new Vector3(w/8,h/piece.height,d/7))
    piece.placements.push(m)
    const slice=(k:number,n:number)=>piece.rows[k].filter((_,i)=>i%n===0)
    body.frame=m
    const hull=[0,3,6,9,11,12].map(i=>slice(i,6))
    body.strip(hull,.8)
    body.face(hull[5],1)
    if(main) {
      sky.frame=m
      const crest=[0,7,12].map(i=>slice(i,11))
      sky.strip(crest,.8)
      for(let i=2;i<crest[2].length;i++) sky.face([crest[2][0],crest[2][i-1],crest[2][i]],1)
    }
  }
  function emit() {
    for(const [i,piece] of library.entries()) if(piece.placements.length)
      piece.stone.emit(ctx,'granite-spur-'+i,piece.placements,340)
  }
  return {peak,emit}
}

export function scree(ctx:BakeContext,sites:Vec3[]) {
  const g=new Stone(),rng=random(ctx.site.id+' talus')
  for(let i=0;i<6;i++){
    const r=i===0?.62:.08+rng()*.24
    const [x,,z]=circle(i*2.4,i*.202)
    g.frame=pose(x,-r*.16,z,i*1.68)
    split(g,rng,r,r*.83,r*(.58+rng()*.75),1.3,.38)
  }
  g.emit(ctx,'granite-scree',sites.map(([x,y,z])=>pose(x,y,z,tau*rng()).scale(new Vector3().setScalar(.51+rng()))),44)
}
