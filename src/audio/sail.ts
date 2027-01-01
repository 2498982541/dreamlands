import { random } from '../core/random.ts'

// Aboard: water at the hull, wind and rigging. Nothing keeps time, or five minutes of it would
// show the loop: the beds are plain noise whose levels wander, and everything heard singly comes
// after a wait of its own.
export function sailing(ctx:BaseAudioContext,to:AudioNode) {
  const rand=random('sea'), rate=ctx.sampleRate
  const out=ctx.createGain()
  out.gain.value=.56
  out.connect(to)
  const hiss=ctx.createBuffer(1,29*rate,rate)
  const noise=hiss.getChannelData(0)
  for(let i=0;i<noise.length;i++) noise[i]=rand()-.5
  function bed(type:BiquadFilterType,hz:number,q:number,speed:number) {
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), swell=ctx.createGain(), level=ctx.createGain()
    source.buffer=hiss
    source.loop=true
    source.playbackRate.value=speed
    filter.type=type
    filter.frequency.value=hz
    filter.Q.value=q
    level.gain.value=0
    source.connect(filter).connect(swell).connect(level).connect(out)
    source.start(0,rand()*29)
    return {filter,swell,level,next:0}
  }
  const wash=bed('lowpass',460,.5,1), foam=bed('bandpass',1700,.7,.83),
    wind=bed('bandpass',320,.6,1.19), stays=bed('bandpass',640,9,.71)
  // Water slapping back under the planks: a soft rush with a few bubbles in it.
  const laps=Array.from({length:12},()=>{
    const long=.35+.55*rand(), buffer=ctx.createBuffer(1,Math.ceil(long*rate),rate), x=buffer.getChannelData(0)
    const bubbles=Array.from({length:14},()=>({at:rand()*long*.7,hz:260+900*rand()**2,gain:.1+.2*rand()}))
    let low=0
    for(let i=0;i<x.length;i++) {
      const t=i/rate
      low+=(.05+.1*Math.sin(Math.PI*t/long))*(rand()-.5-low)
      x[i]=1.5*low*Math.sin(Math.PI*(t/long)**.6)**2
      for(const {at,hz,gain} of bubbles) {
        const u=t-at
        if(u>0&&u<.09) x[i]+=.12*gain*Math.sin(2*Math.PI*hz*u*(1+4*u))*(1-Math.exp(-u*500))*Math.exp(-u*55)
      }
    }
    return buffer
  })
  function once(buffer:AudioBuffer,volume:number,playback:number,offset:number,seconds:number) {
    const source=ctx.createBufferSource(), level=ctx.createGain(), side=ctx.createStereoPanner()
    source.buffer=buffer
    source.playbackRate.value=playback
    level.gain.value=volume
    side.pan.value=1.2*rand()-.6
    source.connect(level).connect(side).connect(out)
    source.start(ctx.currentTime,offset,seconds)
  }
  let lap=0, under=false
  // Under way at any speed; off the water when the keel has left it.
  return function update(speed:number|undefined,airborne:boolean) {
    const now=ctx.currentTime, aboard=speed!==undefined
    if(!aboard&&!under) return
    under=aboard
    // The sound of way through water rises quickly and then hardly at all: open sea stays calm.
    const way=aboard?speed/(speed+14):0, wet=aboard&&!airborne?1:0
    for(const [part,level,depth] of [[wash,wet*(.3+.7*way),.45],[foam,wet*(.02+.22*way*way),.6],
      [wind,aboard?.06+.3*way:0,.55],[stays,aboard?.03+.14*way:0,.8]] as const) {
      part.level.gain.setTargetAtTime(level,now,.5)
      if(aboard&&now>=part.next) {
        const wait=1.3+3.4*rand()
        part.next=now+wait
        part.swell.gain.setTargetAtTime(1+depth*(2*rand()-1),now,wait*.4)
        if(part===stays) part.filter.frequency.setTargetAtTime(430+480*rand(),now,wait*.5)
      }
    }
    if(!aboard) return
    if(wet&&now>=lap) {
      lap=now-Math.log(1-rand())*(1.5-way)+.12
      once(laps[Math.floor(rand()*laps.length)],(.1+.16*way)*(.4+rand()),.75+.5*rand(),0,2)
    }
  }
}
