import type { Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { crag } from '../pnath/crag.ts'
import { inputs as common, pose, Relief, skyline, tau } from '../pnath/relief.ts'
import { shore } from '../pnath/shore.ts'

export const inputs=[...common,'src/regions/pnath/shore.ts']
const {cos,sin,PI}=Math
const mod=(i:number)=>(i%61+61)%61
export const bake:Bake=async ctx=>{
  const arch=new Relief(),sil=new Relief(),rng=random('where no ships go')
  const cut=Array.from({length:61},()=>rng()-.5)
  // The sea has eaten the beds at different speeds. Joints split the arch into huge blocks.
  const span=(u:number,v:number)=>{
    const a=-u*tau,b=v*PI
    const bed=Math.floor(u*17+.35*sin(v*23)),joint=Math.floor(v*41+.6*sin(a*2+v*9))
    const rib=.11*cut[mod((bed*7+joint*3))]+.05*cut[mod((joint*5+bed))]+.045*sin(a*5+19*v)+.012*sin(a*23+37*v)
    const r=(1+rib)*(70-31*sin(b)+7*sin(9*b))
    return [cos(b)*(171+r*cos(a))+21*sin(b*3),sin(b)*(273+r*cos(a))-19,r*1.45*sin(a)-38*sin(3*b)] as const
  }
  arch.grid(110,150,span,.9)
  arch.emit(ctx,'sea-arch')
  sil.grid(8,16,span,.68)
  const pillars:Matrix4[][]=[[],[],[]]
  for(let i=0;i<53;i++){
    const a=i/53*PI,x=(177+rng()*120)*cos(a),z=-93-rng()*238
    pillars[i%3].push(pose(x,-16,z,i,.43+rng(),.43+rng()*1.29,.62+rng()))
  }
  for(const [i,list] of pillars.entries()) {
    const stack=new Relief()
    stack.unit=2
    for(let k=0;k<3;k++) crag({seed:`stack ${i} ${k}`,x:k*15*sin(k*2.6+i),z:k*13*cos(k*2.6+i),r:23-k*5,low:-8,high:150-k*41,top:.30,sheer:1.2,beds:17-3*k,sides:5+(i+k)%3,lean:[.03*sin(i+k),.02]}).build(stack,k?20:28)
    stack.instances(ctx,'sea-stacks-'+i,list,2,384)
  }
  shore(ctx,false)
  skyline(ctx,sil)
}
