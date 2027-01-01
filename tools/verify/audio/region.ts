import { sound } from '../../../src/audio/index.ts'
import type { Player } from '../../../src/audio/types.ts'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { site as ulthar } from '../../../src/regions/ulthar/site.ts'
import { site as dylath } from '../../../src/regions/dylath-leen/site.ts'
import { site as drinen } from '../../../src/regions/drinen/site.ts'
import { site as inn } from '../../../src/regions/wayside-inn/site.ts'

const wait=(seconds:number)=>new Promise(done=>setTimeout(done,1000*seconds))

// The engine itself, on foot: Ulthar, the inn by the Skai, then Dylath-Leen.
export async function region() {
  performance.clearResourceTimings()
  const [x,y,z]=ulthar.origin
  const state=newGame('surface',{position:[x,y,z],forward:[0,0,-1],up:[0,1,0]})
  state.settings.controls={master:85,speech:100,music:75,ambience:80,speed:100,invert:false}
  const audio=await sound(new EventBus(),state,()=>{})
  const player:Player={frame:'surface',zone:'ground',position:[x,y,z],bright:1,nightfall:0,sites:[ulthar,drinen,dylath,inn],
    camera:{eye:[x,y,z],forward:[0,0,-1],up:[0,1,0],visibleShare:()=>0,requestSight(){},occluded:()=>false}}
  const played:{name:string;lengths:number[]}[]=[], play=audio.mix.play
  audio.mix.play=(name,buffers,start,fade)=>{
    played.push({name,lengths:buffers.map(b=>b.length)})
    return play(name,buffers,start,fade)
  }
  audio.unlock()
  async function stay([a,b,c]:readonly number[],seconds:number) {
    player.position=player.camera.eye=[a,b+2,c]
    for(let t=0;t<seconds;t+=.1) {
      audio.update(player,true)
      await wait(.1)
    }
    return played.map(p=>p.name)
  }
  const visits=[await stay(ulthar.origin,12),await stay(inn.origin,6),await stay(dylath.origin,14)]
  const files=performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname)
  audio.dispose()
  return {visits,lengths:played.map(p=>p.lengths),files:files.filter(f=>/music|places/.test(f))}
}
