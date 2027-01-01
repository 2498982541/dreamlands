import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { browserCheck } from '../browser.ts'
import { stems, themes } from '../../../src/audio/types.ts'
import world from '../../../docs/world/locations.json' with {type:'json'}

const base='build/assets/audio/'
import { library } from './audit.ts'
import type { region } from './region.ts'
const {clips,passages,regions,scenes}=library
for(const theme of Object.keys(themes)) {
  const places=Object.values(regions).filter(r=>r.theme===theme).length
  assert.ok(places>0&&places<=35,theme+' has '+places+' places')
}
assert.deepEqual(Object.keys(regions).sort(),world.locations.map(l=>l.id).sort())
const music:string[]=[],voice:number[]=[],fields:number[]=[],scores:number[]=[],called:number[]=[]
function measure(files:string[],trim=0) {
  const opts=files.flatMap(file=>['-i',base+file])
  const mix=files.length===1?'':'amix=inputs=3:normalize=0,'
  const command=['-nostats','-hide_banner','-filter_complex_threads','1',...opts,
    '-filter_complex',mix+'volume='+trim+'dB,ebur128=framelog=verbose','-f','null','-']
  const result=spawnSync('ffmpeg',command,{encoding:'utf8'})
  assert.equal(result.status,0,result.stderr)
  return Number(result.stderr.match(/I:\s+(-?[\d.]+) LUFS/)![1])
}
for(const file of ['book.woff2','song.woff2','extra.woff2','FluidR3-LICENSE.txt','eb-garamond-OFL.txt','noto-serif-sc-OFL.txt'])
  assert.ok(statSync(base+file).size>0,file)
for(const clip of clips) {
  assert.ok(clip.origin&&clip.seconds>0&&clip.bytes>0&&clip.regions.length,clip.audio)
  assert.equal(statSync(base+clip.audio).size,clip.bytes)
  if(clip.audio.startsWith('narration/')) voice.push(measure([clip.audio]))
  if(clip.audio.startsWith('ambience/scenes/')) {
    const {takes,seconds}=scenes[clip.audio.slice(16,-5)]
    assert.ok(Math.abs(takes*seconds-clip.seconds)<.001,clip.audio+' is cut into '+takes)
    if(takes===1) called.push(measure([clip.audio]))
  } else if(clip.audio.startsWith('ambience/')) fields.push(measure([clip.audio]))
}
for(const p of passages) {
  const clip=clips.find(c=>c.audio===p.audio)!
  assert.ok(clip.regions.includes(p.owner)&&clip.seconds===p.seconds&&p.cues.length===p.lines.length)
  assert.ok(p.cues.every((t,i)=>t<p.seconds&&t>=0&&(!i||t>p.cues[i-1])))
}
for(const [name,trim] of Object.entries(themes)) {
  const tracks=stems.map(s=>'music/'+name+'/'+s+'.opus')
  music.push(...tracks)
  scores.push(measure(tracks,trim))
}
for(const [id,r] of Object.entries(regions)){
  assert.ok(r.family&&r.theme in themes&&r.sounds.length,id)
  for(const file of ['ambience/places/'+id+'.opus',...r.sounds.map(s=>'ambience/'+s+'.opus'),...music.filter(t=>t.startsWith('music/'+r.theme+'/'))])
    assert.ok(clips.some(c=>c.audio===file&&c.regions.includes(id)),id+' '+file)
}
for(const [group,values] of Object.entries({voice,fields,scores,called})){
  console.log(group,values.length,Math.min(...values),Math.max(...values),'LUFS')
  assert.ok(Math.max(...values)-Math.min(...values)<=1.5,group)
}

