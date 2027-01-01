import { goods } from '../_kit-middle/houses.ts'
import { Piece, body, half, pi, pose, sides, type Yard, type P } from '../_kit-wayside/model.ts'
import { arch, brass, gable, lamp, slate, stack, stone } from '../_kit-wayside/joinery.ts'
import { cross, lane, pew, slope } from './plan.ts'

const white=0xfff3e4
export function cottage(f:Piece,floors:number,tint:number,shutter:number,brick=false) {
  const h=3.06*floors+.47
  f.of('dryStone',()=>f.block(stone,0,-2.52,0,7.27,2.93,6.23))
  f.of(brick?'brick':'plasterPale',()=>f.block(tint,0,.29,0,7,h-.29,6))
  gable(f,7,6,h,2.67,tint)
  stack(f,2.17,h-1.53,-1.17,4.08,1+floors%2)
  f.of('oak',()=>{
    f.block(shutter,0,-.02,3.04,1.35,2.49,.18)
    f.block(0x805c41,0,2.51,3.32,1.92,.16,.93)
    for(const s of sides) f.block(white,.734*s,0,3.13,.15,2.52,.25)
    f.block(white,0,2.71,3.16,1.71,.13,.22)
  })
  f.of('bronze',()=>f.oval(brass,.42,1.06,3.17,.09,.09,.095))
  f.of('flagstones',()=>f.block(stone,0,-1.43,3.31,2.1,1.49,.92))
  for(let side=0;side<4;side++) f.at(pose(0,0,0,side*half),()=>{
    for(const s of sides) for(let i=0;i<floors;i++) {
      const x=s*(side%2?1.33:2.09),y=.94+i*3.06,z=side%2?3.53:3.03
      f.of('plain',()=>f.box(0x334251,x,y,z,1.24,1.48,.09))
      f.of('oak',()=>{
        f.box(white,x,y,z+.074,.077,1.48,.075)
        f.box(white,x,y+.86,z+.085,1.22,.095,.09)
        for(const t of sides) f.box(white,x+t*.67,y-.11,z+.08,.13,1.66,.19)
        if(!side) f.block(shutter,x+s*.97,y,z+.07,.45,1.44,.13)
      })
      f.of('trim',()=>{
        f.block(white,x,y-.14,z+.12,1.59,.16,.42)
        f.box(stone,x,y+1.46,z+.07,1.62,.13,.25)
      })
    }
  })
}

function nave(w:Yard,lights:Piece) {
  const f=w.part('chancel'),oak=0x78422a
  f.at(pose(cross,pew,0),()=>{
    f.of('flagstones',()=>f.block(0xc3b7ab,0,-.39,11.89,6.93,.47,19.31))
    f.of('oak',()=>{
      for(const s of sides){
        f.block(oak,s*1.69,.06,3.7,.16,3.6,1.89)
        f.block(oak,s*1.81,.13,19.93,.25,1.08,1.24)
      }
      f.block(oak,0,1.1,19.93,4.23,.18,1.35)
      for(const z of [10.3,13.6,16.9,20.2]){
        f.block(oak,0,7.59,z,8.38,.31,.31)
        for(const s of sides)f.beam(oak,[s*3.98,5,z],[s*1.46,7.62,z],.24)
      }
    })
    f.of('plain',()=>f.oval(0x366277,0,4.97,20.94,2.34,2.34,.117,24))
    f.of('trim',()=>{
      f.hoop(stone,0,4.97,20.83,2.26,.17,32)
      f.hoop(stone,0,4.97,20.78,.61,.095)
      for(let i=0;i<8;i++)f.at(pose(0,4.97,20.77).multiply(pose(0,0,0).makeRotationZ(i*pi/4)),()=>{
        f.hoop(stone,0,1.39,0,.53,.069,14)
        f.rod(stone,[0,.61,0],[0,.91,0],.086)
        f.rod(stone,[0,1.92,0],[0,2.28,0],.087)
      })
    })
    for(const s of sides){
      const x=s*1.64
      lights.at(pose(cross,pew,0),()=>lamp(f,lights,x,1.79,19.91,1.37))
    }
  })
  w.solid(cross,pew-.39,11.89,6.93,.47,19.31)
  w.solid(cross,pew,19.93,4.23,1.28,1.35)
  const bench=new Piece('pews'),rows=[]
  bench.of('oak',()=>{
    bench.block(oak,0,.39,0,2.23,.13,.59)
    bench.block(oak,0,.51,-.25,2.23,.51,.1)
    for(const s of sides){
      bench.block(oak,s*1.08,0,0,.14,.8,.61)
      bench.turn(oak,s*1.08,-.24,[[.75,.12],[1.09,.11],[1.19,.157],[1.31,0]],8)
    }
  })
  for(const s of sides)for(const z of [11.26,13.12,14.98,16.84]){
    const x=cross+s*2.64
    rows.push(pose(x,pew+.08,z))
    w.solid(x,pew,z,2.31,1.08,.61)
  }
  w.repeat('pews',bench,rows)
}

