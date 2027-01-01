import { face } from './site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { Paint, pose, tau } from '../hatheg-kla/paint.ts'

// Parallel faults, higher on the north face. The last course folds over the crest.
export function outcrop(seed:string,rows:number[][],n:number){
  const rng=random(seed),g=new Paint()
  const corners=Array.from({length:n},(_,i)=>[tau*(i+.4*rng())/n,.84+.24*rng(),rng()])
  const rings=rows.map(([y,x,z,w,d,fall])=>corners.map(([a,r,l])=>{
    const u=Math.sin(a),v=Math.cos(a)
    const chip=.94+.11*rng()
    return [x+w*r*u*chip,y+fall*(v*.58+.31*l+.21*rng()),z+d*r*v*chip] as Vec3
  }))
  for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++){
    const k=(i+1)%n,a=rings[j-1][i],b=rings[j-1][k],c=rings[j][k],d=rings[j][i]
    const t=corners[i][2], f=.51+.49*t
    const col=j===1?0x555947:t<.44?0x737376:t<.7?0x99978d:0x999ea4
    g.tri(a,b,d,col,f+.31*rng())
    g.tri(b,c,d,col,f+.23*rng())
    if(j===rings.length-1){
      const [h,x,z]=rows[j]
      g.tri(d,c,[x,h,z],0xb2b2a5,.75+.28*rng())
    }
  }
  return g
}

export function akurion(detail:boolean){
  const g=new Paint()
  g.add(outcrop('Akurion',[
    [-10,-3,1,24,41,2],[.4,-2,1,23,38,-4],[11,-4,-1,18,34,-6],
    [21,-6,-6,16,27,-11],[31,-7,-11,12,20,-6],[36,-9,-16,7,8,-2],
  ],14),pose(face,0,0))
  const rng=random('a water stain on the rock')
  for(let i=0;i<(detail?33:14);i++){
    const a=tau*(i+.28*rng())/14
    const large=i<14
    const r=large?.79:1.08+rng()*.12
    const x=23*r*Math.sin(a)-1,z=38*r*Math.cos(a)
    const h=large?11+16*rng()-z*.16:2+rng()*9
    const w=large?6+5*rng():1.2+rng()*5
    const b=outcrop('joint'+i,[
      [-10,0,0,w,w*1.4,0],[0,0,0,w*.91,w*1.2,1],[h*.48,-1,-h*.13,w*.81,w*.98,2],
      [h*.93,-h*.15,-h*.23,w*.62,w*.83,-w*.53],[h,-h*.18,-h*.26,w*.43,w*.59,-w*.45],
    ],large?7:5)
    g.add(b,pose(x+face,large?-2:-4,z))
  }
  return g
}

