import { voice } from '../../audio/scene.ts'
import type { Attach } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { sand, tracks } from '../sentinels/sand.ts'

export const attach:Attach=async rt=>{
  const [ground,field]=await Promise.all([sand(rt),tracks(rt)])
  const {site,events}=rt
  const grit=rt.root.getObjectByName('shingle')!
  const rand=random('lost paths')
  // A second yak, a few steps behind.
  const hoof=voice('hoof',events)
  let delay=1.8, steps=0
  const cue={site:site.id,name:'clopping'}
  const off=events.on('tick',({seconds})=>{
    const game=window.dreamlands?.game
    if (!game) return
    const {sim}=game, {position:p,velocity:v}=sim
    const x=p.x-site.origin[0], z=p.z-site.origin[2]
    grit.visible=x*x+z*z<780**2
    const speed=Math.hypot(v.x,v.z)
    const moving=sim.frame==='surface' && x*x+z*z<920**2 && sim.world.contact.grounded && speed>.35 &&
      (sim.mode==='walk'||sim.mode==='run'||sim.mode==='mounted')
    field.step(seconds,x,z,v.x,v.z,moving ? sim.stride : 0)
    if (!moving || !seconds) return
    delay-=seconds
    if (delay>0) return
    if (!steps) steps=4+2*Math.floor(rand()*3)
    steps--
    delay=!steps ? 3+9*rand() : steps%2 ? .18 : .46
    const trailing=(6+rand()*4)/speed
    hoof.play({at:[p.x-v.x*trailing,p.y+.2,p.z-v.z*trailing],reach:5})
    events.emit('sound',cue)
  })
  return ()=>{ off(); hoof.dispose(); field.dispose(); ground() }
}
