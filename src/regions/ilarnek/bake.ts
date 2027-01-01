import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { collider, pose, tau } from '../hatheg-kla/paint.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { garden } from '../../flora/index.ts'
import { lane, towns, type Town } from './plan.ts'
import { district } from './district.ts'
import { archive, hall } from './halls.ts'
import { Mason, house, trade, clay, cream, dark, gilt, wood } from './workshop.ts'

export const inputs=['build/world-patches.json','src/regions/hatheg-kla/{paint,ground}.ts','src/regions/ilarnek/*.ts','src/flora/*.ts']

function market(id:Town){
  const g=new Mason(),shell=new Mason()
  const {tile,wool,dust}=trade[id]
  for(const s of [-1,1]){
    const front=new Mason()
    for(const x of [-2.61,2.61]){
      front.rod([x,-.21,0],[x,4.09,0],.142,.11,wood)
      front.rod([x,0,2.75],[x,3.65,2.75],.11,.09,dark)
      front.box(x,3.79,0,.42,.4,.42,gilt)
    }
    front.awning(0,4.06,0,5.48,2.8,s===1?tile:wool)
    front.box(0,0,1.26,5.23,1.14,1.74,dust)
    front.box(0,1.14,1.26,5.3,.13,1.86,wood)
    for(let j=0;j<5;j++){
      const x=j-2
      if(s===-1){
        if(id==='thraa') front.jar(x,1.27,1.01,j%2?.96:1.35,j%2?clay:cream)
        else for(let k=0;k<3;k++){
          const y=1.28+k*.21
          front.box(x,y,1.31,.96,.17,1.08,k===1?wool:j%2?tile:gilt)
          front.box(x,y,1.77,.125,.178,1,cream)
        }
      }else{
        for(let k=0;k<3;k++){
          const z=.72+.48*k
          front.turn(x,z,[[1.27,.116],[1.32,.148,gilt],[1.43,.061,tile],[1.5,.131,tile],
            [1.71,.217,tile],[1.76,.213,gilt],[1.72,.187,gilt],[1.51,0,dark]],10)
        }
      }
    }
    const p=pose(10,0,s*9.7,s===-1?0:Math.PI)
    g.add(front,p)
    shell.box(10,-.38,s*8.18,5.49,1.69,2.71,dust)
  }
  return {g,shell}
}

export const bake:Bake=async ctx=>{
  const id=ctx.site.id as Town
  const {landmark}=towns[id],bed=ground(ctx,110,221),rng=random(id+'/Ai')
  const houses=district(id)
  const city=new Mason(),glass=new Mason(),far=new Mason(),trim=new Mason(),yard=new Mason(),walls=new Mason()
  const centre=pose(-19,0,0,tau/4)
  const main=hall(id)
  if(id==='kadatheron')archive(ctx,centre)
  city.add(main.g,centre)
  walls.add(main.shell,centre)
  glass.add(main.glass,centre)
  far.add(main.far,centre)
  ctx.mesh(city.surface(landmark))
  const stalls=market(id)
  trim.add(stalls.g,pose(0,0,0))
  walls.add(stalls.shell,pose(0,0,0))
  const skyline=new Mason(),pots=new Mason(),jars=[]
  pots.jar(0,0,0,1.42,clay)
  pots.jar(-.89,0,.11,.91,trade[id].tile)
  for(let i=0;i<4;i++) {
    const {g,detail,shell,glass:panes,far:roof,w,d,height,door}=house(id,i)
    const plans=houses.filter(h=>h.kind===i).map(({x,z,yaw})=>pose(x,0,z,yaw))
    g.instances(ctx,'dwelling-'+i,plans,64)
    detail.instances(ctx,'facade-'+i,plans,42)
    collider(ctx,'houses-'+i,shell.geometry(),plans)
    const proxy=new Mason()
    proxy.box(0,-1,0,w,height+2,d,trade[id].wall)
    proxy.box(0,height,0,w+.56,.67,d+.6,trade[id].tile)
    for(const p of plans){
      glass.add(panes,p)
      far.add(roof,p)
      skyline.add(proxy,p)
      const x=door>0?-3.1:3.12
      jars.push(p.clone().multiply(pose(x,0,d/2+.74,x<0?Math.PI:0,.85+rng()*.28)))
    }
  }
  pots.instances(ctx,'pitchers',jars,42)
  skyline.box(-19,-1,0,20,11,19,trade[id].wall)
  skyline.box(-19,10,0,17,2,16,trade[id].tile)
  if(id==='ilarnek')skyline.turn(-19,0,[[11,10],[18,7,cream],[28,5,clay],[35,0,trade[id].tile]],8)
  if(id==='kadatheron')for(const z of [-7,7])skyline.turn(-11,z,[[0,3.2],[20,2.9,clay],[23,0,trade[id].tile]],8)
  ctx.silhouette(skyline.surface('terraces'))
  ctx.collider('hall',walls.geometry())
  ctx.mesh(far.surface('district'))
  ctx.mesh(trim.surface('wares'))
  glass.authored(ctx,'oil')
  const {tile,dust}=trade[id]
  for(let j=-51;j<51;j++) for(let i=-39;i<34;i++){
    const x=i+(j%2?.5:0),z=j+.5
    const cross=Math.abs(z)<4 && x> -35 && x<26
    const nave=Math.abs(x+19)<11.4&&Math.abs(z)<10.8
    const plaza=Math.abs(z)<12&&x> -11&&x<14
    const u=Math.abs(x-lane(id,z))
    if(!cross&&!nave&&!plaza&&u>4.5+rng()*.8)continue
    const border=nave&&(Math.abs(z)>9.7||Math.abs(Math.abs(z)-3.9)<.42)
    const col=border?tile:nave?(i+j)%2?dust:0x917057:rng()<.28?0x755843:0x846453
    const y=.038
    const light=(nave?.54:.9)*(.76+.32*rng())
    yard.quad([x-.5,y,z+.47],[x+.47,y,z+.47],[x+.47,y,z-.5],[x-.5,y,z-.5],col,light)
    yard.quad([x+.47,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z-.5],[x+.47,y,z-.5],0x624e40,light)
    yard.quad([x-.5,y,z+.5],[x+.47,y,z+.5],[x+.47,y,z+.47],[x-.5,y,z+.47],0x624e40,light)
  }
  ctx.mesh(yard.surface('court'))
  const plants=garden(ctx)
  for(let i=0;i<2400;i++){
    const x=rng()*124-62,z=rng()*124-62
    if(Math.abs(x-lane(id,z))<5||Math.abs(z)<5||Math.abs(x)<30&&Math.abs(z)<11)continue
    if(Math.sin(.75*x+z*.32)+Math.cos(.61*z)<.19)continue
    plants.add('sedge',x,bed(x,z)-.05,z,rng()*tau,.6+.4*rng())
  }
  plants.bake()
}