function abbey(w:Yard,lights:Piece) {
  nave(w,lights)
  const f=w.part('abbey'),grey=0xb9aea0
  const m=pose(cross,pew,6)
  f.at(m,()=>{
    // Recessed belfry below a parapet with four corner pinnacles.
    f.block(grey,0,4.59,0,7.2,9.21,7.2)
    for(const s of sides){
      f.block(grey,s*3.19,-2.1,0,.82,6.74,7.2)
      f.block(grey,s*2.34,-2.1,-3.21,1.36,6.72,.78)
    }
    f.of('trim',()=>{
      for(const y of [5.7,12.84,13.51,18.26]) f.block(stone,0,y,0,7.68,.31,7.68)
      for(const s of sides) for(const t of sides) {
        f.block(stone,3.38*s,-.6,3.38*t,.87,20.2,.87)
        f.block(stone,3.38*s,19.44,3.38*t,1.08,.29,1.08)
        f.turn(grey,3.38*s,3.38*t,[[19.71,.59],[21.4,.11],[21.61,0]],6)
      }
    })
    for(let i=0;i<4;i++) f.at(pose(0,0,0,half*i),()=>{
      for(let j=-1;j<=1;j++){
        f.block(grey,j*2.82,13.76,3.23,1.13,4.5,.66)
        f.block(stone,j*2.14,18.42,3.28,1.16,.9,.61)
      }
      for(const s of sides) {
        arch(f,s*1.41,16.1,3.4,.87,1.47,.19)
        f.block(grey,s*1.41,17.46,3.23,1.78,.77,.7)
        f.of('bronze',()=>f.turn(0xb68842,s*1.41,2.35,[[14.97,.53],[15.13,.57],[15.37,.33],[15.97,.25],[16.15,.07],[16.56,.045]],10))
      }
      for(const y of [6.8,10]) {
        f.of('plain',()=>f.block(0x423c3e,0,y,3.61,1.21,1.82,.14))
        arch(f,0,y+1.31,3.74,.67,.82,.12)
        f.box(stone,0,y,3.73,.11,1.8,.19)
        f.block(stone,0,y-.21,3.72,1.78,.26,.55)
      }
    })
    f.at(pose(0,0,9.6),()=>{
      f.block(grey,0,7.93,0,9,.57,12)
      f.block(grey,0,-1.98,5.69,9,10.11,.62)
      for(const s of sides){
        f.block(grey,s*4.18,-2.41,0,.64,10.49,12)
        f.block(grey,s*3.64,-2.43,-5.74,1.68,10.53,.51)
        f.block(grey,s*3.63,-.55,-.02,.74,.64,11.92)
      }
      gable(f,9,12,8.5,4,grey)
      for(const s of sides) for(const z of [-5,-1.4,2.2,5.6]){
        f.block(stone,s*4.57,-1.94,z,1.18,8.23,.81)
        f.block(stone,s*4.55,6.2,z,.72,2.23,.71)
        if(z>5) continue
        f.at(pose(s*4.56,2.34,z+1.81,s*half),()=>{
          f.of('plain',()=>f.block(0x384050,0,0,0,1.7,4.15,.15))
          arch(f,0,3.48,.14,.88,1.22,.14)
          for(const t of sides) f.block(stone,t*.3,0,.17,.108,3.86,.21)
          f.block(stone,0,-.12,.11,2.16,.22,.5)
        })
      }
    })
    f.at(pose(0,0,-3.62,pi),()=>{
      for(const s of sides) f.block(stone,s*1.92,-.32,.17,.56,3.38,.89)
      f.arch(stone,0,2.97,.2,1.66,1.41,.56,.94)
    })
  })
  for(const s of sides){
    w.solid(cross+s*3.19,pew-2,6,.82,20,7.2)
    w.solid(cross+s*2.56,pew-2,2.82,2.09,7,1.01)
    w.solid(cross+s*4.18,pew-2,15.6,.64,10.43,12)
  }
  w.solid(cross,pew+4.59,6,7.2,13.8,7.2)
  w.solid(cross,pew+7.93,15.6,9,.57,12)
  w.solid(cross,pew-2,21.29,9,10.43,.62)
  w.distant.at(m,()=>{
    w.distant.box(grey,0,-2,0,7.2,20,7.2)
    w.distant.box(grey,0,-2,9.6,9,11,12)
    for(const s of sides) for(const t of sides) w.distant.box(stone,3.4*s,18,3.4*t,.8,3.1,.8)
  })
  const graves=[],g=new Piece('ancestors')
  g.of('granite',()=>{
    g.block(0xb5b1a2,0,-.26,0,1,1.42,.31)
    g.arch(0x9e9f94,0,1.14,0,.04,.05,.47,.31,12)
    g.block(0x97a086,0,-.32,.7,1.27,.46,2.21)
    g.block(stone,0,.5,.17,.12,.72,.13)
    g.block(stone,0,.86,.17,.51,.12,.13)
  })
  for(let i=0;i<13;i++) {
    const x=cross+(i%2?1:-1)*(8.1+i%4*.62),z=1.5+Math.floor(i/2)*3.22
    const p=pose(x,pew,z,pi+.3*(w.rand()-.5),.75+.29*w.rand())
    graves.push(p)
    w.solids.push(body(0,-.21,0,1,1.48,.3).applyMatrix4(p))
  }
  w.repeat('ancestors',g,graves)
}

