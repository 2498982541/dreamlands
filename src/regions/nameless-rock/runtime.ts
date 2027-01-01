import type { InstancedMesh } from 'three'
import type { Attach } from '../../core/site.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { random } from '../../core/random.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { ranges } from '../../stream/cells.ts'
import { howling } from './howls.ts'
import { hall, pit } from './site.ts'

export const attach:Attach=async rt=>{
  const {events,root,site,gpu}=rt
  const stone=await cliffs(rt,'buttresses')
  const reflection=kindle(gpu,site,[
    {at:[0,hall+5,-22],ink:0xb4ccdf,power:1.8,reach:19,flicker:0},
    {at:[0,hall+9,pit],ink:0x98a4bf,power:.95,reach:26,flicker:0},
  ])
  const [x,,z]=site.origin
  const rand=random('on the very first night')
  const voices=new Set<AudioScheduledSourceNode>()
  const signal=(name:string)=>events.emit('event',{site:site.id,name})
  let side=1,answer=0,level=0
  for(const c of root.getObjectByName('granite-scree')!.children as InstancedMesh[])
    ranges.set(c,d=>c.visible=d<85)
  const street=root.children.filter(p=>!/-vault$|-hall$|-arcades$|-pit$|-bronze$/.test(p.name))
  const stop=beforePlants(gpu,({frame,eye,uniforms,camera})=>{
    if(frame!=='surface') return
    const below=eye[1]<hall+31 && eye[2]-z< -28 && eye[2]-z> -89 && Math.abs(eye[0]-x)<21
    // Only the tunnel mouth can expose the cliff from inside the vault.
    const sealed=below && eye[2]-z< -42 && camera.matrixWorld.elements[10]>.04
    for(const p of street) p.visible=!sealed
    const game=window.dreamlands?.game
    if(!game) return
    // The granite ridge fills the northern horizon from within both jaws.
    if(Math.abs(eye[0]-x)<195 && eye[2]-z> -120 && eye[2]-z<525 && eye[1]<154)
      for(const e of game.stream.entries) if(e.origin.z<z-980) e.stream.root.visible=false
    if(!below) return
    uniforms.uHazeDistance.value=93
    uniforms.uHorizon.value.setHex(0x16232e)
    game.terrain.root.getObjectByName(frame)!.visible=false
    for(const e of game.stream.entries) if(e.site.id!==site.id) e.stream.root.visible=false
  })
  function start(source:AudioScheduledSourceNode,at:number,duration:number) {
    voices.add(source)
    source.onended=()=>voices.delete(source)
    source.start(at)
    source.stop(at+duration)
  }
  const off=events.on('footstep',({strength})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim || sim.frame!=='surface') return
    const p=sim.position
    if(Math.abs(p.y-hall)>.54 || Math.hypot(p.x-x,p.z-z-pit+17)>10.4) return
    side=-side
    answer=.156+.046*rand()
    level=strength
    signal('footfall')
  })
  const howls=howling(rt)
  const tick=events.on('tick',({seconds})=>{
    const app=window.dreamlands,sim=app?.game?.sim,audio=app?.ui?.audio
    if(!sim || !audio) return
    const {ctx,mix}=audio,now=ctx.currentTime
    if(answer>0){
      answer-=seconds
      if(answer<=0 && sim.frame==='surface'){
        signal('pursuit')
        const pan=ctx.createPanner(),sole=ctx.createBufferSource(),gain=ctx.createGain()
        pan.panningModel='HRTF'
        pan.refDistance=3
        pan.setPosition(app.eye.x+2.84*Math.sin(sim.yaw)+.69*side*Math.cos(sim.yaw),
          app.eye.y-1.61,app.eye.z+2.84*Math.cos(sim.yaw)-.69*side*Math.sin(sim.yaw))
        sole.buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.43),ctx.sampleRate)
        const data=sole.buffer.getChannelData(0)
        let grit=0
        for(let i=0;i<data.length;i++){
          const t=i/ctx.sampleRate
          grit=.77*grit+.23*(rand()-.5)
          data[i]=(.51*Math.sin(t*(534+side*32-386*t))+grit)*Math.exp(-26*t)
            +grit*Math.exp(-29*Math.abs(t-.089))
        }
        gain.gain.value=.096*level
        sole.connect(gain).connect(pan).connect(mix.motion)
        start(sole,now,.43)
      }
    }
  })
  return ()=>{stop();stone();reflection.put();off();tick();howls();for(const v of voices)v.stop()}
}
