import { Matrix4 } from 'three'
import { jets, type Arc } from '../_kit-oukranos/jet.ts'
import { random } from '../../core/random.ts'
import type { Bake, BakeContext } from '../../core/site.ts'
import { polar,tau } from '../_kit-west/plan.ts'
import { custom, horizon, repeat } from '../_kit-coast/form.ts'
import { Body, Stone, gilding, ivory, pose, seat, shade, sides, stair } from '../_kit-oukranos/stone.ts'
import { gardenLands } from '../_kit-oukranos/garden.ts'
export { inputs } from '../_kit-oukranos/stone.ts'

const red=0xb85646, wine=0x903836, jade=0x387a68, green=0x6a9b7c, cream=0xffdfac
const floor=48.15, lower=38.43
const pinnacles=[
  [-32.1,21.7,11.6],[-22.4,-4,16.8],[-12.1,-21.6,21],
  [12.1,-21.6,21],[22.4,-4,16.8],[32.1,21.7,11.6],
]

function terraces(ctx:BakeContext,body:Body) {
  const stairway=new Stone('terrace stair'),greenStone=new Stone('moss'),redStone=new Stone('blood')
  const water=new Stone('Oukranos entering')
  for(let i=0;i<4;i++) {
    const y=floor-1.8*(i+1),z=27.35+7.5*i,w=39+i*2.6
    for(const s of sides) {
      const c=(i%2?jade:red),m=i%2?greenStone:redStone
      const rise=y-35
      const x=(w+6.5)/2
      const base=i===3?39.8:35
      m.slab(c,s*x,base,z+3.75,w-6.5,y-base,7.5,.14)
      m.slab(c,s*x,y-.42,z+7.34,w-6.3,.31,.68)
      if(i===3) {
        m.slab(c,s*8.2,34,z+3.75,3.4,5.86,7.5)
        m.slab(c,s*(w+14.1)/2,34,z+3.75,w-14.1,5.86,7.5)
        m.at(pose(s*12,36.4,z+6.9),()=>{
          m.arch(green,2.24,1.87,2.15,1.2,3.54,1.11)
          m.at(pose(0,0,.54),()=>m.mould(jade,1.87,2.15,1.2,.28,.22))
        })
        const slot=37.73+s*.46
        water.patch(0x4cabb2,6,7,(u,v)=>[12*s+(u-.5)*(3.9+v*1.2),slot+.037*v+.07*(u-.5),51+(1-v)*9])
        for(let k=0;k<4;k++) {
          const p=12*s-1.34+.74*k
          water.patch(0xc8f8e5,1,8,(u,v)=>[p-u*.13+.16*Math.sin(4*v+k),slot+.074+.05*v,60.5-v*3.9])
        }
      }
      body.box(s*x,35,z+3.75,w-6.5,rise,7.5)
    }
    stair(stairway,body,cream,0,y,z+5.85,13,1.8,5.85)
    stairway.slab(cream,0,35,z+6.675,13.02,y-35,1.65)
    body.box(0,35,z+6.675,13,y-35,1.65)
  }
  for(const s of sides) for(let i=0;i<4;i++) {
    const y=floor-1.8*(i+1),z=27.35+7.5*i
    greenStone.slab(jade,s*6.91,y-.19,z+3.45,.84,.62,7.01)
    redStone.slab(red,s*6.91,y+.41,z+3.45,.93,.17,7.04)
    greenStone.turn(jade,s*6.91,z+6.92,[[y-.36,.69],[y+.58,.69],[y+.74,.8],[y+.93,.8],[y+1.12,.51],[y+1.12,0]])
    greenStone.turn(jade,s*6.91,z+6.92,[[y+1.1,.37],[y+1.39,.54],[y+1.58,.44],[y+1.94,0]])
  }
  // Fifty-four broad treads go down on either side of the narrow bridge.
  // The water is over ten metres lower than the sunlit entrance.
  const top=new Stone('court')
  function slab(l:number,b:number,r:number,f:number,y:number) {
    top.slab(y===floor?cream:green,(l+r)/2,34,(b+f)/2,r-l,y-34,f-b)
    body.box((l+r)/2,34,(b+f)/2,r-l,y-34,f-b)
  }
  slab(-37,-27.35,37,-15,floor)
  slab(-37,16,37,27.35,floor)
  top.slab(cream,0,47.25,6.25,10,.9,19.5)
  body.box(0,47.25,6.25,10,.9,19.5)
  for(const s of sides) {
    slab(s<0?-37:11,-15,s<0?-11:37,16,floor)
    stair(stairway,body,ivory,s*8,lower,-2.9,6,floor-lower,18.9,Math.PI)
    slab(s<0?-11:5,-15,s<0?-5:11,-2.9,lower)
  }
  slab(-5,-6.68,5,16,lower)
  slab(-5,-15,5,-13.4,lower)
  const pool=new Stone('basin')
  for(const s of sides) {
    pool.slab(green,5*s,lower-.18,-10,.59,.37,6.93)
    pool.slab(jade,s*4.28,lower,-14.35,1.06,4.03,1.15)
    pool.at(pose(3.96*s,lower,-12.99),()=>pool.column(green,.62,9.98))
    body.post(3.96*s,lower,-12.99,.74,10)
  }
  pool.slab(green,0,lower,-14.65,10,.34,.72)
  pool.slab(jade,0,lower+9.39,-13,11.33,1.08,4.11)
  pool.slab(green,0,lower+9.14,-11.35,11.61,.39,1.22)
  pool.at(pose(0,lower+5.88,-12.86),()=>pool.arch(jade,5,3.66,.03,2.88,3.69,1.14))
  pool.at(pose(0,lower+5.88,-12.35),()=>pool.mould(green,3.61,.05,2.86,.36,.28))
  pool.slab(jade,0,34,-10.04,10,3.76,6.72)
  body.box(0,34,-10.04,10,3.76,6.72)
  water.patch(0x409a9a,24,16,(u,v)=>[u*10-5,38.04,-6.68-6.72*v])
  for(const s of sides) {
    pool.at(pose(2.43*s,37.9,-6.73,Math.PI),()=>{
      pool.slab(green,0,-.3,-.65,4.79,4.12,1.27)
      pool.slab(jade,0,3.73,-.56,4.79,.31,1.8)
      pool.pane(0x212237,1.51,1.13,1.47,.04)
      pool.mould(jade,1.53,1.13,1.48,.48,.4)
    })
    pool.slab(jade,s*2.43,37.7,-7.02,3.11,.85,.76)
  }
  for(const z of [-2,5,12]) for(const s of sides) {
    pool.at(pose(s*4.37,lower,z),()=>pool.column(green,.51,8.86))
    body.post(s*4.37,lower,z,.51,9)
  }
  body.box(0,lower,-6.12,9.65,3.31,1.26)
  for(const [name,model] of [['court-jasper',top],['pool-jasper',pool],['stair-jasper',stairway],
    ['terrace-green-jasper',greenStone],['terrace-red-jasper',redStone]] as const) seat(ctx,name,model,[0,38.25,0])
  custom(ctx,'channel-water',water)
  const spills=sides.flatMap(s=>[-1.05,-.35,.35,1.05].map((off):Arc=>({radius:.055,
    path:t=>[s*2.43+off*(1+.1*t),38.62-.58*t*t,-6.82-1.36*t]})))
  ctx.mesh({name:'spills',position:[0,0,0],geometry:jets(spills),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('spills',[new Matrix4()])
}

function tower() {
  const m=new Stone('pinnacled')
  m.turn(red,0,0,[[-.3,4.7],[.67,4.7],[.89,4.45],[1.18,4.22],[7.8,3.93],[8.6,3.97],
    [9.18,4.51],[9.56,4.59],[9.87,4.06],[10.48,3.47],[10.56,0]],12)
  m.inlay(1,()=>{
    m.turn(jade,0,0,[[.74,4.69],[1.29,4.39],[1.5,4.27],[2,4.24],[2.28,4.13]],12)
    m.turn(jade,0,0,[[8.9,4.43],[9.24,4.79],[9.62,4.74],[9.73,4.11]],12)
  })
  for(let i=0;i<8;i++) {
    const a=tau*i/8
    m.at(pose(...polar(3.99,a,2.32),a),()=>{
      m.inlay(1,()=>m.pane(shade,1,3.37,1.57,.17))
      m.mould(cream,1,3.37,1.57,.24,.28,9)
    })
    m.at(pose(...polar(2.73,a,10.3),a),()=>m.column(cream,.35,5.46,9))
  }
  m.turn(cream,0,0,[[9.95,3.64],[10.22,4.24],[10.39,4.21],[10.57,3.36]],12)
  m.turn(wine,0,0,[[10.43,1.95],[15.65,1.68]],10)
  m.inlay(1,()=>m.turn(jade,0,0,[[15.51,0],[15.51,3.18],[15.94,3.69],[16.28,3.75],[16.68,3.64]],12))
  m.turn(cream,0,0,[[16.41,3.7],[16.58,3.93],[16.72,3.89],[16.91,3.42]],12)
  m.turn(red,0,0,[[16.62,3.63],[17.55,3.17],[22.36,1.02],[24.9,.37],[25.35,0]],12)
  m.inlay(2,()=>{
    for(let i=0;i<12;i++) {
      const a=i*tau/12
      m.tube(gilding,[polar(3.66,a,16.6),polar(3.23,a,17.58),polar(1.06,a,22.37),polar(.36,a,24.89)],u=>.13-.07*u,5)
    }
    m.turn(gilding,0,0,[[23.72,.73],[24.5,.49],[24.88,.61],[25.41,.44],[27.96,0]])
  })
  return m
}

function court(ctx:BakeContext,body:Body,outline:Stone) {
  const crowns:Matrix4[]=[],columns:Matrix4[]=[],arches:Matrix4[]=[]
  const pivot=ctx.site.anchors.kiran.position
  const m=new Stone('galleries')
  // The upper drum bears on a circle of piers above the stairwell.
  m.turn(jade,0,6,[[59.05,0],[59.05,11.15],[59.67,11.93],[60.48,12.05],[61.07,11.26],
    [61.44,9.97],[62.8,9.53],[63.36,8.24],[63.51,0]],24)
  m.turn(red,0,6,[[60.23,12.09],[60.83,12.1],[61.02,11.61],[61.29,10.71]],24)
  for(const [x,z,h] of pinnacles) {
    crowns.push(pose(x,floor-pivot[1],z,0,1,h/10.5,1))
    body.post(x,floor,z,4.25,h+3)
    outline.turn(red,x,z,[[floor,4.6],[floor+1.49*h,3.5],[floor+2.6*h,0]],6)
  }
  crowns.push(pose(0,63.2-pivot[1],6,0,1.65,1.87,1.65))
  outline.turn(red,0,6,[[floor,11],[63,11],[63.2,7.4],[92,6],[114,0]],8)
  function pier(x:number,z:number,a:number) {
    columns.push(pose(x,floor,z,a))
    body.post(x,floor,z,.76,11)
  }
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      pier(s*(4.75+i*9.5),24,0)
      arches.push(pose(s*(i+1)*9.5,floor+7.23,24))
    }
    for(let i=0;i<4;i++) {
      const z=14-9.5*i
      pier(34*s,z,0)
      arches.push(pose(34*s,floor+7.23,z-4.75,Math.PI/2))
    }
    for(const x of [15.3,24.8,34]) pier(x*s,-24,0)
    for(const x of [20,29.5]) arches.push(pose(s*x,floor+7.23,-24))
    for(const z of [-11.5,-2,7.5,17]) pier(s*12.43,z,0)
    for(const z of [-6.75,2.75,12.25]) arches.push(pose(s*12.43,floor+7.23,z,Math.PI/2))
    for(const [x,z,w,d] of [[34,0,4.8,51],[12.4,3.1,3.9,31.9],[21,-24,28,5.1]]) {
      m.slab(jade,s*x,59,z,w,1.09,d)
      m.slab(ivory,s*x,60.09,z,w+.41,.38,d+.4)
      m.slab(red,s*x,60.47,z,w-.17,.52,d-.18)
    }
    for(const x of [6.55,15.06,23.3]) {
      m.at(pose(s*x,59,24),()=>m.column(cream,.28,1.74,10))
    }
  }
  arches.push(pose(0,floor+7.23,24))
  m.slab(jade,0,58.95,24,59,1.28,4.22)
  m.slab(cream,0,60.23,24,59.26,.53,4.67)
  m.slab(wine,0,60.76,24,58.9,.47,4.1)
  m.slab(cream,0,59,19.86,18,1.18,7.66)
  m.slab(red,0,60.18,19.86,17.61,.87,7.54)
  for(const s of sides) for(const z of [19.5,13.4,-1.76,-16.8]) {
    m.at(pose(s*4.58,floor,z),()=>m.column(cream,.68,11.17))
    body.post(s*4.58,floor,z,.69,11.2)
  }
  for(const z of [13.4,-1.76]) {
    arches.push(pose(0,floor+7.23,z))
    for(const s of sides) arches.push(pose(8.5*s,floor+7.23,z,0,.825,1,1))
  }
  for(const s of sides) {
    m.slab(wine,s*4.5,59,3.6,2.44,1.31,30.8)
    m.slab(cream,s*4.5,60.31,3.6,2.77,.59,30.96)
    m.slab(jade,s*4.5,60.9,3.6,2.29,.48,30.66)
    m.slab(red,s*4.5,58.96,-13.76,2.66,1.57,6.78)
    m.slab(cream,s*4.5,60.53,-13.76,2.98,.46,6.69)
    m.slab(jade,s*4.5,60.99,-13.76,2.51,.37,6.53)
  }
  m.slab(jade,0,59,-20.55,24,1.52,10.5)
  m.slab(cream,0,60.52,-20.55,24.6,.54,11.14)
  const col=new Stone('jasper shafts')
  col.column(cream,.81,10.97)
  for(const y of [1.64,8.68]) {
    col.turn(red,0,0,[[y,.71],[y+.12,.94],[y+.31,.94],[y+.46,.72]],16)
    col.turn(jade,0,0,[[y+.17,.952],[y+.242,.952]],16)
  }
  const arcade=new Stone('arcade')
  arcade.arch(cream,4.75,4.23,0,3.34,3.72,1.47)
  for(const s of sides) arcade.at(pose(0,0,.72*s,s>0?0:Math.PI),()=>arcade.mould(red,4.26,.12,3.29,.33,.24))
  repeat(ctx,'column-jasper',col,columns)
  repeat(ctx,'arch-jasper',arcade,arches)
  repeat(ctx,'pinnacle-jasper',tower(),crowns,112,pivot)
  body.add(m.geometry())
  seat(ctx,'roof-jasper',m,[0,60,0])
}

