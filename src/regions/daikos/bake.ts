import { Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint } from '../hatheg-kla/paint.ts'
import { ash, dark, half, pose, repeat, shell, sides, slate, Stone, surface, white } from '../olathoe/stone.ts'
import { turret } from '../olathoe/houses.ts'

export const inputs=['src/regions/olathoe/{stone,houses}.ts','src/regions/celephais/kit/model.ts',
  'src/regions/hatheg-kla/{paint,ground}.ts','build/world-patches.json']

export const bake:Bake=async ctx=>{
  ground(ctx,530,213)
  const rng=random('the fall of Daikos')
  const m=new Stone('battered fortress'),solids=new Stone('broken walls')
  const horizon=new Paint(), towers=[],stone=[]
  function wall(x:number,z:number,w:number,h:number,a=0) {
    const courses=Math.floor(h/.8)
    solids.at(x,0,z,a,()=>solids.block(0,-.6,0,w,courses*.8+.21,3.8))
    horizon.box(x,-2,z,a?4:w,h+2,a?w:4,ash)
    m.at(x,0,z,a,()=>{
      m.block(0,-.32,0,w,.94,4.36,slate)
      m.block(0,.62,0,w,courses*.8-.99,3.65,ash)
      for(let i=1;i<courses;i++) {
        const n=Math.ceil(w/3)+i%2,l=w/n
        for(let j=0;j<n;j++) {
          if(i===courses-1 && rng()<.4) continue
          const c=i<4?ash:rng()<.2?white:shell
          m.block(l*(j+.5-n/2),.8*i,0,l-.032,.772,3.76+rng()*.28,c)
        }
      }
      for(let i=0;i<w/6;i++) m.block(i*6-w/2+1.25,0,1.84,1.54,h*(.71+.22*rng()),1.2,ash)
    })
  }
  for(const s of sides) {
    wall(s*33,22,14,s>0?8:12)
    wall(s*15,22,11,s>0?6:4)
    wall(s*41,1,38,8,half)
    wall(s*41,-29,16,5,half)
    wall(s*26,-42,26,10)
    wall(s*22,-12,17,5)
    for(const z of [-42,22]) {
      towers.push(pose(s*41,0,z,0,1,1.01+.19*rng(),1))
      solids.block(s*41,0,z,7.5,22,7.5)
      horizon.box(s*41,0,z,8,23,8,white)
    }
    m.at(s*9,0,21,0,()=>{
      m.block(0,0,0,4.91,11.34,6.42,shell)
      m.block(0,10.78,0,5.52,.83,7)
      m.block(0,1.13,3.13,3,8.62,.51,slate)
      m.block(0,1.5,3.37,2.13,7.93,.12,dark)
      m.block(0,0,0,5.72,1.25,7.31)
      for(const t of sides) for(let i=0;i<3;i++) m.block(t*1.79,11+i*.62,.27,1.54,.61,4.21-i,.3+rng()>.9?ash:white)
    })
    solids.block(s*9,0,21,5,12,6.48)
    m.at(s*13,0,-27,0,()=>{
      m.block(0,0,0,15.64,6,12.1)
      for(let j=-2;j<=2;j++) {
        m.at(j*3,0,6.64,0,()=>{
          m.block(0,.78,0,2.87,4.65,.28,dark)
          m.arch(3,4,1.08,5.71,1.17,8)
          for(const t of sides) m.block(t*1.29,0,0,.42,4,1.17)
        })
      }
      m.block(0,5.98,0,16,.54,14.87,ash)
      if(s<0) m.dome(6.51,5.62,3.74,24,true)
    })
    solids.block(s*13,0,-27,15.75,6.51,14.05)
    horizon.box(s*13,0,-27,15,8,13,white)
  }
  // The key is gone. Half the archivolt is still bound into the western pier.
  const block=new Stone('fracture')
  block.block(0,-.62,0,1.91,1.24,6.16,shell)
  block.block(0,-.56,0,2.03,1.12,6.55)
  ctx.mesh(surface('keystone',block.geometry()),{repeated:true})
  ctx.place('keystone',Array.from({length:7},(_,j)=>{
    const a=(j+.5)*.149
    return new Matrix4().makeRotationZ(-a).setPosition(-7.48*Math.cos(a),11.21+7.48*Math.sin(a),21)
  }))
  for(let i=0;i<157;i++) {
    const x=(rng()-.5)*71,z=22+15*(rng()-.5)
    if(Math.abs(x)<3.77 || Math.abs(Math.abs(x)-23)<2.55) continue
    const size=.42+rng()*1.64,yaw=rng()*3
    stone.push(pose(x,0,z,yaw,size))
    solids.at(x,0,z,yaw,()=>solids.block(0,0,0,1.13*size,.55*size,.71*size))
  }
  repeat(ctx,'towers',towers,140,turret)
  repeat(ctx,'debris',stone,92,(r,detail)=>{
    r.block(0,-.22,0,1.19,.7,.81,ash)
    if(detail) r.block(.12,.43,0,.86,.142,.69,shell)
  })
  ctx.mesh(surface('breach',m.geometry()))
  ctx.collider('garrison',solids.geometry())
  ctx.silhouette(horizon.surface('fallen'))
}
