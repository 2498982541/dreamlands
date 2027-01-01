import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { population } from '../../../src/regions/dylath-leen/life.ts'
import { doorstep } from '../../../src/regions/dylath-leen/masses.ts'
import { inn, lanes, level, lighthouse, lookout, mole, moleTop, outdoors, port, quay, steps, summit,
  taverns, wharves, front, type Point } from '../../../src/regions/dylath-leen/plan.ts'
import { solids, terrain } from '../routes/slice.ts'

const dt=1/60
const world=(x:number,y:number,z:number)=>new Vector3(...localToFrame(port,[x,y,z]))
const line=(way:readonly (readonly number[])[])=>way.map(([x,z])=>[x,z] as const)

// Every street both ways, all stairs, rooms and wharves, on foot with the
// capsule of the game. y is the height expected at the end.
const courses:{ name:string; from:Vec3; way:readonly Point[]; y:number }[]=[]
function course(name:string,from:Vec3,way:readonly Point[],y:number) { courses.push({ name,from,way,y }) }
course('road, gate and pier',[-147.4,14,-193.7],[[0,0],[0,40],[0,100],[0,160],[0,232.5]],1.15)
for(const [i,w] of lanes.entries()) {
  const [a,b]=[w[0],w.at(-1)!]
  course('lane '+i+' down',[a[0],level(a[1])+.2,a[1]],line(w),b[1]>140 ? quay : level(b[1]))
  course('lane '+i+' up',[b[0],level(b[1])+.2,b[1]],line(w).reverse(),a[1]>140 ? quay : level(a[1]))
}
course('across the market',[52,level(38)+.2,38],[[58.5,38],[60.5,43.5],[68,45],[70,50.5],[68,45],[60.5,43.5],[62,31],[72,33]],level(33))
course('to the high place',[-46,level(108)+.2,107],[...steps,[lookout.x,lookout.z]],summit+.4)
course('down again',[lookout.x,summit+.6,lookout.z],[...steps].reverse(),level(108))
course('mole',[-80,quay+.2,160],[[-93,168],...line(mole),[lighthouse.x-8.4,lighthouse.z-2]],moleTop)
course('quay',[-96,quay+.2,160],[[-40,160],[40,160],[126,160]],quay)
for(const x of wharves) course('wharf '+x,[x,quay+.2,165],[[x,front+25]],quay)
for(const t of taverns) {
  const [ox,,oz]=outdoors(t,0,0,2.2), [ix,,iz]=outdoors(t,0,0,-3.4)
  course('tavern '+t.x,[ox,doorstep(t)+.4,oz],[[ix,iz],[ox,oz]],doorstep(t))
}
const [ix,,iz]=[inn.x,0,0]
course('inn to the forecourt',[ix,11.2,iz],[[-12.5,-5],[-12.8,-10],[0,-12],[0,4]],11)

export function walk() {
  const contact=new Contact(terrain,solids)
  let length=0
  for(const { name,from,way,y } of courses) {
    const p=world(...from), v=new Vector3(), start=contact.support('surface',p)
    if(Number.isFinite(start)) p.y=start+.02
    contact.grounded=true
    for(const [x,z] of way) {
      const goal=world(x,0,z)
      let best=Infinity, stuck=0, fall=0
      for(;;) {
        const dx=goal.x-p.x, dz=goal.z-p.z, d=Math.hypot(dx,dz)
        if(d<.35) break
        if(d<best-.02) { best=d; stuck=0 }
        assert.ok(++stuck<90,`${name}: held at ${local(p)} on the way to ${x},${z}`)
        fall=contact.grounded ? -.5 : fall-9.81*dt
        v.set(6.5*dx/d,fall,6.5*dz/d)
        const before=p.clone()
        contact.move('surface',p,v,dt,false)
        assert.ok(p.y>before.y-.32 && p.y>.6,`${name}: fell at ${local(p)}`)
        length+=Math.hypot(p.x-before.x,p.z-before.z)
      }
    }
    assert.ok(Math.abs(p.y-y)<.4,`${name}: ends at ${local(p)}, expected ${y.toFixed(2)}`)
  }
  console.log('Walked',courses.length,'ways,',Math.round(length),'m')
  people(contact)
}
function local(p:Vector3) {
  const c=Math.cos(port.yaw), s=Math.sin(port.yaw), x=p.x-port.origin[0], z=p.z-port.origin[2]
  return [x*c-z*s,p.y,x*s+z*c].map(t=>t.toFixed(2)).join(' ')
}

// Nobody stands in the rock or hovers over the stones.
function people(contact:Contact) {
  let count=0
  const wrong:string[]=[]
  for(const g of population()) {
    if(['gull','raven','camel'].includes(g.kind)) continue
    const n=g.path.length
    for(let i=0;i<n;i++) {
      const a=g.path[i], b=g.path[(i+1)%n], m=n>1 ? Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.8) : 1
      for(let k=0;k<m;k++) {
        const t=k/m, x=a[0]+(b[0]-a[0])*t, z=a[2]+(b[2]-a[2])*t, y=a[1]+(b[1]-a[1])*t
        const p=world(x,y+.05,z), ground=contact.floor('surface',p,1,1.2,0)
        if(Math.abs(ground-y-(g.action==='sit' && !g.kind.startsWith('cat') ? .44 : 0))>.16) wrong.push(`${g.kind} ${g.action} at ${x.toFixed(1)} ${z.toFixed(1)}: ${y.toFixed(2)} over ${ground.toFixed(2)}`)
        // Drinkers sit within the reach of a table. Only walls count for them.
        const q=world(x,y+.9,z)
        if(g.action!=='sit' && contact.floor('surface',q.setY(y+1.5),0,.9,0)>y+.5) wrong.push(`${g.kind} ${g.action} inside something at ${x.toFixed(1)} ${z.toFixed(1)}`)
        count++
      }
    }
  }
  assert.deepEqual(wrong,[])
  console.log(count,'places of townspeople clear')
}
