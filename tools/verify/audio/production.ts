import { mixer } from '../../../src/audio/mix.ts'
import { movement } from '../../../src/audio/motion.ts'
import { stems } from '../../../src/audio/types.ts'

export async function production() {
  const rate=48000
  const context=()=>new OfflineAudioContext(2,rate*6,rate)
  const speech=context()
  const decode=async(file:string)=>speech.decodeAudioData(await (await fetch('/audio/'+file+'.opus')).arrayBuffer())
  const clip=await decode('narration/celephais-arrival')
  mixer(speech).speak(clip,0,1)
  const voice=(await speech.startRendering()).getChannelData(0)
  let energy=0,error=0
  const original=clip.getChannelData(0)
  for(let i=rate;i<voice.length;i++) {
    energy+=voice[i]**2
    error+=(voice[i]-original[i-rate])**2
  }
  const duck=[]
  const silence=speech.createBuffer(2,48000,48000)
  for(const [n,stem] of stems.entries()) {
    const buffer=await decode('music/celephais/'+stem)
    const ctx=context(),mix=mixer(ctx)
    mix.play('celephais',stems.map((_,i)=>i===n?buffer:silence),0,.5)
    mix.speak(clip,0,1)
    const result=(await ctx.startRendering()).getChannelData(0)
    const samples=buffer.getChannelData(0)
    let reference=0,music=0
    for(let i=2*rate;i<result.length;i++) {
      reference+=samples[i]**2
      music+=(result[i]-voice[i])**2
    }
    duck.push(10*Math.log10(music/reference)+4)
  }
  const levels=[]
  for(const n of [0,.55,1]) {
    const ctx=context(),mix=mixer(ctx)
    const effects=movement(ctx,mix.motion,new Map(),{})
    effects.update({ground:'stone',mode:'free',speed:55,time:0,wind:.25,stride:0,airborne:true,black:false})
    for(const id of ['step','wing']) effects.trigger(id)
    mix.nightfall(n)
    const out=(await ctx.startRendering()).getChannelData(0)
    levels.push(out.slice(rate).reduce((v,x)=>Math.max(v,Math.abs(x)),0))
  }
  return {rms:Math.sqrt(energy/voice.length),error,duck,levels}
}