await browserCheck(async(page,url)=>{
  await page.goto(url+'ui.html?audio')
  const results=await page.evaluate(async clips=>{
    const {mixer}=await import('/src/audio/mix.ts' as string)
    const rate=48000, loops=[]
    const ctx=new OfflineAudioContext(1,rate,rate)
    for(const clip of clips) {
      const bytes=await (await fetch('/audio/'+clip.audio)).arrayBuffer()
      const b=await ctx.decodeAudioData(bytes)
      let step=0, ratio=0
      for(let j=0;j<b.numberOfChannels;j++){
        const samples=b.getChannelData(j),n=Math.round(clip.seconds*rate)
        const delta=Math.abs(samples[n-1]-samples[0])
        let peak=0
        for(let i=1;i<2400;i++)
          peak=Math.max(peak,Math.abs(samples[i]-samples[i-1]),Math.abs(samples[n-i]-samples[n-1-i]))
        step=Math.max(step,delta)
        ratio=Math.max(ratio,delta/Math.max(peak,.0001))
      }
      loops.push({name:clip.audio,n:b.length,expected:Math.round(clip.seconds*rate),step,ratio})
    }
    const offline=new OfflineAudioContext(4,rate*4,rate)
    const mix=mixer(offline)
    const collect=offline.createChannelMerger(4)
    collect.connect(offline.destination)
    const tone=offline.createConstantSource()
    for(const [i,part] of [mix.bed,mix.melody,mix.rhythm,mix.ambience].entries()){
      part.disconnect()
      tone.connect(part).connect(collect,0,i)
    }
    mix.duck(true,.3)
    mix.duck(false,1.2)
    tone.start()
    const result=await offline.startRendering()
    // Two themes of equal level change places. Each stem carries one click on its first sample.
    const crossing=async(name:string)=>{
      const ctx=new OfflineAudioContext(4,rate*6,rate), mix=mixer(ctx), out=ctx.createChannelMerger(4)
      out.connect(ctx.destination)
      mix.master.disconnect()
      for(const [i,part] of [mix.bed,mix.melody,mix.rhythm].entries()) {
        part.disconnect()
        part.connect(out,0,i)
      }
      const flat=[0,1,2].map(()=>{
        const b=ctx.createBuffer(1,rate*6,rate)
        b.getChannelData(0).fill(1)
        return b
      })
      const stop=mix.play(name,flat,.5,1)
      stop(2,3)
      const r=await ctx.startRendering()
      return [0,1,2].map(i=>r.getChannelData(i))
    }
    const parts=await crossing('north')
    const together=parts.every(p=>p.findIndex(v=>v>0)===parts[0].findIndex(v=>v>0)&&p.every((v,i)=>v===parts[0][i]))
    const entering=(t:number)=>Math.sin(Math.min(1,Math.max(0,(t-2)/3))*Math.PI/2)
    const power=Array.from({length:30},(_,i)=>parts[0][Math.round((2+i*.1)*rate)]**2+entering(2+i*.1)**2)
    const db=(time:number)=>[0,1,2,3].map(i=>20*Math.log10(result.getChannelData(i)[time*rate]))
    return {loops,attack:db(.4),duck:db(.95),release:db(3.5),together,before:parts[0][rate/4],held:parts[0][rate*1.8],
      after:parts[0][rate*5.5],min:Math.min(...power),max:Math.max(...power)}
  },clips.filter(c=>!c.audio.startsWith('narration/')&&!(scenes[c.audio.slice(16,-5)]?.takes>1)))
  console.log(results)
  const lengths=new Map<string,number[]>()
  for(const {n,expected,ratio,name} of results.loops){
    assert.equal(n,expected,name)
    assert.ok(ratio<=1,name+' loop step')
    if(name.startsWith('music/')) lengths.set(name.split('/')[1],[...lengths.get(name.split('/')[1])??[],n/48000])
    else if(!name.startsWith('ambience/scenes/')) assert.equal(n,1152000)
  }
  assert.ok(results.attack[1]<results.attack[0]&&results.attack[2]<results.attack[0])
  for(const [i,db] of [-9,-17,-17,-9].entries()) {
    assert.ok(Math.abs(results.duck[i]-db)<.01)
    assert.ok(Math.abs(results.release[i])<.01)
  }
  assert.equal(lengths.size,Object.keys(themes).length)
  for(const [name,[a,b,c]] of lengths) assert.ok(a===b&&b===c&&a>=90&&a<=150,name+' stems '+[a,b,c])
  assert.ok(results.together&&results.before===0&&Math.abs(results.held-1)<1e-6&&Math.abs(results.after)<1e-6,'stems begin and end as one')
  assert.ok(results.min>.9995&&results.max<1.0005,'constant power')

  await page.keyboard.press('a')
  const walk:Awaited<ReturnType<typeof region>>=await page.evaluate(async()=>{
    const path='/tools/verify/audio/region.ts'
    return (await import(path)).region()
  })
  console.log(walk)
  assert.deepEqual(walk.visits,[['ulthar_skai'],['ulthar_skai'],['ulthar_skai','black_ports']],'a wayside keeps the music of its region')
  assert.ok(walk.lengths.every(([a,b,c])=>a===b&&b===c))
  assert.equal(walk.files.filter(f=>f.includes('/music/')).length,6,'only the themes that sound are loaded')
  assert.deepEqual(walk.files.filter(f=>f.includes('/places/')).sort(),['drinen','dylath-leen','ulthar'].map(id=>'/audio/ambience/places/'+id+'.opus'))
})