function cobbles(w:Yard) {
  const road=w.part('street')
  road.of('cobbles',()=>road.patch(0xdad2c6,78,6,(u,v)=>{
    const x=20+78*u
    return [x,slope(x)+.125-.058*(2*v-1)**2,lane(x)+2.78*(1-2*v)]
  }))
  const f=w.part('quay')
  f.of('dryStone',()=>f.block(0xb4b0b0,101,-34,-13,8,5.89,32))
  f.of('flagstones',()=>f.block(stone,101.4,-28.36,-13,8,.5,32.28))
  w.solid(101,-34,-13,8,6.14,32)
  for(const z of [-23,-17,-11,-5,1]) f.of('iron',()=>f.turn(0x54454a,104.15,z,[[-28,.24],[-27.71,.24],[-27.67,.14],[-27.34,.14],[-27.32,.23],[-27.18,.23],[-27.18,0]],10))
  goods(w,'barrel',[pose(100,-27.87,-18),pose(100.5,-27.87,-18.93),pose(101,-27.87,-17.78),pose(98.5,-27.87,-5.4)])
  goods(w,'crate',[pose(102,-27.87,-4,.4),pose(100.8,-27.87,-4.5,-.24)])
}

function pilotBoats(w:Yard) {
  const boat=new Piece('pilot-boat')
  for(const s of sides) {
    const rib=(u:number,v:number,inner=0):P=>{
      const t=2*u-1
      return [t*4,.17+1.23*v+.63*t**4,s*(.074+(.47+.96*v)*(1-t*t)-inner)]
    }
    boat.of('timber',()=>boat.patch(0x7e4b33,20,5,(u,v)=>rib(s>0?u:1-u,v)))
    boat.of('oak',()=>boat.patch(0xc88959,20,5,(u,v)=>rib(s>0?1-u:u,v,.062)))
    boat.of('lacquer',()=>boat.tube(0x355354,Array.from({length:21},(_,i)=>rib(i/20,1)),()=>.1,8))
    boat.of('oak',()=>boat.rod(0x955335,[s*3.92,.57,0],[s*4.17,2.19,0],.15))
  }
  boat.of('oak',()=>{
    for(let i=-2;i<=2;i++) boat.block(0xa26b46,i,1.08,0,.36,.15,2.44-i*i*.14)
    boat.block(0x8d4d23,0,.41,0,6,.12,1.54)
    boat.rod(0x805032,[1,.25,0],[1,6.89,0],.11,.064)
    boat.rod(0x805032,[-2.88,4,.16],[1.06,5.71,.16],.079)
  })
  boat.of('canvas',()=>boat.tube(0xd9cea9,[[-2.83,4.1,.16],[-1,4.77,.17],[.94,5.76,.19]],()=>.21,9))
  const boats=[pose(101,-27.95,-25,half,.82),pose(100,-27.9,-.86,-half,.71)]
  w.repeat('boat',boat,boats)
  for(const m of boats) w.solids.push(body(0,0,0,7,1.26,2.45).applyMatrix4(m))
}

