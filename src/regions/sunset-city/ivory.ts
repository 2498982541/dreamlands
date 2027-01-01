import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { arm, hand, headFrame, skull, torso } from '../../../content/models/people/anatomy.ts'
import { sides, solve, type Build, type Stance } from '../../../content/models/people/figure.ts'
import { Grid, simplify, type Surface } from '../../../content/models/people/grid.ts'
import { mend } from './mend.ts'
import { mix, smooth } from './plan.ts'

const build:Build={height:1.72,female:1,muscle:.25,girth:.94,shoulders:.96,belly:.12}
const face={age:.22,jaw:.86,nose:.86,brow:.9,cheek:1,lips:1.1}
const down=(curl=.3)=>({at:[.15,-.50,.05] as [number,number,number],elbow:[.6,-.1,-1] as [number,number,number],fingers:[.1,-.95,.25] as [number,number,number],palm:[-.9,0,.3] as [number,number,number],curl})
const stances:Stance[]=[
  // One hand gathers the mantle, the other rests.
  {hips:{at:[.025,0,0],turn:[0,6,-3]},spine:[-1,-3,3],chest:[-2,-4,2],neck:[2,8,-2],head:[8,16,-4],
    arm_L:{at:[-.02,-.30,.20],elbow:[1,-.5,-.3],fingers:[-.8,.3,.4],palm:[.1,.2,-1],curl:.5},arm_R:down(),leg_L:{at:[.03,.08,.02]},leg_R:{at:[.05,.10,.10]}},
  // A pitcher on the hip, a look over the shoulder.
  {hips:{at:[-.03,0,0],turn:[0,-8,4]},spine:[-1,4,-3],chest:[-3,5,-3],neck:[0,-10,3],head:[4,-20,5],
    arm_L:down(.25),arm_R:{at:[.10,.16,.10],elbow:[1,.1,-.2],fingers:[-.6,.7,-.2],palm:[-.5,-.2,-.8],curl:.4},leg_L:{at:[.05,.10,.1]},leg_R:{at:[.03,.08,.02]}},
  // Both hands before her, holding what the garden gave.
  {hips:{at:[.01,0,0],turn:[0,0,-2]},spine:[-1,0,1],chest:[-2,0,1],neck:[3,0,0],head:[16,4,0],
    arm_L:{at:[-.05,-.33,.27],elbow:[1,-.7,-.2],fingers:[-.8,.1,.7],palm:[-.1,1,.1],curl:.6},arm_R:{at:[-.05,-.33,.27],elbow:[1,-.7,-.2],fingers:[-.8,.1,.7],palm:[-.1,1,.1],curl:.6},leg_L:{at:[.02,.08,.03]},leg_R:{at:[.02,.08,0]}},
]
// Height, half width, half depth, shift to the front.
const cut=[[0,.292,.27,-.02],[.08,.262,.24,-.02],[.45,.212,.195,.0],[.72,.192,.165,.005],[.93,.185,.145,0],[1.06,.138,.118,.004],[1.2,.158,.132,.012],[1.33,.165,.128,.002],[1.42,.10,.085,-.01],[1.47,.05,.05,-.01]]
export function maiden(kind:number) {
  const bind=solve(build,stances[kind]),head=headFrame(build,bind),inverse=head.clone().invert(),q=new Vector3()
  const flesh=skull(build,face,bind)
  flesh.shapes.push(...torso(build,bind).shapes)
  const limbs=sides.map(([side])=>hand(build,bind,side,.004,.3,arm(build,bind,side)))
  // Hair parted in the middle and gathered low at the back.
  const hair=(x:number,y:number,z:number)=>{
    q.set(x,y,z).applyMatrix4(inverse)
    const k=.23,part=.012*Math.abs(Math.sin(Math.abs(q.x)*46+q.y*9)), cap=(Math.hypot(q.x/.35,(q.y-.62)/.40,(q.z+.05)/.44)-1)*.36+.03
    const open=q.z>.12&&q.y<.80-.5*Math.abs(q.x)?.2*(q.z-.12)+.12*(.8-q.y):0
    const knot=Math.hypot(q.x,q.y-.42,q.z+.50)-.17
    return (Math.min(cap+open,knot)-part)*k
  }
  const hips=new Vector3().setFromMatrixPosition(bind.hips),chest=new Vector3().setFromMatrixPosition(bind.chest),turn=kind*2.1
  const cloth=(x:number,y:number,z:number)=>{
    if(y<0) return .1
    if(y>1.455) return y-1.45
    let i=1
    while(i<cut.length-1&&cut[i][0]<y) i++
    const [a,b]=[cut[i-1],cut[i]],t=smooth((y-a[0])/(b[0]-a[0])),w=mix(a[1],b[1],t),d=mix(a[2],b[2],t),lean=Math.min(1,Math.max(0,(y-.5)/.8))
    const cx=mix(hips.x*.7,chest.x,lean),u=x-cx,v=z-mix(a[3],b[3],t)-mix(hips.z,chest.z,lean),angle=Math.atan2(u,v)
    const low=smooth((1.02-y)/.75),high=smooth((y-1.06)/.12)*smooth((1.44-y)/.1)
    // Pipes that swing round the standing leg below, finer gathers above the girdle.
    const pipes=Math.sin(9*angle+1.5*Math.sin(2*angle+turn)+2.2*(1-y)+turn), fine=Math.sin(21*angle+3*Math.sin(angle*2+y*9))
    const knee=.10*Math.exp(-(((angle-(kind===1?.5:-.45))/.5)**2)-(((y-.52)/.2)**2))
    const mantle=.055*smooth(1-Math.abs(y-(1.02+.24*Math.sin(angle+.6+kind)))/.10)
    const fold=.135*low*(.7*pipes+.3*Math.abs(pipes))+.018*high*fine+knee+mantle*(1+.4*Math.sin(16*angle+y*30))
    return (Math.hypot(u/w,v/d)-1-fold)*Math.min(w,d)*.62
  }
  const grid=new Grid([-.62,-.004,-.46],[.62,1.80,.52],.0088)
  grid.add(cloth)
  grid.add(flesh.at,.012)
  for(const l of limbs) grid.add(l.at,.008)
  grid.add(hair)
  if(kind===2) grid.add((x,y,z)=>Math.hypot(x/1.5,(y-.99-.25*x*x),z-.30)*1-.075+.012*Math.sin(x*60)*Math.sin(z*50+y*40))
  const whole=grid.surface()
  return (triangles:number,height:number)=>{
    const s:Surface=simplify(whole,triangles,(_x,y)=>y>1.42?7:1,.4), n=s.position.length/3
    const g=new BufferGeometry().setIndex(s.index),col:number[]=[],ink:number[]=[],uv:number[]=[],flow:number[]=[]
    for(let i=0;i<n;i++) {
      const [x,y,z]=s.position.slice(3*i,3*i+3)
      col.push(1,.93,.80); ink.push(0,.80+.2*smooth((y-.1)/1.2)); uv.push(x+z*.6,y); flow.push(1,0,0,.12)
    }
    for(const [k,data,w] of [['position',s.position,3],['normal',s.normal,3],['color',col,3],['inkTone',ink,2],['strokeUv',uv,2],['flow',flow,4]] as const) g.setAttribute(k,new Float32BufferAttribute(data,w))
    return mend(g.scale(height/1.78,height/1.78,height/1.78))
  }
}
