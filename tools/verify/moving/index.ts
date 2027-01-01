import assert from 'node:assert/strict'
import { onRoad, roadsides, trains } from '../../../src/life/roads.ts'
import { sailings } from '../../../src/life/sailing.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { start, terrain } from '../routes/slice.ts'

// Walk both sides and the turns with the live controller. Check the width of the load
// separately: a traveller can fit through gaps a pannier or wheel cannot.
for(const [name] of trains) {
  const lane=roadsides[name], origin=lane.at(0)
  const sim=start([origin.x,terrain.sample('surface',origin.x,origin.z).height,origin.z])
  const {contact}=sim.world, c=new Controls(), p=sim.position, q=p.clone()
  const body={x:0,y:0,z:0,yaw:0,pitch:0,bank:0}
  c.forward=1
  let ticks=0, worst=0
  for(let m=0;m<2*lane.leg;m+=.5) {
    const at=name+' '+m+' m'
    onRoad(body,lane,m,terrain,{x:0,z:0},.75)
    const {x,z,yaw}=body
    const off=body.y+.02-terrain.sample('surface',x,z).height
    assert.ok(Math.abs(off)<.12,at+' feet off the ground '+off)
    const width=name==='skai'?1.12:.76
    for(const offset of [-width,0,width]) {
      q.set(x+offset*Math.cos(yaw),0,z-offset*Math.sin(yaw))
      q.y=terrain.sample('surface',q.x,q.z).height
      const floor=contact.support('surface',q)
      assert.ok(Math.abs(floor-q.y)<.14,at+' floor '+floor+' / '+q.y)
      q.y=floor+.03
      const w=terrain.water('surface',q.x,q.z)
      assert.ok(!w||w.level<q.y,at+' water')
      assert.ok(contact.clear('surface',q),at+' obstruction')
    }
    let k=0
    while(Math.hypot(p.x-x,p.z-z)>.36) {
      sim.yaw=Math.atan2(p.x-x,p.z-z)
      sim.step(c)
      assert.ok(++k<120,at+' stuck '+p.toArray())
    }
    ticks+=k
    worst=Math.max(worst,Math.abs(body.y-p.y))
  }
  console.log(name,(lane.leg*2).toFixed(1),'m',ticks,'steps, largest height difference',worst.toFixed(3))
}

// A traveller who stands anywhere near the way is passed at the side, never walked through.
const scenes=await Promise.all(siteIds.filter(id=>/^wayside-|^kuranes-manor$/.test(id)).map(readSite))
for(const [name] of trains) {
  const lane=roadsides[name]
  for(const [radius,clear] of [[.32,.8],[.75,1.2],[1.04,1.5]]) {
    const body={x:0,y:0,z:0,yaw:0,pitch:0,bank:0}
    let closest=Infinity
    for(let at=12;at<lane.run-12;at+=23) for(const side of [-1,-.4,0,.4,1]) {
      const {x,z,yaw}=lane.at(at), player={x:x+side*Math.cos(yaw),z:z-side*Math.sin(yaw)}
      for(let m=at-9;m<at+9;m+=.1) {
        onRoad(body,lane,m,terrain,player,radius)
        closest=Math.min(closest,Math.hypot(body.x-player.x,body.z-player.z))
      }
    }
    assert.ok(closest>=clear,name+' radius '+radius+' comes within '+closest+' m')
  }
  for(const site of scenes) for(let m=0;m<2*lane.leg;m++) {
    const {x,z}=lane.at(m), d=Math.hypot(x-site.origin[0],z-site.origin[2])
    assert.ok(site.frame!=='surface' || d>site.radius+2,name+' enters '+site.id+' at '+m+' m')
  }
}

for(const [name,course] of Object.entries(sailings)) {
  let minimum=Infinity
  for(let m=0;m<course.length;m+=4) {
    const {p,tangent:t}=course.pose(m)
    for(const across of [-45,-22,0,22,45]) {
      const depth=terrain.depth(p.x+across*t.z,p.z-across*t.x)
      assert.ok(depth>=2,name+' '+m+' m, depth '+depth)
      minimum=Math.min(minimum,depth)
    }
  }
  console.log(name,course.length.toFixed(1),'m, shallowest',minimum.toFixed(2),'m')
}