export function village(w:Yard,lights:Piece) {
  abbey(w,lights)
  cobbles(w)
  pilotBoats(w)
  for(const [i,xs] of [[30,51,76,86],[41,65,95],[35,57,82],[46,69,93]].entries()){
    const model=new Piece('cottage-'+i),lots=[]
    const floors=i===0||i===2?1:2
    const tint=[white,0xffe3c4,0xe3e3cd,0xdfd8c7][i],shutter=[0x466379,0x884f44,0x476854,0x396c7d][i]
    cottage(model,floors,tint,shutter)
    for(const x of xs) {
      const s=i<2?1:-1,a=(s>0?pi:0)+.27*(w.rand()-.5),z=lane(x)+s*(6.7+w.rand()*.93)
      const m=pose(x,slope(x),z,a,.92+w.rand()*.1,1,1)
      lots.push(m)
      w.solids.push(body(0,-2.5,0,7,3.12*floors+2.8,6).applyMatrix4(m))
      w.distant.at(m,()=>{
        const h=3.06*floors+.47
        w.distant.box(white,0,-2.4,0,7,h+2.4,6)
        for(const t of sides) w.distant.face(slate,[t*3.7,h,t*3.2],[t*3.7,h,-t*3.2],[0,h+2.68,-t*3.2],[0,h+2.68,t*3.2])
      })
      if(x%3) lights.at(m,()=>lights.box(0xffbd61,2.09,.95,3.084,1.21,1.45,.019))
    }
    const far=new Piece('far-cottage'),h=3.06*floors+.47
    far.of('dryStone',()=>far.box(stone,0,-2.52,0,7.27,2.93,6.23))
    far.of('plasterPale',()=>far.box(tint,0,.38,0,7,h-.38,6))
    far.of('brick',()=>far.box(0xbc8566,2.17,h-1,-1.17,1,4.27,.82))
    for(const s of sides){
      far.face(tint,[-3.5*s,h,3*s],[3.5*s,h,3*s],[0,h+2.56,3*s])
      far.of('slate',()=>far.face(slate,[s*3.83,h,s*3.42],[s*3.83,h,-s*3.42],[0,h+2.67,-s*3.42],[0,h+2.67,s*3.42]))
    }
    far.of('oak',()=>{
      far.box(shutter,0,-.3,3.06,1.37,2.81,.24)
      far.box(white,0,2.5,3.18,1.99,.24,.56)
    })
    for(let j=0;j<4;j++)far.at(pose(0,0,0,j*half),()=>{
      const z=j%2?3.58:3.08
      for(let l=0;l<floors;l++) for(const s of sides) {
        const x=(j%2?1.33:2.09)*s,y=.94+l*3.06
        const flat=(c:number,x:number,y:number,w:number,h:number,d:number)=>
          far.face(c,[x-w/2,y,z+d],[x+w/2,y,z+d],[x+w/2,y+h,z+d],[x-w/2,y+h,z+d])
        far.of('plain',()=>flat(0x3f5058,x,y,1.29,1.52,-.04))
        far.of('oak',()=>{
          flat(white,x,y,.09,1.52,.046)
          flat(white,x,y+.83,1.3,.11,.061)
          for(const t of sides)flat(white,x+t*.68,y,.14,1.52,.05)
          if(!j)flat(shutter,x+s*.97,y,.43,1.48,.06)
        })
        far.of('trim',()=>{
          flat(stone,x,y+1.48,1.59,.17,.11)
          far.box(stone,x,y-.15,z+.11,1.58,.17,.33)
        })
      }
    })
    const distant=far.geometry(),name='cottage-'+i
    w.ctx.mesh({name,geometry:model.geometry(),coarse:[distant,distant,distant],position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:24})
    w.ctx.place(name,lots)
  }
  const posts=w.part('harbour-lamps')
  for(const x of [27,48,59,77,96]){
    const z=lane(x)+(x%2?-2.5:2.5),y=slope(x)
    posts.of('iron',()=>posts.turn(0x544952,x,z,[[y-.32,.25],[y+.31,.25],[y+.37,.125],[y+2.71,.077],[y+2.9,.24]],10))
    lamp(posts,lights,x,y+3.33,z,1.31)
    w.solid(x,y-.34,z,.33,3.4,.33)
  }
}