function litter(ctx:BakeContext) {
  const m=new Stone('the king of Ilek-Vad')
  m.slab(gilding,0,.19,0,1.57,.24,2.31)
  m.inlay(1,()=>m.slab(wine,0,.41,0,1.36,.28,1.98))
  for(const s of sides) {
    for(const k of sides) {
      m.turn(gilding,.6*s,k*.79,[[0,.12],[.08,.14],[.13,.084],[.23,.092]],8)
      m.turn(gilding,.78*s,k*1.11,[[2.12,.093],[2.32,.114],[2.59,0]],8)
    }
    m.rod(gilding,[.62*s,.25,-2.6],[.62*s,.25,2.6],.08)
    for(const k of sides) m.rod(gilding,[.64*s,.32,k],[.64*s,2.15,k],.064)
    m.inlay(1,()=>m.slab(red,s*.63,.62,0,.13,.56,2.07,.04))
  }
  m.slab(gilding,0,2.01,0,1.86,.16,2.61)
  m.turn(gilding,0,0,[[2.17,.91],[2.53,.63],[2.72,.32],[2.91,.08],[3,0]],14)
  ctx.mesh({name:'litter-gold',position:[13,floor,20],geometry:m.geometry(),ink:0,tone:1})
}

export const bake:Bake=async ctx=>{
  const body=new Body(),outline=new Stone('river temple')
  terraces(ctx,body)
  court(ctx,body,outline)
  outline.box(jade,0,35,10,78,13,82)
  outline.box(cream,0,57,24,58,4,5)
  horizon(ctx,outline)
  litter(ctx)
  body.box(13,floor,20,1.53,2.26,2.36)
  body.bake(ctx)
  const flowers=gardenLands(ctx),rng=random('a pleasant afternoon')
  for(const s of sides) {
    for(let j=0;j<8;j++) {
      const x=s*(58+23*rng()),z= -54+12*j
      flowers.add(j%3?'olive':'magnolia-tree',x,flowers.height(x,z)-.21,z,tau*rng(),1.24+rng()*.68)
    }
    for(let i=0;i<4;i++) for(let j=0;j<6;j++)
      flowers.add('rose',s*(9+i*2.71+j*1.46),floor-(i+1)*1.8,33.8+i*7.5,rng()*tau,1.18)
  }
  flowers.bake()
}
