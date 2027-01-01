import type { Attach } from '../../core/site.ts'
import { group, type Actor } from '../../life/motion.ts'
import { life } from '../../render/extensions/life.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { local } from '../_kit-rim/live.ts'

export const attach:Attach=async rt=>{
  attachGarden(rt)
  const bank=await cliffs(rt,'bank')
  const figures:Actor[]=[]
  const off=await life(rt.gpu).add(rt.site,'people',models=>
    [-1,1].map(s=>{
      const m=group(rt.site,{kind:'priest',action:'stand',path:[[-s*1.48,0,-s*1.14]],yaw:s<0?Math.PI:0},
        models.priest,'people')[0]
      m.group!.area.radius=49
      m.body.visible=false
      figures.push(m.body)
      return m
    }))
  let glimpse=0,turned=false
  const stop=local(rt,(x,z,_,dt,yaw)=>{
    glimpse-=dt
    if(glimpse<=0) for(const figure of figures) figure.visible=false
    if(Math.abs(x)>45 || Math.abs(z)>40) {turned=false;return}
    const facing=Math.cos(yaw)*Math.sign(z)
    if(Math.abs(z)>2 && facing<-.5) turned=true
    if(turned && Math.abs(z)>4 && facing>.8) {
      turned=false
      const watcher=figures[z>0?1:0]
      if(Math.abs(x)>3) watcher.x=rt.site.origin[0]+x+2
      else watcher.x=rt.site.origin[0]-1.48*Math.sign(z)
      watcher.visible=true
      glimpse=1.42
    }
  })
  return ()=>{stop();bank();off()}
}
