import type { SiteRuntime } from '../../core/site.ts'
import { actor } from '../../life/motion.ts'
import { life } from '../../render/extensions/life.ts'
import { height, axis } from './track.ts'

export async function ravens(rt:SiteRuntime,pit:boolean) {
  const perches=pit?[[-92,-74,-96,4.6,46],[-150,-118,-190,5.4,71],[-70,-88,-262,4.2,38],[-205,-156,-330,6.3,90],
    [-120,-141,-470,5.6,64],[-88,-69,-610,4.4,44],[-330,-61,-240,6.8,96],[-52,34,-150,3.4,58],[-140,61,-40,4.1,84]]:
    [[axis(66),height(66)+8.5,66,1.65,1.35]]
  const [east,level,south]=rt.site.origin
  let time=0,call=4
  const remove=await life(rt.gpu).add(rt.site,'raven',models=>perches.map(([x,y,z,size,r],i)=>{
    const b=actor(models.raven,'raven')
    b.size=size
    b.action=i%2 ? 'glide' : 'flap'
    return {body:b,move(){
      const t=(time+i*37)*(.086+i%4*.011)*(i%3 ? 1 : -1)
      b.x=east+x+r*Math.sin(t)
      b.y=level+y+1.4*Math.sin(t*5)
      b.z=south+z+r*(1-Math.cos(t))
      b.yaw=(i%3 ? 0 : Math.PI)-t+Math.PI/2
      b.bank=(i%3 ? .24 : -.24)+.07*Math.cos(i+t*3)
      b.seconds=i*.13+time*(pit ? .18 : .46)
    }}
  }))
  const off=rt.events.on('tick',({seconds})=>{
    time+=seconds
    call-=seconds
    if(call<0) {
      call=11.3+Math.sin(time)*4
      const p=window.dreamlands.game?.sim.position
      if(p && Math.hypot(p.x-rt.site.origin[0],p.z-rt.site.origin[2]-(pit?-126:75))<120)
        rt.events.emit('sound',{site:rt.site.id,name:'ravens'})
    }
  })
  return ()=>{off();remove()}
}
