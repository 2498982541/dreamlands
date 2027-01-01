// Every street and every way in, both ways, on the baked colliders with the traveller's own legs.
import assert from 'node:assert/strict'
import catalog from '../../../docs/world/locations.json' with { type:'json' }
import { localToFrame, frameToLocal } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as zakarion } from '../../../src/regions/zakarion/site.ts'
import { court, crown, face, level, quay, square } from '../../../src/regions/zakarion/plan.ts'
import { site as hills } from '../../../src/regions/tanarian-hills/site.ts'
import { gates, hut, pin, rain, trail, walls } from '../../../src/regions/tanarian-hills/plan.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { solids, start, step, terrain } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'

// As the runtime of the hills does it.
solids.find(s=>s.id===hills.id)!.radius=walls
type Point=[number,number]
for(const site of [zakarion,hills]) {
  const anchor=site.anchors[site.owns[site.id]], position=localToFrame(site,anchor.position)
  verifyLocation(site.id,site.frame,position)
  console.log(site.id,'stands at',position.map(n=>n.toFixed(2)).join())
}
const sites=await Promise.all(siteIds.filter(i=>!i.startsWith('_')).map(readSite)), owned=new Set(sites.flatMap(s=>Object.keys(s.owns)))
const building='inganok selarn kadath kadath-pass sarkomand nameless-rock sarkomand-stair moon-city moon-fungi sunset-city bronze-gate'.split(' ')
const left=catalog.locations.map(l=>l.id).filter(id=>!owned.has(id))
console.log('without an owner:',left.join(' ')||'none')
assert.deepEqual(left.filter(id=>!building.includes(id)),[])

let metres=0,paths=0
function walk(site:SiteDef,name:string,points:Point[],h:number,pier=false) {
  const [x,z]=points[0]
  const first=localToFrame(site,[x,0,z])
  const sim=start([first[0],h+.27,first[2]])
  const p=sim.position
  const where=()=>name+' at '+frameToLocal(site,p.toArray()).map(n=>n.toFixed(2))
  step(sim,{},25)
  if(pier) {
    assert.equal(sim.interaction()?.kind,'board',where())
    step(sim,{act:true},61)
    assert.equal(sim.interaction()?.kind,'leave',where())
    step(sim,{act:true},61)
    assert.equal(sim.mode,'walk',where())
  }
  for(const [a,b] of points.slice(1).concat(points.slice(0,-1).reverse())) {
    const [u,,v]=localToFrame(site,[a,0,b])
    let best=Infinity,stalled=0
    for(;;) {
      const dx=u-p.x,dz=v-p.z,d=Math.hypot(dx,dz)
      if(d<.35) break
      if(d<best-.025) { best=d; stalled=0 }
      assert.ok(stalled++<100,where()+' stuck heading for '+[a,b])
      sim.yaw=Math.atan2(-dx,-dz)
      const {x,y,z}=p
      step(sim,{forward:1,sprint:d>1.8})
      assert.ok(sim.mode==='run'||sim.mode==='walk',where()+' '+sim.mode)
      assert.ok(p.y>=y-.33 && p.y>.3,where()+' dropped')
      metres+=Math.hypot(p.x-x,p.z-z)
    }
  }
  step(sim,{},35)
  assert.ok(sim.world.contact.grounded && Math.abs(p.y-h)<.36,where()+' return')
  if(pier) assert.equal(sim.interaction()?.kind,'board',where())
  paths++
}


const z=zakarion, [,,berth]=frameToLocal(z,docks.get('zakarion')!.home.shore)
walk(z,'ship to the library',[[0,berth],[0,124],[0,30.5],[-12,29],[-12,0],[12,0],[12,-44],[0,-48],[0,-84],[-4.2,-99],[-4.2,-147],[0,-151],[2.8,-157],[1.2,court.wall+2.6]],1.15,true)
walk(z,'the quay',[[-112,128],[112,128]],quay)
for(const i of [1,2]) for(const s of [-1,1]) walk(z,'terrace street '+i,[[s*112,face(i)-2.6],[s*9.4,face(i)-2.6],[s*8.7,face(i+1)+4.6],[0,face(i+1)+4.6]],level(i))
for(const s of [-1,1]) {
  walk(z,'lane of stairs',[[s*64,128],[s*64,30]],quay)
  walk(z,'street of the pools',[[s*29,49],[s*29,-46]],square)
  walk(z,'behind the houses',[[s*61,30],[s*61,-46]],square)
  walk(z,'cloister walk',[[s*21,30],[s*21,-46]],square)
  walk(z,'into the hills',[[s*30,0],[s*112,0],[s*128,0],[s*140,-4]],square)
  walk(z,'upper terrace',[[0,-84],[s*50,-86]],crown)
  walk(z,'aisle',[[0,-97],[0,-101.5],[s*6,-105],[s*13.6,-105],[s*13.6,-148],[s*28,-148],[s*28,-101]],crown)
}
for(const s of [-1,1]) walk(z,'sea front of the square',[[s*112,49.4],[s*9.4,49.4],[s*9.4,34],[0,34]],square)
walk(z,'reading court',[[78,-27],[84,-27],[89,-27]],square)
const h=hills
for(const [i,j,name] of [[0,13,'up to the storm'],[13,26,'along the crest'],[26,34,'down to the halt'],[34,45,'on to the road']] as const) walk(h,name,trail.slice(i,j+1).map(([x,y])=>[x,y] as Point),trail[i][2]+.2)
walk(h,'halt to hut',[[pin[0]-2,pin[2]-2.4],[hut.x+5.5*Math.sin(hut.yaw),hut.z+5.5*Math.cos(hut.yaw)]],pin[1])
walk(h,'to the rain',[[trail[22][0],trail[22][1]],[rain.x+1.2*Math.sin(rain.yaw),rain.z+1.2*Math.cos(rain.yaw)]],trail[22][2]+.2)
if(process.argv[2]!=='glass') console.log('Walked both ways on',paths,'courses,',Math.round(metres),'m')

// The doorposts are stone.
{
  const g=gates[2],c=Math.cos(g.yaw),s=Math.sin(g.yaw),u=g.w/2+1,from:Point=[g.x+c*u+s*5,g.z-s*u+c*5]
  const [a,,b]=localToFrame(h,[from[0],0,from[1]]), sim=start([a,terrain.sample.height('surface',a,b)+.3,b])
  sim.yaw=g.yaw
  step(sim,{},20)
  step(sim,{forward:1},150)
  const [x,,w]=frameToLocal(h,sim.position.toArray())
  assert.ok((x-g.x)*s+(w-g.z)*c>.5,'Went through a doorpost')
  console.log('A doorpost stops the walker')
}
// The glass holds. Whoever runs at it stays in the hills.
const sim=start(localToFrame(h,[rain.x+3*Math.sin(rain.yaw),rain.y+.3,rain.z+3*Math.cos(rain.yaw)]))
sim.yaw=rain.yaw
step(sim,{},20)
step(sim,{forward:1,sprint:true},180)

const [x,,w]=frameToLocal(h,sim.position.toArray())
assert.ok((x-rain.x)*Math.sin(rain.yaw)+(w-rain.z)*Math.cos(rain.yaw)>.2,'Went through the glass')
console.log('The glass of the rain door holds')
