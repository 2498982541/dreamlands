import { Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { Form, emit, horizon, pose, repeat, sides } from '../_kit-coast/form.ts'
import { crystal, span } from '../_kit-coast/quartz.ts'
import { grove } from '../_kit-coast/grove.ts'
import { arch, crossings, level, road, summerhouses } from './site.ts'
import { pagoda } from './pagoda.ts'

export const inputs=['src/regions/_kit-coast/*.ts']
export const halls=[
  [0,-600,1.44],[-63,-603,.95],[88,-580,1.23],[0,383,1],[72,357,.88],[-62,480,.85],
]
export const houses=[
  ...summerhouses,
  [-96,-627,.88],[-23,-629,.8],[28,-623,1.03],[65,-621,.86],
  [41,-583,.95],[-37,-574,1.07],[-75,-531,.89],[28,-530,.8],[61,-537,1.27],[-29,-532,.72],
  [37,412,1.08],[-98,406,.93],[-30,356,.94],[32,342,.96],[-86,361,.81],
  [0,512,1.17],[-34,504,.8],[45,507,.9],[93,477,1.04],[66,499,.69],
]
export const bake:Bake=async ctx=>{
  const outline=new Form('far hills'),walk=new Form('porcelain'),plants=grove(ctx,level)
  const rng=outline.rand
  for(const district of [halls,houses]) {
    const high=district===halls,{shell,detail,body}=pagoda(high)
    const mass=body.geometry()
    const poses=district.map(([x,z,w])=>{
      const y=level(x,z)
      const matrix=pose(x,y,z,x===0?0:.46*(rng()-.5),w)
      ctx.collider('steps',mass.clone().applyMatrix4(matrix))
      if(high) {
        outline.box(0xede4c4,x,y-1,z,13*w,13*w,13*w)
        outline.rod(0x3e6b78,[x,y+11*w,z],[x,y+20*w,z],11*w,.31,5)
      }
      for(let i=0;i<14;i++) {
        const a=i*2.4,r=(high?14:10)*w
        const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r
        if(Math.abs(u-road(v))<4 || crossings.some(h=>Math.abs(v-h)<3)) continue
        plants.plant(i%3?'roses':'hedge',u,v,.64+rng()*.74,a)
      }
      return matrix
    })
    const pivot=high?[0,60,-600] as const:[0,0,0] as const
    const offset=new Matrix4().makeTranslation(0,-pivot[1],-pivot[2])
    repeat(ctx,high?'moon-pavilion':'pagodas',shell,poses.map(m=>m.clone().premultiply(offset)),104,pivot)
    repeat(ctx,high?'gilt':'tiles',detail,poses,80)
  }

  for(let z=-690;z<536;z+=2) {
    const left=road(z),right=road(z+2)
    const a=level(left,z)+.105,b=level(right,z+2)+.105
    for(const s of sides) {
      const x=left+s*3,u=right+s*3
      walk.face(0xb59682,[x-.11,a,z],[u-.11,b,z+2],[u+.11,b,z+2],[x+.11,a,z])
      walk.face(0xb59682,[x,a-.24,z],[u,b-.24,z+2],[u,b,z+2],[x,a,z])
    }
    walk.face(z%8?0xd5c5b1:0xcebfa9,[left-2.89,a,z],[right-2.89,b,z+2],[right+2.89,b,z+2],[left+2.89,a,z])
  }
  for(const z of crossings) for(const s of sides) for(let x=3.11;x<102;x+=2.5) {
    const a=s*x,b=a+2.5*s,y=level(a,z)+.1
    walk.face(0xd8cab2,[a,y,z-2*s],[a,y,z+2*s],[b,y,z+2*s],[b,y,z-2*s])
  }
  emit(ctx,'white-walks',walk)
  ctx.collider('path',walk.geometry())
  const pagodas=halls.concat(houses)
  function clear(x:number,z:number) {
    return Math.abs(x-road(z))<5 || crossings.some(h=>Math.abs(z-h)<4&&Math.abs(x)<104)
      || pagodas.some(([a,b,w])=>Math.abs(x-a)<11*w && Math.abs(z-b)<11*w)
  }
  for(let z=-673;z<537;z+=2) for(const s of sides) {
    const x=road(z)+s*(4.5+rng()*.32)
    if(pagodas.some(([a,b])=>Math.abs(a-x)<14 && Math.abs(b-z)<12)||crossings.some(h=>Math.abs(z-h)<5)) continue
    if(z<320 && z> -503 && Math.cos(z*.077+s)>-.04) continue
    plants.plant(rng()<.38?'roses':'hedge',x,z,.54+rng()*.33,z*.39)
  }
  for(let i=0;i<1028;i++) {
    const x=(rng()-.5)*473,z=rng()*1262-729
    if(clear(x,z)) continue
    const tall=i%5===0
    plants.plant(tall?'pine':i%4?'elm':'peach',x,z,.76+1.08*rng(),rng()*6)
    if(i%2) for(let k=0;k<4;k++)
      plants.plant(i%5?'hedge':'roses',x+4*rng(),z+rng()*3,.56+1.04*rng(),k)
  }
  plants.bake()
  const archBody=new Form('undertow')
  crystal(ctx,'crystal-arch',arch,-ctx.site.yaw,m=>outline.at(pose(...arch,-ctx.site.yaw),()=>span(m,outline,archBody)))
  ctx.collider('arch',archBody.geometry().applyMatrix4(pose(...arch,-ctx.site.yaw)))
  horizon(ctx,outline)
}
