import { Vector3 } from 'three'
import { sound } from '../../../src/audio/index.ts'
import { drone } from '../../../src/audio/scene.ts'
import type { Player } from '../../../src/audio/types.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { DreamClock } from '../../../src/core/clock.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import type { SiteDef, SiteRuntime } from '../../../src/core/site.ts'
import { soundings } from '../../../src/regions/basalt-pillars/sound.ts'
import { herald } from '../../../src/regions/kadath/sound.ts'
import { answer } from '../../../src/regions/inganok/answer.ts'
import { chorus } from '../../../src/regions/moon-fungi/chorus.ts'
import { crest } from '../../../src/regions/moon-city/plan.ts'
import { howling } from '../../../src/regions/nameless-rock/howls.ts'
import { evening } from '../../../src/regions/ulthar/bell.ts'
import { singing } from '../../../src/regions/xura/voices.ts'
import { brink } from '../../../src/terrain/field.ts'
import type { Simulation } from '../../../src/travel/simulation.ts'

const seconds=40, rate=48000, frame=.1
const sites=Object.values(import.meta.glob<{site:SiteDef}>('/src/regions/*/site.ts',{eager:true})).map(m=>m.site)

interface Stage { rt:SiteRuntime; sim:{position:Vector3}; player:Player; audio:Awaited<ReturnType<typeof sound>> }
interface Scene {
  at:Vec3 // from the origin of the site
  hour:number
  passage:string
  aboard?:true
  begin?:(stage:Stage)=>((t:number)=>void)|undefined
}
const at=(t:number,...times:number[])=>times.some(s=>Math.abs(t-s)<frame/2)
const scenes:Record<string,Scene>={
  ulthar:{at:[-45,2,55],hour:18.5,passage:'ulthar-dusk',begin({rt}) { evening(rt); return undefined }},
  inganok:{at:[0,2,-60],hour:12,passage:'inganok-bell',begin({rt}) {
    void answer(rt)
    return t=>{ if(at(t,2,22)) rt.events.emit('event',{site:'inganok',name:'bell'}) }
  }},
  celephais:{at:[10,3,-20],hour:12,passage:'celephais-arrival'},
  'dylath-leen':{at:[0,3,165],hour:20,aboard:true,passage:'dylath-galley'},
  leng:{at:[0,1,-6],hour:22,passage:'leng-fires',begin({rt}) {
    const pipes=drone('leng-pipe',rt.events)
    return ()=>pipes.set(.7)
  }},
  kadath:{at:[0,24,0],hour:0,passage:'kadath-herald',begin({rt}) {
    herald(rt.events)
    const cry=(name:string,gain:number)=>rt.events.emit('sound',{site:'kadath',name,gain})
    return t=>{
      if(at(t,2,5.7,9.4)) cry('daemon-trumpet',1.5)
      if(at(t,14.4)) cry('ethereal-fanfare',1.2)
      if(t>15&&Math.floor(t/1.05)!==Math.floor((t-frame)/1.05)) cry('throne-drum',.9)
    }
  }},
  'nameless-rock':{at:[0,3,60],hour:22,passage:'nameless-rock-ledges',begin({rt}) { howling(rt); return undefined }},
  xura:{at:[0,3,164],hour:12,passage:'xura-wind',begin({rt}) {
    const voices=singing(rt)
    return ()=>voices.step(1,frame)
  }},
  // The flutes for a while, then the hill where the cats are called.
  'moon-fungi':{at:[crest[0]-780+90,-40,crest[1]+620],hour:0,passage:'moon-fungi-huts',begin({rt,sim}) {
    chorus(rt,{value:-1})
    return t=>{ if(at(t,20)) sim.position.x-=90 }
  }},
  'basalt-pillars':{at:[0,8,0],hour:12,passage:'pillars-mist',begin({audio,sim}) {
    sim.position.x=brink(sim.position.z)+1700
    return soundings(audio,sim as Simulation).update
  }},
}

// Energy as the ear weighs it (ITU-R BS.1770) at 48 kHz.
function weighted(x:Float32Array) {
  const y=new Float64Array(x)
  for(const [b0,b1,b2,a1,a2] of [[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585],
    [1,-2,1,-1.99004745483398,.99007225036621]]) {
    let x1=0,x2=0,y1=0,y2=0
    for(let i=0;i<y.length;i++) {
      const v=y[i], out=b0*v+b1*x1+b2*x2-a1*y1-a2*y2
      x2=x1; x1=v; y2=y1; y1=out
      y[i]=out
    }
  }
  return y
}
function power(x:ArrayLike<number>,from:number,length:number) {
  let sum=0
  for(let i=from;i<from+length;i++) sum+=x[i]**2
  return sum/length
}

