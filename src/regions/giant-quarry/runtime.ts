import { Color, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { Attach } from '../../core/site.ts'
import { procession } from '../../creatures/yak/model.ts'
import { release } from '../../travel/shapes.ts'
import { engrave } from '../onyx-path/engrave.ts'
import { ravens } from '../onyx-path/ravens.ts'
import { boulder } from '../onyx-path/stone.ts'
import { axis, end, height, lip, width } from '../onyx-path/track.ts'
import { stones } from './brink.ts'

export const attach:Attach=async rt=>{
  const flock=await ravens(rt,true)
  const preview=new URLSearchParams(location.search).has('shot') && await procession(rt,-16)
  const rng=random('the edge')
  async function stone(size:number) {
    const chip=new Mesh(boulder(rng,10,.6),new MeshBasicMaterial({color:new Color(.45,.6,1)}))
    chip.name='loose-stone'
    chip.scale.set(size*1.2,size*.7,size)
    await rt.gpu.mesh(chip,{site:rt.site,factory:engrave})
    rt.root.add(chip)
    return chip
  }
  const chips=await Promise.all(stones.map(async p=>{
    const chip=await stone(.23)
    chip.position.copy(p)
    return chip
  }))
  // Now and then the lip lets go by itself, somewhere ahead. Nothing lands.
  const loose=await Promise.all([.95,.42,.3,.26,.17,.12].map(stone))
  const pit=['delvings','stair','crown','talus'].map(name=>rt.root.getObjectByName(name)!)
  const from=loose.map(()=>new Vector3())
  let fall=-9
  for(const s of loose) s.visible=false
  const off=rt.events.on('tick',({seconds})=>{
    const game=window.dreamlands?.game
    if(!game) return
    const {brink,position}=game.sim, z=position.z-rt.site.origin[2]
    for(let i=0;i<chips.length;i++) {
      const t=brink.time[i], p=stones[i], chip=chips[i]
      if(t<=0) continue
      chip.position.set(p.x-t*3.6,p.y+t*1.45-4.905*t*t,p.z-t)
      chip.rotation.set(t*5,t*2,t*8)
      chip.visible=t<12
    }
    // Down in the pass the cliffs and the crest hide the whole of it.
    const eye=window.dreamlands.eye, s=eye.z-rt.site.origin[2], x=eye.x-rt.site.origin[0]
    const hidden=s>34 && s<640 && eye.y-rt.site.origin[1]<height(s)+9 && Math.abs(x-axis(s))<width(s,Math.sign(x-axis(s)))+2
    for(const part of pit) part.visible=!hidden
    fall+=seconds
    if(fall>25+11*Math.sin(brink.whirr*7)) {
      fall=0
      const at=Math.max(end+24,Math.min(-22,z-24-38*rng()))
      for(const p of from) {
        const t=at+1.6*(rng()-.5)
        p.set(lip(t)-.4-.5*rng(),height(t)-.5-1.7*rng(),t)
      }
    }
    for(let i=0;i<loose.length;i++) {
      const t=fall-.13*i, s=loose[i], p=from[i]
      s.visible=t>0 && t<9
      if(!s.visible) continue
      s.position.set(p.x-t*(1.1+.5*i%1.3),p.y-4.905*t*t,p.z+t*(.4-.2*i))
      s.rotation.set(t*(1.3+i),t*.7,t*(2.1+i*.6))
    }
  })
  return ()=>{off();flock();[...chips,...loose].forEach(release);if(preview)preview()}
}
