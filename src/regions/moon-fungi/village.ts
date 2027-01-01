import type { Matrix4 } from 'three'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import { at } from '../_kit-basalt/units.ts'
import type { Body } from '../_kit-basalt/carving.ts'
import { arch, solid } from '../moon-city/city.ts'
import { circle, Form, pose, tau } from '../moon-city/form.ts'
import { distance, ground, type Point } from '../moon-city/plan.ts'

export function huts(body:Body) {
  const rnd=random('a stretch of leprous coast')
  const doors:Matrix4[]=[], homes:Point[]=[]
  const buildings=new Form(),skyline=new Form()
  const sites:Point[]=[[-22,-135],[-52,-160],[12,-148],[46,-199],[15,-219],[54,-256],[82,-233],[132,-219],
    [133,-248],[195,-352],[209,-363],[326,-402],[378,-454],[444,-445],[570,-542],[579,-565],[643,-505],
    [701,-565],[729,-586],[796,-598],[762,-628],[786,-636],[802,-653],[820,-619],[776,-577],
    [716,72],[743,60],[763,49],[733,83],[691,59],[680,83],[731,107]]
  for(const [i,[x,z]] of sites.entries()) {
    const y=ground(x,z)-80
    const r=5.1+2.58*rnd(), h=2.88+rnd(),bulge=1.2+1.6*rnd()
    const l=at([x-780,y,z+620],i*1.42), yaw=Array.from({length:24},(_,k)=>{
      const a=tau*k/24
      const tx=x+r*Math.sin(a),tz=z+r*Math.cos(a)
      const near=ground(tx,tz)
      return {a,score:Math.abs(y+80-near)*8+distance(tx,tz)}
    }).sort((a,b)=>a.score-b.score)[0].a
    const ring=(height:number,radius:number,n=32)=>circle(n,a=>{
      const w=radius*(1+.041*Math.sin(a*4+i)+.028*Math.cos(3*a))
      return l(w*Math.sin(a),height,w*Math.cos(a))
    })
    const rows=[ring(-8,r+.24),ring(.3,r+.24),ring(.47,r+.08),ring(.54,r),ring(h,r-.13)]
    buildings.skin('dryStone',.66,rows,.23)
    const lip=ring(h+.41,r+.37)
    const roof=[ring(h-.1,r-.18),ring(h-.08,r+.39),ring(h+.02,r+.48),lip]
    for(let j=1;j<=7;j++) {
      const t=j*.205
      roof.push(ring(h+.41+bulge*Math.sin(t),(.37+r)*Math.cos(t)))
    }
    buildings.skin('slate',.81,roof,.45)
    buildings.cap('slate',.66,roof.at(-1)!)
    solid(body,[rows[0],rows[4],...roof.slice(3).filter((_,k)=>k%2===1)])
    const a=x+r*Math.sin(yaw),b=z+r*Math.cos(yaw)
    doors.push(pose(a-780,ground(a,b)-80,b+620,yaw))
    if(i>=18 && i<25) {
      const top=ring(h+bulge,.68,6)
      skyline.skin('dryStone',.7,[ring(-4,r,6),ring(h,r,6),top])
      skyline.cap('slate',.61,top)
    }
    homes.push([x,z])
  }
  const frame=new Form()
  arch(frame,false)
  return {homes,buildings,door:frame.geometry(),doors,skyline}
}

export function temples(body:Body) {
  const f=new Form(),randomHeight=[.36,1,.71,.98,.22,.51,1]
  f.faceted=true
  // Antipodal pairs break at exactly corresponding places, even on the smaller inner circuit.
  for(const [i,scale] of [1,.54].entries()) {
    for(let k=0;k<14;k++) {
      const a=tau*k/14+.21*i, x=820+54*scale*Math.cos(a),z=86+34*scale*Math.sin(a)
      const y=ground(x,z)-80
      const size=randomHeight[k%7], h=(i?68:45)*size
      function shaft(r:number,t:number,broken=false):Vec3[] {
        return circle(18,(b,j)=>{
          const q=r*scale*(j%2?.93:1)
          const breakage=broken?scale*(1.2*Math.cos(2*b)+Math.sin(7*b)+.4*Math.sin(3*b)):0
          return [x-780+q*Math.sin(b)-t*.14*Math.cos(a),y+t+breakage,z+620+q*Math.cos(b)-t*.14*Math.sin(a)]
        })
      }
      const base=shaft(3.98,-11), heel=shaft(3.9,2.8),top=shaft(2.18,h,true)
      const course=[base,shaft(4.1,1.68),shaft(4.32,1.88),shaft(4.31,2.45),heel,shaft(2.77,3.07),shaft(2.48,h*.6),top]
      f.skin('lichenMarble',.91,course)
      if(size===1) {
        const cap=shaft(4.9,h+2.72,true)
        f.skin('trim',.89,[top,shaft(2.55,h+.8,true),shaft(5.13,h+1.82,true),shaft(5.19,h+2.39,true),cap])
        f.cap('lichenMarble',.71,cap)
      } else f.cap('lichenMarble',.84,top)
      solid(body,[base,heel,top])
    }
  }
  return f
}
