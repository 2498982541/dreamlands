import { localToFrame } from '../core/coordinates.ts'
import type { EventBus } from '../core/events.ts'
import type { SaveState } from '../core/save.ts'
import { stableId } from '../core/random.ts'
import { hush } from '../sky-events/hush.ts'
import { cataract } from './cataract.ts'
import { movement } from './motion.ts'
import { narrator } from './narration.ts'
import { loop, mixer } from './mix.ts'
import { edge, silence, underWay } from './score.ts'
import { stems, type Library, type Player, type Scene, type Theme } from './types.ts'

const quarters:Record<string,Record<string,string>>={
  celephais:{harbour:'market',surf:'harbour-steps',bronze:'temple-terrace'},
  'dylath-leen':{harbour:'sea-taverns',surf:'quay'},
}
const winds=new Set(['breeze','mountain','waste'])
// What the foot meets where the terrain only knows stone, silt or forest.
const underfoot:Record<string,string>={pnath:'bone','enchanted-wood':'moss',darkwood:'moss','fungus-forest':'moss',
  sarnath:'water',ib:'water',banof:'water'}

export async function sound(events:EventBus,state:SaveState,line:(text:string)=>void) {
  const library:Library=await (await fetch('/audio/manifest.json')).json()
  const ctx=new AudioContext({sampleRate:48000})
  const mix=mixer(ctx)
  const controller=new AbortController()
  const {signal}=controller
  async function decode(file:string) {
    const res=await fetch('/audio/'+file,{signal})
    if(!res.ok) throw new Error(file+' HTTP '+res.status)
    const bytes=await res.arrayBuffer()
    signal.throwIfAborted()
    return ctx.decodeAudioData(bytes)
  }
  const now=()=>performance.now()/1000
  let recording='', buffer:AudioBuffer|undefined, stop:(fade:number)=>void
  let hold=true
  const narration=narrator(library.passages,state,{
    ready(p) {
      if(recording!==p.audio) {
        recording=p.audio
        buffer=undefined
        void decode(p.audio).then(b=>{
          if(!signal.aborted&&recording===p.audio) buffer=b
        },error=>{
          if(signal.aborted||recording!==p.audio) return
          recording=''
          narration.failed(p)
          console.warn('Cannot play '+p.id,error)
        })
      }
      return !!buffer&&ctx.state==='running'
    },
    clock:()=>ctx.currentTime,
    start(_,offset){ stop=mix.speak(buffer!,offset) },
    stop(fade){ stop(fade) },
    line,
  })
  function apply() {
    const {narration:options,controls}=state.settings
    for(const [node,value] of [[mix.master,controls!.master],[mix.world,controls!.ambience],
      [mix.music,controls!.music]] as const)
      node.gain.setTargetAtTime(value/100,ctx.currentTime,.012)
    mix.speech.gain.value=options.voice?controls!.speech/100:0
    narration.present(now(),hold)
  }
  apply()

  const live=(error:unknown)=>{ if(!signal.aborted) throw error }
  // A decoded theme holds about 130 MB, so only the one that sounds and the one that fades are kept.
  let playing:{name:Theme;stop:(at:number,seconds:number)=>void}|undefined
  let wanted:Theme|undefined, since=0, busy=0
  async function change(name:Theme) {
    busy=Infinity
    const buffers=await Promise.all(stems.map(stem=>decode('music/'+name+'/'+stem+'.opus')))
    const at=ctx.currentTime+.1, fade=playing?8:3
    playing?.stop(at,fade)
    playing={name,stop:mix.play(name,buffers,at,fade)}
    busy=at+fade
  }
  function score(theme:Theme|undefined,now:number) {
    if(theme!==wanted) {
      wanted=theme
      since=now
    }
    // Four seconds in a region before its music comes: a road along a border does not flicker.
    if(wanted&&wanted!==playing?.name&&now>busy&&(!playing||now-since>4)) void change(wanted).catch(live)
  }
  const fields=new Map<string,AudioBuffer>(), asked=new Set<string>()
  async function fetchField(name:string) {
    asked.add(name)
    const audio=await decode('ambience/'+name+'.opus')
    if(asked.has(name)) fields.set(name,audio)
  }
  // Two places can share a recording. It is let go when the last of them has gone.
  const scenes=new Map<string,WeakRef<Scene>>()
  function scene(kind:string) {
    const known=scenes.get(kind)?.deref()
    if(known) return known
    const clip:Scene={cut:library.scenes[kind]}
    scenes.set(kind,new WeakRef(clip))
    void decode('ambience/scenes/'+kind+'.opus').then(b=>{ clip.buffer=b }).catch(live)
    return clip
  }
  const sources=new Map<string,{src:AudioBufferSourceNode; pan:PannerNode; filter:BiquadFilterNode; level:GainNode}>()
  const steps=movement(ctx,mix.motion,fields,{creak:scene('creak'),hoof:scene('hoof'),shantak:scene('shantak')})
  const falls=cataract(ctx,mix.motion)
  let place=''
  const unstep=events.on('footstep',step=>steps.plant({...step,ground:underfoot[place]??step.ground}))
  const off=events.on('sound',({name,gain})=>steps.trigger(name,gain))
  async function ambience() {
    const ids=new Set(Object.values(library.regions).flatMap(r=>r.sounds))
    for(const id of ids) await fetchField(id)
  }
  let loading=false
  function unlock() {
    if(ctx.state!=='running') void ctx.resume()
    if(loading) return
    loading=true
    void ambience().catch(live)
  }

  let fromKadath=Infinity
  let next=0
  function landscape(player:Player) {
    const now=ctx.currentTime
    if(now<next) return
    next=now+.15
    let theme:Theme|undefined, nearest=Infinity
    place=''
    const {eye,forward,up,occluded}=player.camera
    const [px,py,pz]=player.position
    const listener=ctx.listener
    fromKadath=Infinity
    listener.setPosition(...eye)
    listener.setOrientation(...forward,...up)
    const selected=new Set<string>(), recorded=new Set<string>()
    for(const site of player.sites) if(site.frame===player.frame) {
      for(const [id,anchor] of Object.entries(site.owns)) {
        const region=library.regions[id]
        const [a,b,c]=localToFrame(site,site.anchors[anchor].position)
        const d=Math.hypot(a-px,b-py,c-pz)
        if(id==='kadath') fromKadath=Math.hypot(a-px,c-pz)
        // The open land, the waysides and the roads belong to the nearest place.
        if(d<nearest) {
          nearest=d
          theme=region.theme
          place=d<site.radius?id:''
        }
        if(d>site.radius+480) continue
        const own='places/'+id
        recorded.add(own)
        for(const sound of [own,...region.sounds]) {
          const key=id+'/'+sound, seed=stableId(key)
          if(!asked.has(sound)&&sound===own) void fetchField(own).catch(live)
          const field=fields.get(sound)
          if(!field||selected.size>=16&&sound!==own) continue
          const near=sound===own?[a,b+4,c] as const:undefined
          const quarter=site.anchors[quarters[id]?.[sound]]
          const pos=near??(quarter?localToFrame(site,quarter.position):[a+Math.sin(seed)*65,b+7,c+Math.cos(seed)*65] as const)
          selected.add(key)
          let source=sources.get(key)
          if(!source) {
            const pan=ctx.createPanner(), filter=ctx.createBiquadFilter(), level=ctx.createGain()
            pan.refDistance=near?50:quarter?32:78
            pan.rolloffFactor=1.35
            pan.setPosition(...pos)
            level.gain.value=0
            filter.connect(pan).connect(level).connect(mix.ambience)
            const src=loop(ctx,field,filter,now,24,sound==='bronze'?0:seed%24)
            source={src,pan,filter,level}
            sources.set(key,source)
          }
          const blocked=occluded(pos)
          source.filter.frequency.setTargetAtTime(blocked?720:18000,now,.12)
          source.level.gain.setTargetAtTime((winds.has(sound)||near&&region.wind?1-hush.value:1)*(blocked?.24:near?.95:.76)*Math.min(1,(site.radius+480-d)/180),now,.22)
        }
      }
    }
    const {route,passage}=player
    score(passage?underWay(route!.id,passage.leg,passage.along):
      player.frame==='surface'&&edge(px,pz)?'lost_cities':theme,now)
    for(const [key,source] of sources) if(!selected.has(key)) {
      source.src.stop()
      source.level.disconnect()
      sources.delete(key)
    }
    // A place's own recording is held only while it is near, whether or not it ever sounded.
    for(const name of asked) if(name.startsWith('places/') && !recorded.has(name)) {
      asked.delete(name)
      fields.delete(name)
    }
  }
  function update(player:Player,playing:boolean) {
    narration.update(now(),player,playing)
    if(ctx.state!=='running') return
    mix.aboard(player.motion?.mode==='aboard')
    mix.nightfall(silence(player.nightfall,!!player.passage,fromKadath))
    if(player.motion&&playing) steps.update(player.motion)
    falls.update(player)
    landscape(player)
  }
  function pause(value:boolean) {
    hold=value
    narration.present(now(),hold)
    mix.motion.gain.setTargetAtTime(value?0:1,ctx.currentTime,.04)
  }
  function dispose() {
    controller.abort()
    off()
    unstep()
    falls.dispose()
    void ctx.close()
  }
  return {unlock,update,apply,pause,narration,library,scene,ctx,mix,dispose}
}
