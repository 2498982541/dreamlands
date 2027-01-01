// Five minutes aboard, rendered offline from the engine's own motion sounds: loudness, sharp
// strokes, spectrum, and whether anything comes round again that an ear would catch.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { browserCheck } from '../browser.ts'

const rate=32000, out='build/verify/sail'
const runs=[[0,60],[11,60],[22,300],[44,120]] as const
mkdirSync(out,{recursive:true})

function analyse(x:Float32Array) {
  const hop=rate/10, env:number[]=[], fine:number[]=[]
  const rms=(a:number,n:number)=>{ let s=0; for(let i=a;i<a+n;i++) s+=x[i]*x[i]; return 10*Math.log10(s/n+1e-12) }
  for(let i=0;i+hop<=x.length;i+=hop) env.push(rms(i,hop))
  // A stroke: the level over 10 ms jumps by 12 dB within 30 ms.
  for(let i=0;i+rate/100<=x.length;i+=rate/100) fine.push(rms(i,rate/100))
  let strokes=0
  for(let i=3;i<fine.length;i++) if(fine[i]-fine[i-3]>12&&fine[i]>-50) { strokes++; i+=15 }
  const mean=env.reduce((s,v)=>s+v,0)/env.length, d=env.map(v=>v-mean), power=d.reduce((s,v)=>s+v*v,0)/d.length
  let repeat=0, lag=0
  // Lags under eight seconds only show how slowly the swell itself moves.
  for(let k=80;k<Math.min(500,d.length/2);k++) {
    let s=0
    for(let i=k;i<d.length;i++) s+=d[i]*d[i-k]
    const r=s/(d.length-k)/power
    if(r>repeat) { repeat=r; lag=k/10 }
  }
  return {strokes:+(strokes*60*rate/x.length).toFixed(1),repeat:+repeat.toFixed(2),lag,swell:+Math.sqrt(power).toFixed(1)}
}

await browserCheck(async(page,url)=>{
  await page.goto(url+'ui.html?audio')
  const rows:Record<string,unknown>[]=[]
  for(const black of [false,true]) for(const [speed,seconds] of runs) {
    const bytes=await page.evaluate(async({speed,seconds,black,rate})=>{
      const path='/src/audio/motion.ts'
      const {movement}:typeof import('../../../src/audio/motion.ts')=await import(path)
      const ctx=new OfflineAudioContext(1,rate*seconds,rate)
      const file=await (await fetch('/audio/ambience/scenes/creak.opus')).arrayBuffer()
      const {scenes}=await (await fetch('/audio/manifest.json')).json()
      const creak={cut:scenes.creak,buffer:await ctx.decodeAudioData(file)}
      const out=ctx.createGain()
      out.connect(ctx.destination)
      const steps=movement(ctx,out,new Map(),{creak,hoof:creak,shantak:creak})
      const motion={ground:'planks',mode:'aboard',speed,time:0,stride:0,wind:0,black,airborne:false}
      for(let i=1;i<seconds*20;i++) void ctx.suspend(i/20).then(()=>{
        motion.time=i/20
        steps.update(motion)
        void ctx.resume()
      })
      const samples=(await ctx.startRendering()).getChannelData(0)
      let s=''
      const raw=new Uint8Array(samples.buffer)
      for(let i=0;i<raw.length;i+=32768) s+=String.fromCharCode(...raw.subarray(i,i+32768))
      return btoa(s)
    },{speed,seconds,black,rate})
    const raw=Buffer.from(bytes,'base64'), x=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
    const file=out+'/'+(black?'black':'white')+'-'+speed+'.f32'
    writeFileSync(file,raw)
    const meter=spawnSync('ffmpeg',['-nostats','-hide_banner','-f','f32le','-ar',String(rate),'-ac','1','-i',file,
      '-af','ebur128=framelog=verbose','-f','null','-'],{encoding:'utf8'}).stderr
    const read=(name:string)=>Number(meter.match(new RegExp(name+':\\s+(-?[\\d.]+)','g'))!.at(-1)!.split(':')[1])
    const row={black,speed,seconds,lufs:read('I'),range:read('LRA'),...analyse(x)}
    console.log(JSON.stringify(row))
    rows.push(row)
  }
  writeFileSync(out+'/rows.json',JSON.stringify(rows))
  // Open sea stays calm, and nothing that sounds like a stroke or comes round again.
  const lufs=(speed:number)=>rows.find(r=>r.speed===speed)!.lufs as number
  assert.ok(lufs(0)<lufs(11)&&lufs(11)<lufs(22),'it grows with speed')
  assert.ok(lufs(44)-lufs(22)<2.5,'open sea stays calm')
  for(const row of rows) assert.ok((row.strokes as number)<3&&(row.repeat as number)<.45,'something comes round again '+JSON.stringify(row))
})
