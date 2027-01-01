import assert from 'node:assert/strict'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import type { Point } from '../../../src/regions/_kit-oukranos/plan.ts'
import { site as thran } from '../../../src/regions/thran/site.ts'
import { avenues, gate } from '../../../src/regions/thran/plan.ts'
import { site as kiran } from '../../../src/regions/kiran/site.ts'
import { site as kled,trail } from '../../../src/regions/kled/site.ts'
import { site as hlanith } from '../../../src/regions/hlanith/site.ts'
import { site as river } from '../../../src/regions/oukranos/site.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { floors } from '../../../src/terrain/places.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { reload, solids, start, step, terrain } from '../routes/slice.ts'

let paths=0,metres=0
const point=(a:number,r:number):Point=>[Math.sin(a)*r,Math.cos(a)*r]
const channel=(site:SiteDef):Point=>[0,frameToLocal(site,docks.get(site.id)!.home.shore)[2]]

function walk(site:SiteDef,name:string,path:Point[],level?:number,berth=false) {
  const [x,z]=path[0]
  const from=localToFrame(site,[x,0,z])
  const h=level??terrain.sample.height('surface',from[0],from[2])
  const sim=start([from[0],h+.21,from[2]])
  const p=sim.position
  const where=()=>site.id+' '+name+' at '+frameToLocal(site,p.toArray()).map(v=>v.toFixed(2))
  step(sim,{},24)
  assert.ok(sim.world.contact.grounded,where())
  if(berth) {
    assert.equal(sim.interaction()?.kind,'board',where())
    step(sim,{act:true},61)
    assert.equal(sim.interaction()?.kind,'leave',where())
    step(sim,{act:true},61)
    assert.equal(sim.mode,'walk',where())
  }
  for(const [a,b] of path.slice(1).concat(path.slice(0,-1).reverse())) {
    const [u,,v]=localToFrame(site,[a,0,b])
    let best=Infinity,stalled=0
    for(;;) {
      const dx=u-p.x,dz=v-p.z,d=Math.hypot(dx,dz)
      if(d<.25) break
      if(d<best-.02) { best=d; stalled=0 }
      if(++stalled>90) throw Error(where()+' stuck heading for '+[a,b])
      sim.yaw=Math.atan2(-dx,-dz)
      const {x,y,z}=p
      step(sim,{forward:1,sprint:d>1.44})
      if(sim.mode!=='run'&&sim.mode!=='walk'||p.y<y-.34) throw Error(where()+' '+sim.mode+' from '+y)
      metres+=Math.hypot(p.x-x,p.z-z)
    }
  }
  step(sim,{},30)
  assert.ok(sim.world.contact.grounded&&Math.abs(p.y-h)<.35,where()+' expected '+h)
  if(berth) assert.equal(sim.interaction()?.kind,'board',where())
  paths++
}

