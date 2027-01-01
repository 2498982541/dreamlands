import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { drop, scatter, seat, type Bed } from '../_kit-rock/rocks.ts'
import type { gardenLands } from '../_kit-oukranos/garden.ts'
import { Pearl, copies, gilt, wood, pearl, rose, polar, pose, tau, type P } from '../_kit-pearl/stone.ts'
import { gate, districts } from './plan.ts'

function planter(m:Pearl) {
  m.inlay(10,()=>{
    for(let i=-1;i<=1;i++) {
      const x=i*1.44,down=3.7+i*.93
      const spray:P[]=[[x,1.63,.81],[x,2.38,1.23],[x+.14,2.39,2.31],[x,1.6,2.58],
        [x-.32,.31,2.65],[x+.11,-down*.54,2.72],[x-.17,-down,2.62]]
      m.tube(0x477034,spray,t=>.44-.33*t,5)
      if(m.level) continue
      for(let j=0;j<11;j++) {
        const h=j/11,d=.77-h*.31,az=j*2.4
        m.at(pose(x-.29*Math.sin(4*h),1.93-h*(down+1.91),2.61,az),()=>{
          m.patch(j%3?0x56813b:0x77952d,2,3,(u,v)=>
            [(u-.5)*d*(.018+Math.sin(Math.PI*v)),.18*Math.sin(v*3.1)-v*.47,d*v+(u===.5?.12:0)])
          if(j%3===0) m.oval(j%2?0xed4458:0xffa7a1,0,-.23,d*.72,.131,.169,.148,5)
        })
      }
    }
  })
  if(m.level) {
    m.box(rose,0,-.08,0,5.92,1.89,2.26)
    return
  }
  m.slab(rose,0,-.17,0,5.3,.62,1.94,.16)
  m.slab(pearl,0,.44,0,5.61,1.12,2.14,.23)
  m.slab(gilt,0,1.38,0,5.77,.12,2.23)
  m.slab(rose,0,1.49,0,5.94,.31,2.38)
  m.slab(wood,0,1.74,0,5.57,.13,2.07)
}

export function gardens(ctx:BakeContext,plants:ReturnType<typeof gardenLands>) {
  const rng=random('wild roses of Thran'), bed:Bed={},ledge=[]
  for(let i=0;i<100;i++) {
    const a=(i+.5)*gate
    const az=a+.014*rng()
    if(rng()<.71) {
      plants.add(i%4===0?'umbrella':i%3?'cypress':'orange',...polar(185-5*rng(),az,96.94),a,.61+.58*rng())
    }
    if(rng()<.66) {
      ledge.push(pose(...polar(189.24,a,97),a))
      for(let j=-2;j<=2;j++) {
        const angle=a+j*.0056
        plants.add('hawthorn',...polar(189.87,angle,98.69),rng()*tau,.68+rng()*.49)
        plants.add('rose',...polar(190.83,angle,98.91),rng()*tau,.91+rng()*.82)
      }
    }
    if(i<5||i>94) continue
    const large=rng()>.32
    if(large) {
      // Leave a clear walk around the plinth between the turrets and the rocks.
      const [x,,z]=polar(215.49,a)
      plants.add(i%3===0?'cypress':i%5?'orange':'umbrella',x,plants.height(x,z)-.19,z,a,.68+rng()*.55)
      const [u,,v]=polar(214.36,az)
      drop(bed,'boulder-1',seat('boulder-1',u,plants.height(u,v),v,.79+rng(),rng))
    }
    for(let j=0;j<5;j++) {
      const u=a+(rng()-.5)*.031,d=(j<2?213.32:210.26)+3.14*rng()
      const [x,,z]=polar(d,u)
      const h=d<213?20:plants.height(x,z)
      const kind=j<2?'stone-1':'pebble-1'
      drop(bed,kind,seat(kind,x,h,z,j<2?.36+.43*rng():.11+.17*rng(),rng))
      plants.add(j?'rose':'hawthorn',x+.47,h-.16,z,rng()*tau,.69+rng()*.63)
    }
  }
  copies(ctx,'hanging-garden',ledge,planter,[0,2])
  for(const {x,y,z,a,kind,tilt,width,open} of districts()) {
    if(open) continue
    for(let i=0;i<8;i++) {
      if(rng()>.31||kind===1) continue
      const angle=a+tilt+i*tau/8
      for(const t of [-1,0,1]) {
        const [dx,,dz]=polar(8.13*width,angle+t*.141)
        plants.add(t?'rose':'hawthorn',x+dx,y+(kind===2?11.18:8.18),z+dz,angle,rng()*.55+.67)
      }
    }
  }
  // At the shoulder of the moles the river still washes the bare rock.
  for(const side of [-1,1]) for(let j=0;j<37;j++) {
    const x=side*(55+34*rng()),z=215+15*rng()
    const h=plants.height(x,z)
    if(h<16.4||x<0&&Math.abs(x)<58) continue
    const rock=j%3?'boulder-1':'stone-1'
    drop(bed,rock,seat(rock,x,h,z,(j%3?1.02:.46)+rng()*.97,rng))
    if(h>17.36) plants.add(j%2?'rose':'hawthorn',x,h-.13,z,rng()*tau,.87+1.17*rng())
  }
  scatter(ctx,bed,{prefix:'shore-',cellSize:68})
  for(let i=0;i<208;i++) {
    const a=.46+rng()*5.33
    const [x,,z]=polar(217+32*rng(),a)
    if(Math.abs(a-gate*12)<.097||Math.abs(a-gate*82)<.078||!plants.soil(x,z)) continue
    plants.add(i%4?'hawthorn':i%3?'orange':'umbrella',x,plants.height(x,z)-.18,z,a,.74+rng()*.84)
  }
  for(let i=0;i<590;i++) {
    const a=.32+5.64*rng(),r=212.82+75*rng()**2
    for(let j=0;j<5;j++) {
      const [x,,z]=polar(r+rng()*1.23,a+.014*rng())
      if(!plants.soil(x,z)) continue
      plants.add(j%2?'meadow':i%3?'poppy':'iris',x,plants.height(x,z)-.08,z,tau*rng(),.68+.61*rng())
    }
  }
}