async function record(place:string,speaking:boolean,acting=true) {
  const scene=scenes[place], site=sites.find(s=>s.id===place)!
  const ctx=new OfflineAudioContext(4,rate*seconds,rate)
  // The engine believes that it is live. The page waits at every step until its files have come.
  let time=0, pending=0
  Object.defineProperties(ctx,{state:{get:()=>'running'},currentTime:{get:()=>time}})
  const {fetch}=window, decode=ctx.decodeAudioData.bind(ctx)
  const busy=<T>(work:Promise<T>)=>{ pending++; return work.finally(()=>setTimeout(()=>pending--,9)) }
  window.fetch=(...args)=>busy(fetch(...args).then(async r=>new Response(await r.arrayBuffer(),r)))
  ctx.decodeAudioData=data=>busy(decode(data))
  window.AudioContext=function(){ return ctx } as unknown as typeof AudioContext
  const settle=async()=>{ do await new Promise(done=>setTimeout(done,4)); while(pending) }

  const eye=localToFrame(site,scene.at), events=new EventBus(), clock=new DreamClock(24*14+scene.hour)
  const state=newGame(site.frame,{position:eye,forward:[0,0,-1],up:[0,1,0]})
  state.settings.controls={master:85,speech:100,music:75,ambience:80,speed:100,invert:false}
  const audio=await sound(events,state,()=>{})
  // The narrator goes out by the back pair of channels.
  const apart=ctx.createChannelMerger(4), {speech}=audio.mix
  apart.connect(ctx.destination)
  speech.disconnect()
  speech.connect(new GainNode(ctx,{gain:state.settings.controls!.master/100})).connect(apart,0,2)
  const position=new Vector3(...eye)
  const sim={position,yaw:0,frame:site.frame,mode:scene.aboard?'aboard':'walk',settings:state.settings,pitch:0}
  window.dreamlands={ui:{audio},game:{sim}} as unknown as typeof window.dreamlands
  const player:Player={frame:site.frame,zone:'ground',position:eye,bright:1,nightfall:0,sites:sites.filter(s=>s.frame===site.frame),
    motion:{ground:'stone',mode:sim.mode,speed:1.4,time:0,stride:0,wind:.1,black:!!scene.aboard,airborne:false},
    camera:{eye,forward:[0,0,-1],up:[0,1,0],visibleShare:()=>0,requestSight(){},occluded:()=>false}}
  audio.unlock()
  const step=!acting?undefined:scene.begin?.({rt:{site,events} as SiteRuntime,sim,player,audio})
  const told=speaking?await decode(await (await fetch('/audio/narration/'+scene.passage+'.opus')).arrayBuffer()):undefined
  await settle()
  async function tick() {
    player.position=player.camera.eye=position.toArray()
    player.motion!.time=time
    clock.step(frame)
    if(at(time%.6,0)&&!scene.aboard) events.emit('footstep',{ground:'stone',strength:1})
    events.emit('tick',{seconds:frame,clock})
    step?.(time)
    if(told&&at(time,5)) audio.mix.speak(told,0,5)
    if(told&&at(time,5+told.duration)) audio.mix.duck(false)
    audio.update(player,true)
    await settle()
  }
  await tick()
  for(let i=1;i<seconds/frame;i++) void ctx.suspend(i*frame).then(async()=>{
    time=i*frame
    await tick()
    void ctx.resume()
  })
  const mix=await ctx.startRendering()
  window.fetch=fetch
  return {left:mix.getChannelData(0),right:mix.getChannelData(1),voice:mix.getChannelData(2)}
}

async function band(x:Float32Array) {
  const ctx=new OfflineAudioContext(1,x.length,rate), source=ctx.createBufferSource()
  source.buffer=new AudioBuffer({length:x.length,sampleRate:rate})
  source.buffer.copyToChannel(new Float32Array(x),0)
  let node:AudioNode=source
  for(const [type,frequency] of [['highpass',300],['highpass',300],['lowpass',3000],['lowpass',3000]] as const)
    node=node.connect(new BiquadFilterNode(ctx,{type,frequency,Q:0}))
  node.connect(ctx.destination)
  source.start()
  return (await ctx.startRendering()).getChannelData(0)
}

export async function listen(place:string) {
  const db=(v:number)=>10*Math.log10(v)
  const short=(ears:Float32Array[])=>{
    const heard=ears.map(weighted)
    return Array.from({length:seconds-2},(_,i)=>db(heard.reduce((sum,x)=>sum+power(x,i*rate,3*rate),0))-.691)
  }
  const alone=await record(place,false), bare=await record(place,false,false), loud=short([alone.left,alone.right])
  // What the scene adds to its place, its music and the steps.
  const added=short([alone.left.map((v,i)=>v-bare.left[i]),alone.right.map((v,i)=>v-bare.right[i])])
  const told=await record(place,true)
  const [left,right,voice]=await Promise.all([told.left,told.right,told.voice].map(band))
  const n=.1*rate, spans=Array.from({length:seconds*10},(_,i)=>i*n)
  const words=spans.map(i=>power(voice,i,n)), peak=Math.max(...words)
  const spoken=spans.filter((_,i)=>words[i]>peak*.003)
  const rest=(i:number)=>(power(left,i,n)+power(right,i,n))/2
  const sum=(of:number[],f:(i:number)=>number)=>of.reduce((s,i)=>s+f(i),0)
  const ratio=(of:number[])=>db(sum(of,i=>power(voice,i,n))/sum(of,rest))
  const passing=Array.from({length:seconds-2},(_,i)=>spoken.filter(s=>s>=i*rate&&s<(i+3)*rate)).filter(s=>s.length>15).map(ratio)
  const round=(v:number)=>Math.round(v*10)/10
  return {place,voiceOverRest:round(ratio(spoken)),worstThreeSeconds:round(Math.min(...passing)),
    scene:round(Math.max(...added)),loudest:round(Math.max(...loud)),at:loud.indexOf(Math.max(...loud)),mean:round(db(sum(loud.map((_,i)=>i),i=>10**(loud[i]/10))/loud.length))}
}