const sites=[river,kiran,thran,hlanith,kled]
for(const site of sites) {
  if(process.argv[2] && process.argv[2]!==site.id) continue
  const pin=localToFrame(site,site.anchors[site.id].position)
  verifyLocation(site.id,site.frame,pin)
  const sim=start(pin)
  step(sim,{},36)
  assert.ok(sim.world.contact.grounded&&Math.abs(sim.position.y-pin[1])<.35,site.id+' ground at '+sim.position.y+' vs '+pin[1])
  const {meshes,textures}=solids.find(s=>s.id===site.id)!.manifest
  for(const fact of site.must) if(fact.evidence==='count') {
    const count=fact.names.reduce((n,name)=>{
      const mesh=meshes.find(m=>m.name===name)!
      if(mesh.authored) return n+textures.filter(t=>t.name===name).reduce((a,t)=>a+t.height,0)
      return n+mesh.cells!.reduce((a,c)=>a+c.count,0)
    },0)
    assert.equal(count,fact.count,fact.text)
  }
  if(site===thran) {
    walk(site,'the marble wharf',[channel(site),[0,170],[0,165],[4.9,160],[5.9,151],[0,144]],18.299,true)
    walk(site,'meadow',[[442,445],[380,351],[313,251],[263,177],point(12*gate,222),point(12*gate,166.8)])
    walk(site,'northern road',[[-364,63],point(-18*gate,221),point(-18*gate,166.8)])
    for(let i=0;i<100;i++) walk(site,'gate '+i,[point(i*gate,167.1),point(i*gate,210.42)],20)
    for(const [r,y] of [[166.9,20],[136.5,23.5],[107.5,31],[78.5,39],[49,47],[18,51]]) {
      const n=Math.ceil(r*.56)
      walk(site,'curved street '+r,Array.from({length:n+1},(_,i)=>point(Math.PI*2*i/n,r)),y)
    }
    // Every gap between the towers links two different streets.
    for(const [r,n,y,phase] of avenues) for(let i=0;i<n;i++) {
      const a=(i+phase+.5)*Math.PI*2/n
      walk(site,'crossing '+r+'/'+i,[point(a,r+8),point(a,r-8)],y)
    }
  }
  if(site===river) {
    walk(site,'banks',[[0,48],[0,0],[0,-64]])
    walk(site,'garden road',[[0,0],[132,-26.4],[164,-33],[480,-95],[667,-84]],floors.get(site.id))
  }
  if(site===kiran) {
    walk(site,'temple crossing',[[84.34,-12.07],[43,-7],[34,-6],[29,-6],[28,14],[25,19],[25,25.98],[-25,25.98],[-25,18],[-28,12],[-29,-4],[-39,-4],[-90,-21]])
    for(const s of [-1,1]) {
      walk(site,'terrace to lower shrine '+s,[[0,56],[0,18],[s*8,18],[s*8,-9],[s*8,-4.25],[0,-4.25],[0,6]],40.95)
      walk(site,'side court '+s,[[0,20],[s*8,21],[s*10,22.7],[s*17,22.7],[s*17,-16],[s*7,-16],[s*6.68,-20],[0,-20]],48.15)
    }
    walk(site,'lower channel',[[0,0],[0,13],[0,-4.25]])
    walk(site,'garden road',[[-90,-21],[-277,-71],[-529,130]])
  }
  if(site===hlanith) {
    walk(site,'trade road',[channel(site),[0,0],[0,-55],[64,-229]],1.15,true)
    walk(site,'cross street',[[-60,0],[60,0]])
    for(const s of [-1,1]) {
      for(const x of [24,45]) walk(site,'side lane '+s*x,[[0,-34],[s*x,-34],[s*x,57],[0,57]],8.14)
      walk(site,'quay ramp '+s,[[s*33,88],[s*33,107],[s*27,107]])
      walk(site,'wharf '+s,[[0,128],[s*34,128],[s*34,155]],1.27)
    }
  }
  if(site===kled) {
    walk(site,'jungle',[[0,-14],[0,2],...trail,[103,266],[124,325]],18.26)
    for(const s of [-1,1]) {
      walk(site,'portico '+s,[[s*32,30],[s*32,15],[0,15],[0,32]])
      walk(site,'return colonnade '+s,[[s*32,15],[s*38.1,15],[s*38.1,-21],[0,-21]],18.2)
    }
  }
  console.log(site.id,'verified',paths,'paths',Math.round(metres),'metres cumulative')
}

if(!process.argv[2]) for(const [from,to] of [[thran,hlanith],[hlanith,thran]]) {
  let sim=start(docks.get(from.id)!.home.shore)
  step(sim,{act:true},61)
  step(sim,{harbour:to.id})
  assert.equal(sim.harbour,to.id)
  let n=0
  while(sim.harbour) {
    if(++n===2100) sim=reload(sim)
    assert.ok(n<12000,'stalled sailing to '+to.id+' at '+sim.position.toArray())
    step(sim)
  }
  const dock=docks.get(to.id)!, {socket,shore}=sim.vehicle!.home!==to.id && dock.visitor || dock.home
  const {x,z}=sim.vehicle!.position
  assert.ok(Math.hypot(x-socket[0],z-socket[2])<1)
  assert.equal(sim.interaction()?.kind,'leave')
  step(sim,{act:true},61)
  assert.ok(sim.mode==='walk'&&sim.world.contact.grounded&&sim.position.distanceTo({x:shore[0],y:shore[1],z:shore[2]})<.25)
  console.log(from.id,'to',to.id,'landed after',n,'ticks')
}
