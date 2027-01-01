import assert from 'node:assert/strict'
import { CatmullRomCurve3, Vector3 } from 'three'
import { Contact } from '../../../src/travel/collision.ts'
import { population } from '../../../src/regions/baharna/life.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { alley, bend, canalAt, face, level, moles, outlet, pier, port, quay, road } from '../../../src/regions/baharna/plan.ts'
import { origin, rim } from '../../../src/regions/yath/plan.ts'
import { site as ruins } from '../../../src/regions/yath-ruins/site.ts'
import { court } from '../../../src/regions/yath-ruins/plan.ts'
import { solids, start, step, terrain } from '../routes/slice.ts'
import type { Point } from '../../../src/regions/_kit-baharna/stone.ts'

const natural=(site:typeof port,[x,z]:Point):Vec3=>{
  const [u,,v]=localToFrame(site,[x,0,z])
  return [x,terrain.sample('surface',u,v).height,z]
}
const foot=(x:number,z:number,y=quay):Vec3=>[x,y,z]
const tow=(r:number)=>[-78,-58,-40,-17,0,...Array.from({length:8},(_,i)=>(i+1)*bend*Math.PI/16),outlet-13,outlet-2]
  .map(s=>foot(...canalAt(s,r)))
  .concat((r>0 ? [[-152,24],[-170,25],[-194,34],[-214,50]] : [[-152,45],[-160,50],[-174,61],[-184,76],[-204,114]])
    .map(([x,z])=>natural(port,[x,z])))
const lane=alley.flatMap((x,i)=>[foot(x,face(i)+5,level(i)),foot(x,face(i)-34,level(i+1))])
const way=(z:number,i:number)=>foot(road(z),z,level(i))
const roadUp=[way(141,0),way(118,0),way(84,1),way(44,2),way(5,3),foot(0,0,level(3))]
export const town:Record<string,Vec3[]>={
  'pier to summit':[foot(0,pier-4.2,1.15),foot(0,139),foot(0,122),foot(0,4,level(3)),foot(0,-117,level(6))],
  'east lane':lane,
  'riding lane':roadUp,
  'west lane':[way(84,1),way(44,2),way(5,3),foot(-73,4,level(3)),foot(-73,-36,level(4)),foot(-69,-36,level(4)),
    foot(-69,-76,level(5)),foot(-73,-76,level(5)),foot(-73,-116,level(6))],
  'port towpath':tow(-10.53),
  'starboard towpath':tow(10.53),
  'canal bridge':[foot(-47,79),foot(-25,79)],
  'tavern':[foot(37,46,level(2)),foot(37,60,level(2)),foot(37,72,level(2)),foot(55,72,level(2)),foot(55,64,level(2))],
  'garden':[foot(-22,-77,level(5)),foot(-22,-62,level(5)),foot(-22,-46,level(5))],
  'Thon':[foot(-25,132),foot(0,132),foot(113,132),...moles[0].slice(0,-1).map(p=>foot(...p)),foot(98,274,1.49)],
  'Thal':[foot(-46,142),foot(-58,142),foot(-103,142),foot(-131,142),foot(-131,157),foot(-126.5,165,1.326),foot(-113,189),foot(-95,229,1.49)],
  'rear approach':[foot(0,-117,level(6)),foot(0,-144,level(6)),natural(port,[0,-206])],
  'stables':[way(134,0),foot(-111,134),foot(-119,131)],
}
for(const [a,b,n] of [[8,59.6,7],[68.4,136,9]]) {
  const under=[]
  for(let i=0;i<n;i++) {
    const x=a+(b-a)*(i+.5)/n
    town['arcade '+a+'/'+i]=[foot(x,127),foot(x,114)]
    under.push(foot(x,114))
  }
  town['under the quay '+a]=under
}
for(let i=1;i<=6;i++) town['cross street '+i]=[-140,0,129].map(x=>foot(x,face(i)+6,level(i)))
export const ancient:Record<string,Vec3[]>={
  descent:[foot(0,0,court),foot(12,0,court),foot(27,0,2.96),foot(41,0,1.1)],
  'camp and shore':[natural(ruins,[-8,-36]),natural(ruins,[-6,-22]),natural(ruins,[-2,-12]),foot(-2,-5,court),foot(1,-3,court),foot(8,0,court)],
  'broken court':[foot(2,0,court),foot(1,6,court),foot(-9,6,court),foot(-14,6,court),foot(-14,13,court)],
  'east ruins':[foot(0,0,court),foot(2,5,court),foot(9,6,court),natural(ruins,[9,22]),natural(ruins,[6,22])],
}

export function crowds() {
  const contact=new Contact(terrain,solids)
  for(const {kind,path} of population()) {
    const points=path.map(p=>new Vector3(...localToFrame(port,p)))
    const samples=points.length===1 ? points : new CatmullRomCurve3(points,true).getSpacedPoints(256)
    for(const p of samples) {
      const floor=contact.support('surface',p)
      assert.ok(Math.abs(p.y-floor)<.1 && !contact.enclosed('surface',p,false,true),
        kind+' at '+frameToLocal(port,p.toArray())+' floor '+floor)
    }
  }
}

export function walk() {
  let total=0,ways=0
  function run(name:string,site:typeof port,path:Vec3[],ride=false) {
    const sim=start(localToFrame(site,path[0]))
    const p=sim.position
    const local=()=>frameToLocal(site,p.toArray()).map(n=>n.toFixed(2)).join(' ')
    step(sim,{},15)
    if(name==='pier to summit') {
      step(sim,{act:true},65)
      assert.equal(sim.mode,'aboard')
      step(sim,{act:true},65)
      assert.equal(sim.mode,'walk')
    }
    if(ride) {
      step(sim,{act:true},65)
      assert.equal(sim.vehicle?.kind,'zebra')
    }
    for(const goal of path.slice(1)) {
      const [x,y,z]=localToFrame(site,goal)
      let best=Infinity,stuck=0
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.16 && sim.velocity.length()<1.96) break
        if(d<best-.02) { best=d; stuck=0 }
        assert.ok(stuck++<90,name+' blocked '+local()+' towards '+goal)
        sim.yaw=Math.atan2(-dx,-dz)
        const old=p.clone()
        const v=Math.hypot(sim.velocity.x,sim.velocity.z)
        step(sim,{forward:d>v*v/32+.04?Math.min(1,d):0,sprint:d>2})
        assert.ok(sim.frame==='surface' && sim.mode!=='waking' && p.distanceTo(old)<.61 && p.y>.2,name+' fell at '+local())
        total+=old.distanceTo(p)
      }
      step(sim,{},28)
      assert.ok(Math.abs(p.y-y-(sim.vehicle?.seat??0))<.47,name+' at '+local()+' expected '+goal)
    }
    ways++
    sim.dispose()
  }
  for(const [name,line] of Object.entries(town)) {
    run(name,port,line)
    run(name+' back',port,line.toReversed())
  }
  for(const [name,line] of Object.entries(ancient)) {
    run(name,ruins,line)
    run(name+' back',ruins,line.toReversed())
  }
  const trail=rim.slice(1).map(p=>frameToLocal(port,localToFrame({origin,yaw:0},natural({origin,yaw:0},p))))
  const coast=[way(141,0),...trail,frameToLocal(port,localToFrame(ruins,natural(ruins,[-115,53.39])))]
  run('Oriab road',port,coast)
  run('Oriab road back',port,coast.toReversed())
  run('zebra',port,[foot(3.2,138),foot(0,131),foot(0,84,level(1)),way(84,1),...coast],true)
  console.log(ways,'courses,',Math.round(total),'metres')
}
