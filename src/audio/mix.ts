import { stems, themes, type Theme } from './types.ts'

export const gainFor=(db:number)=>10**(db/20)

export function mixer(ctx:BaseAudioContext) {
  function bus(to:AudioNode) {
    const gain=ctx.createGain()
    gain.connect(to)
    return gain
  }
  const master=bus(ctx.destination), speech=bus(master), music=bus(master), world=bus(master)
  const score=bus(music), land=bus(world)
  const bed=bus(score), melody=bus(score), rhythm=bus(score), ambience=bus(land)
  // The strokes of the black ports are their rhythm. Aboard there is no sound of oars.
  const oars=bus(rhythm)
  const delay=ctx.createDelay()
  delay.delayTime.value=.146
  const echo=bus(ambience), motion=bus(ambience)
  motion.connect(delay).connect(echo)
  echo.gain.value=.19
  const drone=ctx.createOscillator(), tone=bus(music)
  tone.gain.value=0
  drone.frequency.value=98
  drone.connect(tone)
  drone.start()

  function duck(speaking:boolean, at=ctx.currentTime) {
    for(const part of [melody,rhythm,bed,ambience]) {
      const backing=part===bed||part===ambience
      const gain=part.gain
      const target=speaking ? gainFor(backing ? -9 : -17) : 1
      gain.setTargetAtTime(target,at,speaking ? (backing ? .046 : .015) : .23)
    }
  }
  function speak(buffer:AudioBuffer,offset:number,at=ctx.currentTime) {
    const source=ctx.createBufferSource(), voice=ctx.createGain()
    source.buffer=buffer
    source.connect(voice)
    voice.connect(speech)
    source.start(at,offset)
    duck(true,at)
    return (fade:number)=>{
      const now=ctx.currentTime
      voice.gain.setValueAtTime(1,now)
      voice.gain.linearRampToValueAtTime(0,now+fade)
      source.stop(now+fade)
      duck(false,now)
    }
  }
  // The stems of a theme begin on one sample. Two themes change places at constant power.
  function play(name:Theme,buffers:readonly AudioBuffer[],start:number,fade:number) {
    const parts={bed,melody,rhythm}, level=gainFor(themes[name])
    const quarter=(shape:(radians:number)=>number)=>Float32Array.from({length:129},(_,i)=>level*shape(Math.PI*i/256))
    const tracks=stems.map((stem,i)=>{
      const gain=ctx.createGain()
      gain.gain.value=0
      gain.gain.setValueCurveAtTime(quarter(Math.sin),start,fade)
      gain.connect(name==='black_ports'&&stem==='rhythm'?oars:parts[stem])
      return {gain:gain.gain,source:loop(ctx,buffers[i],gain,start,buffers[i].duration)}
    })
    return (at:number,seconds:number)=>{
      for(const {gain,source} of tracks) {
        gain.setValueCurveAtTime(quarter(Math.cos),at,seconds)
        source.stop(at+seconds)
      }
    }
  }
  let darkness=0
  function nightfall(n:number) {
    if(darkness===n) return
    darkness=n
    const now=ctx.currentTime
    function change(bus:GainNode,value:number) {
      bus.gain.cancelAndHoldAtTime(now)
      bus.gain.linearRampToValueAtTime(value,now+.12)
    }
    change(score,Math.max(0,1-n/.55))
    change(tone,.028*Math.max(0,1-Math.abs(n-.55)/.37))
    change(echo,.19*Math.max(0,1-2*n))
    change(land,Math.min(1,(1-n)*2))
  }
  function aboard(value:boolean) {
    oars.gain.setTargetAtTime(value?0:1,ctx.currentTime,.4)
  }
  return {master,speech,music,world,bed,melody,rhythm,ambience,motion,duck,speak,play,nightfall,aboard}
}
export function loop(ctx:BaseAudioContext,buffer:AudioBuffer,to:AudioNode,when:number,seconds:number,offset=0) {
  const src=ctx.createBufferSource()
  src.buffer=buffer
  src.loop=true
  src.loopEnd=seconds
  src.connect(to)
  src.start(when,offset)
  return src
}
