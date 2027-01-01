import { frameToLocal } from '../core/coordinates.ts'
import type { EventBus } from '../core/events.ts'
import type { Vec3 } from '../core/frames.ts'
import { random } from '../core/random.ts'
import type { SiteRuntime } from '../core/site.ts'
import { smooth } from '../terrain/field.ts'
import type { Scene } from './types.ts'

// The recordings of content/ambience/scenes.txt. A site opens a kind when it is attached and lets go of it when it leaves.
function open(kind:string,to:'motion'|'ambience',events?:EventBus) {
  let out:GainNode|undefined, clip:Scene|undefined, closed=false
  function ready() {
    const audio=window.dreamlands?.ui?.audio
    if(closed||!audio) return
    const {ctx,mix,scene}=audio
    if(!out) {
      out=ctx.createGain()
      out.connect(mix[to])
    }
    clip??=scene(kind)
    const {buffer}=clip
    return buffer&&ctx.state==='running' ? {ctx,out,buffer,...clip.cut} : undefined
  }
  const off=events?.on('tick',()=>{ if(ready()) off!() })
  return {ready,close(){ closed=true; off?.(); out?.disconnect() }}
}

type Call={ gain?:number; rate?:number; take?:number; delay?:number; pan?:number; at?:Vec3; reach?:number }

// One creature, bell or instrument that is heard now and then. The same take never comes twice running.
export function voice(kind:string,events?:EventBus,to:'motion'|'ambience'='motion') {
  const {ready,close}=open(kind,to,events), rand=random(kind)
  const sounding=new Set<{source:AudioBufferSourceNode;level:GainNode}>()
  let last=-1
  function play({gain=1,rate=1,take,delay=0,pan,at,reach=50}:Call={}) {
    const now=ready()
    if(!now) return
    const {ctx,out,buffer,takes,seconds,vary,turn}=now
    last=take??(last+1+(turn?0:Math.floor(rand()*(takes-1))))%takes
    const source=ctx.createBufferSource(), level=ctx.createGain(), note={source,level}
    source.buffer=buffer
    source.playbackRate.value=rate*(1+vary*(2*rand()-1))
    level.gain.value=gain
    source.connect(level)
    if(at) {
      const place=ctx.createPanner()
      place.panningModel=reach<10?'HRTF':'equalpower'
      place.refDistance=reach
      place.setPosition(...at)
      level.connect(place).connect(out)
    } else {
      const place=ctx.createStereoPanner()
      place.pan.value=pan??0
      level.connect(place).connect(out)
    }
    sounding.add(note)
    source.onended=()=>sounding.delete(note)
    source.start(ctx.currentTime+delay,last*seconds,seconds)
  }
  return {
    ready,play,
    level(value:number,tau:number) {
      const now=ready()
      now?.out.gain.setTargetAtTime(value,now.ctx.currentTime,tau)
    },
    // The next peal silences what is left of this one.
    hush() {
      for(const {source,level} of sounding) {
        const {currentTime}=source.context
        level.gain.setTargetAtTime(0,currentTime,.12)
        source.stop(currentTime+.7)
      }
    },
    dispose(){ close(); for(const {source} of sounding) source.stop() },
  }
}

// One that never stops: a river, a sleeper, a lute behind a window.
export function drone(kind:string,events?:EventBus,offset=0) {
  const {ready,close}=open(kind,'motion',events)
  let playing:{source:AudioBufferSourceNode;level:GainNode;place:StereoPannerNode}|undefined
  return {
    set(volume:number,pan=0,rate=1) {
      const now=ready()
      if(!now||!volume&&!playing) return
      const {ctx,out,buffer,seconds}=now
      if(!playing) {
        playing={source:ctx.createBufferSource(),level:ctx.createGain(),place:ctx.createStereoPanner()}
        const {source,level,place}=playing
        source.buffer=buffer
        source.loop=true
        source.playbackRate.value=rate
        level.gain.value=0
        source.connect(level).connect(place).connect(out)
        source.start(0,offset%seconds)
      }
      playing.level.gain.setTargetAtTime(volume,ctx.currentTime,.16)
      playing.place.pan.setTargetAtTime(pan,ctx.currentTime,.14)
      playing.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.05)
    },
    dispose(){ close(); playing?.source.stop() },
  }
}

export interface Here { x:number; z:number; hour:number; t:number; yaw:number }
function walk(rt:SiteRuntime,step:(here:Here,present:boolean)=>void) {
  return rt.events.on('tick',({clock,seconds})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim||!seconds) return
    const [x,,z]=frameToLocal(rt.site,sim.position.toArray())
    step({x,z,hour:clock.hour,t:clock.hours*120,yaw:sim.yaw-rt.site.yaw},sim.frame===rt.site.frame)
  })
}
// How near one of several small sources is, and on which side.
export function beside({x,z,yaw}:Here,[u,v]:readonly number[]) {
  const d=Math.hypot(u-x,v-z)
  return {gain:smooth((73-d)/61),pan:((u-x)*Math.cos(yaw)-(v-z)*Math.sin(yaw))/(d+4)}
}

export async function murmur(rt:SiteRuntime,kind:string,volume:(x:number,z:number,hour:number)=>number) {
  const sound=drone(kind,rt.events)
  const off=walk(rt,({x,z,hour},present)=>sound.set(present?volume(x,z,hour):0))
  return ()=>{ off(); sound.dispose() }
}
export function choir(rt:SiteRuntime,parts:{kind:string;at:readonly number[]}[],score:(i:number,here:Here)=>[rate:number,volume:number]) {
  const sounds=parts.map(({kind},i)=>drone(kind,rt.events,i*3.7))
  const off=walk(rt,(here,present)=>sounds.forEach((sound,i)=>{
    const [rate,volume]=score(i,here), {gain,pan}=beside(here,parts[i].at)
    sound.set(present?volume*gain:0,pan,rate)
  }))
  return ()=>{ off(); sounds.forEach(s=>s.dispose()) }
}
// Each stroke has a beat that counts up with the dream clock. A new number is a new blow.
export function struck(rt:SiteRuntime,kind:string,score:(here:Here)=>(Call&{beat:number})[]) {
  const sound=voice(kind,rt.events), beats:number[]=[]
  const off=walk(rt,(here,present)=>score(here).forEach(({beat,...call},i)=>{
    const before=beats[i]
    beats[i]=beat
    if(present&&before!==undefined&&beat!==before&&call.gain!==0) sound.play(call)
  }))
  return ()=>{ off(); sound.dispose() }
}
export const every=(t:number,period:number,at=0)=>Math.floor((t-at)/period)

// Calls that a scene already announces on the bus by their name.
export function respond(events:EventBus,kinds:Record<string,number>) {
  const sounds=new Map(Object.keys(kinds).map(kind=>[kind,voice(kind,events)]))
  const off=events.on('sound',({name,gain=1})=>sounds.get(name)?.play({gain:gain*kinds[name]}))
  return ()=>{ off(); for(const sound of sounds.values()) sound.dispose() }
}
