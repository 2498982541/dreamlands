import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { bakeFonts, fontInputs, fonts } from './fonts.ts'
import { stems, themes, type Clip, type Cut } from '../../../src/audio/types.ts'
import type { PassageSource, Recording } from '../../../src/core/passages.ts'
import regions from '../../../content/music/regions.json' with {type:'json'}

const out='build/assets/audio'
const manifest=out+'/manifest.json'
const hash=(paths:string[])=>{
  const digest=createHash('sha256').update(process.version)
  for (const p of paths) digest.update(p).update(readFileSync(p))
  return digest.digest('hex')
}
const sounds=[...new Set(Object.values(regions).flatMap(r=>r.sounds))].sort()
const cues: Record<string,Recording>=JSON.parse(readFileSync('build/narration/cues.json','utf8'))
const sources: PassageSource[]=JSON.parse(readFileSync('content/passages.json','utf8'))
const clips:Clip[]=[]
const paths:string[]=[]
function clip(path:string, origin:string, regions:string[]) {
  const file='build/'+path+'.opus'
  paths.push(file)
  const data=readFileSync(file)
  const end=Number(data.readBigUInt64LE(data.lastIndexOf('OggS')+6))
  const seconds=(end-data.readUInt16LE(data.indexOf('OpusHead')+10))/48000
  clips.push({audio:path+'.opus',seconds,bytes:data.length,origin,regions})
  return {seconds,audio:path+'.opus'}
}
const passages=sources.map(p=>{
  const recording=clip('narration/'+p.id,'Kokoro-82M v1.0 Apache-2.0 · content/voices.json · '+p.tone,[p.owner])
  const {seconds,cues:times}=cues[p.id]
  if(times.length!==p.lines.length||
    times.some((n,i)=>n<0||n>=Math.min(seconds,recording.seconds)||i>0&&n<=times[i-1])) throw Error('Bad recording '+p.id)
  return {...p,...recording,cues:times}
})
const entries=Object.entries(regions)
const rows=(name:string)=>readFileSync('content/ambience/'+name+'.txt','utf8').trim().split('\n').filter(l=>l[0]!=='#')
const lent=(row:string)=>row.includes('play ')?' · FluidR3 GM (MIT)':''
const layers=new Map(rows('places').map(row=>[row.split(' ')[0],row]))
for(const theme of Object.keys(themes)) for(const stem of stems) {
  clip('music/'+theme+'/'+stem,'Original score · FluidR3 GM (MIT)',entries.filter(([,r])=>r.theme===theme).map(([id])=>id))
}
for(const sound of sounds)
  clip('ambience/'+sound,'Original · content/ambience/field.py',entries.filter(([,r])=>r.sounds.includes(sound)).map(([id])=>id))
for(const [id] of entries) clip('ambience/places/'+id,'Original · content/ambience/places.txt'+lent(layers.get(id)!),[id])
const scenes:Record<string,Cut>={}
for(const row of rows('scenes')) {
  const [kind,places,plan]=row.split('|').map(s=>s.trim()), [form,...n]=plan.split(' ')
  const {seconds}=clip('ambience/scenes/'+kind,'Original · content/ambience/scenes.txt'+lent(row),
    places==='*'?Object.keys(regions):places.split(' '))
  scenes[kind]=form==='loop'?{seconds,takes:1,vary:0,turn:false}:{seconds:+n[1],takes:+n[0],vary:+n[2],turn:n[3]==='turn'}
}

const key=hash([...globSync('tools/bake/audio/*.ts'),'src/audio/types.ts','content/music/regions.json','content/ambience/scenes.txt',
  'content/voices.json','content/passages.json','build/narration/cues.json','content/music/FluidR3-LICENSE.txt',
  'package.json',...paths,...fontInputs])
const outputs=[...clips.map(c=>c.audio),...fonts.flatMap(([id,name])=>[id+'.woff2',name+'-OFL.txt']),'FluidR3-LICENSE.txt']
if(existsSync(manifest)&&JSON.parse(readFileSync(manifest,'utf8')).key===key&&outputs.every(p=>existsSync(out+'/'+p))) {
  console.log('Audio unchanged',key)
} else {
  for(const path of outputs.filter(p=>p.endsWith('.opus'))) {
    mkdirSync(out+'/'+path.slice(0,path.lastIndexOf('/')),{recursive:true})
    copyFileSync('build/'+path,out+'/'+path)
  }
  copyFileSync('content/music/FluidR3-LICENSE.txt',out+'/FluidR3-LICENSE.txt')
  // Some masters contain a timestamp gap. Chromium plays the decoded packets consecutively.
  for(const p of passages) {
    const pcm=execFileSync('ffmpeg',['-loglevel','error','-i',out+'/'+p.audio,'-f','f32le','-'],{maxBuffer:16_000_000})
    p.seconds=pcm.length/4/48000
    clips.find(c=>c.audio===p.audio)!.seconds=p.seconds
    if(p.cues.at(-1)!>=p.seconds) throw Error('Cue past end '+p.id)
  }
  await bakeFonts(out)
  writeFileSync(manifest,JSON.stringify({key,passages,regions,scenes,clips,fonts,themes}))
  console.log(passages.length,'passages',clips.length,'clips',clips.reduce((n,c)=>n+c.bytes,0),'bytes')
}
