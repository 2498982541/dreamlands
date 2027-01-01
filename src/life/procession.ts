import { Group, Vector3 } from 'three'
import { random } from '../core/random.ts'
import type { SiteDef } from '../core/site.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'
import type { Simulation } from '../travel/simulation.ts'
import { release, upload } from '../travel/shapes.ts'
import { finish, panniers } from './luggage.ts'
import { wagons } from './wagons.ts'
import { load } from './animation.ts'
import { travellers } from './travellers.ts'
import { actor, type Actor } from './motion.ts'
import { onRoad, roadsides, trains } from './roads.ts'

export async function procession(gpu:Resources,site:SiteDef,sim:Simulation) {
  // Every draw sends the whole array of poses: hold no more than all the trains together.
  const beasts=(...kinds:string[])=>trains.reduce((n,[,kind,count])=>n+(kinds.includes(kind)?count:0),0)
  const [people,camel,zebra]=await Promise.all(([['people',2*trains.length],['camel',beasts('camel','yak')],
    ['zebra',beasts('zebra')]] as const).map(([family,capacity])=>load(gpu,site,family,capacity)))
  const packs=panniers(), train=await wagons(()=>gpu.queue.turn())
  const equipment=new Group()
  equipment.add(packs.root,train.root)
  await upload(equipment,gpu,site,finish)
  const mounts={camel,yak:camel,zebra}
  const batch=travellers(people,camel,zebra)
  batch.root.name='road-caravans'
  batch.root.add(equipment)
  function walker(b:Actor,pace:number,d:number,phase:number,index=-1) {
    b.action='walk'
    return {b,pace,d,phase,index}
  }
  const traffic=trains.map(([name,kind,count,speed,marker,hour])=>{
    const rng=random('caravan/'+name), lane=roadsides[name], herd=mounts[kind]
    const folk=[walker(actor(people.models['camel-driver'],'people'),1.3,0,0)]
    for(let i=0;i<count;i++) {
      const b=actor(herd.models[kind],kind==='zebra'?'zebra':'camel')
      b.size=.96+.086*rng()
      b.tint=(rng()-.5)*.8
      folk.push(walker(b,kind==='yak'?1.2:kind==='zebra'?1.5:1.3,3.2+i*4.34+rng()*.42,rng()*2,i))
    }
    folk.push(walker(actor(people.models.merchant,'people'),1.3,4.34*count+1.9,rng()))
    return {lane,speed,marker,hour,herd,folk}
  })
  const point=new Vector3()
  const road=roadsides.skai
  const team=Array.from({length:4},(_,i)=>walker(actor(camel.models.camel,'camel'),1.3,3.6+i*7.95,i*.59,i))
  const south=[walker(actor(people.models.priest,'people'),1.3,0,0),...team]
  const axles=team.map(()=>({x:0,y:0,z:0,yaw:0,pitch:0,bank:0}))
  let southern=false,atDepot=true,last=0
  const off=beforePlants(gpu,f=>{
    const {eye,uniforms:u}=f, t=u.uTime.value/30, player=u.uTraveller.value
    packs.root.visible=train.root.visible=false
    if(!batch.start(f)) return
    for(const {lane,speed,marker,hour,herd,folk:ordinary} of traffic) {
      const m=marker+(t-hour*120)*speed,p=lane.at(m)
      const far=(eye[0]-p.x)**2+(eye[2]-p.z)**2>520**2
      if(lane===road) {
        // The train changes at the far terminus, only when no one is watching.
        if(atDepot || Math.abs(t-last)>1) {
          const turn=t+(Math.round(m/(2*lane.leg))*2*lane.leg-m)/speed
          const dusk=turn/120%24
          southern=dusk>18.5 && dusk<19.55
        }
        last=t
        atDepot=far
      }
      if(far) continue
      const carts=lane===road && southern
      const folk=carts ? south : ordinary
      for(const {b,d,pace,phase,index} of folk) {
        const person=b.family==='people'
        onRoad(b,lane,m-d,sim.world.contact.terrain,player,person?.32:.75)
        const distance=point.set(b.x-eye[0],b.y-eye[1],b.z-eye[2]).length()
        b.distance=distance
        b.seconds=t*speed/(pace*b.size)+phase
        if(b.family==='zebra') {
          packs.root.visible=distance<140
          packs.follow(index,b,eye)
        }
      }
      if(carts) {
        train.root.visible=true
        for(const [i,cart] of train.carts.entries()) {
          const d=m-team[i].d-3.46
          const cartPose=axles[i]
          onRoad(cartPose,lane,d,sim.world.contact.terrain,player,1.04)
          const {x,y,z,pitch,bank}=cartPose
          cart.position.set(x-eye[0],y-eye[1],z-eye[2])
          const camel=team[i].b
          cart.rotation.set(pitch,Math.atan2(camel.x-x,camel.z-z),-bank,'YXZ')
          cart.userData.wheel.value=d/.56
          const distance=cart.position.length()
          cart.geometry.setDrawRange(0,cart.userData.ends[distance<35?4:distance<77?3:2])
        }
      }
      if(carts || herd===zebra) equipment.updateMatrixWorld()
      let close=0
      for(const {b} of folk.sort((a,b)=>a.b.distance-b.b.distance)) {
        if(b.distance>465) break
        const person=b.family==='people', book=person ? people : herd
        const r=b.distance/(person?.64:1)
        const l=r<11 && (person || !carts && close++<2) ? 0 : r<32 ? 1 : r<76 ? 2 : 3
        batch.draw(f,b,book,l)
      }
    }
  })
  return ()=>{off();release(equipment);batch.dispose()}
}
