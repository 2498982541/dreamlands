import { narrator } from '../../../src/audio/narration.ts'
import type { Player, Passage } from '../../../src/audio/types.ts'
import { newGame } from '../../../src/core/save.ts'
import { site } from '../../../src/regions/_fixture/site.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import coverage from '../../../content/coverage.json'

const point:Vec3=[0,0,0]
const pose={position:point,forward:[0,0,-1],up:[0,1,0]} as const
function expect(test:boolean,reason:string) {
  if(!test) throw Error(reason)
}
function arrival(p:Passage,position:Vec3) {
  const t=p.trigger
  return {...site,id:p.owner,owns:{[p.owner]:'centre'},origin:position,
    anchors:{...site.anchors,...t.on==='enter'?{[t.anchor]:{position:point}}:{}},
    views:t.on==='seen'?[{...site.views[0],name:t.view,reveal:{target:p.id,minShare:.05}}]:[]}
}

export async function arrivals(passages:Passage[]) {
  for(const ids of [...Object.values(coverage.scenes),...Object.values(coverage.regions)])
    expect(ids.length>0&&ids.every(id=>passages.some(p=>p.id===id)),ids.join(','))
  let time=0,share=0,spoken='',shown='',count=0,fade=0
  const player:Player={frame:'surface',zone:'ground',nightfall:0,bright:1,position:point,sites:[],
    camera:{...pose,requestSight(){},eye:point,occluded:()=>false,visibleShare:(site,target)=>site===player.sites[0].id&&target===player.sites[0].views[0].reveal!.target?share:0}}
  const output={
    ready:()=>true,clock:()=>time,
    start(p:Passage) {
      expect(spoken==='',p.id+' overlap')
      spoken=p.audio
      count++
    },
    stop(seconds:number){spoken='';fade=seconds},
    line(text:string){shown=text},
  }
  function run(n:ReturnType<typeof narrator>,now:number,playing=true) {
    time=now
    n.update(now,player,playing)
  }
  function hold(n:ReturnType<typeof narrator>,from:number,to:number) {
    for(let i=from;i<to;i+=.5) run(n,i)
    run(n,to)
  }
  const decode=new OfflineAudioContext(1,48000,48000)
  let frames=0,lines=0
  for(const p of passages) {
    const audio=await decode.decodeAudioData(await (await fetch('/audio/'+p.audio)).arrayBuffer())
    expect(Math.abs(audio.duration-p.seconds)<.001&&audio.getChannelData(0).some(v=>Math.abs(v)>.02),p.id+' audio '+audio.duration+' expected '+p.seconds)
    frames+=audio.length
    const t=p.trigger
    player.sites=[arrival(p,[500,0,0])]
    player.position=[500,0,0]
    for(const lang of ['zh','en'] as const) {
      const state=newGame('surface',pose), settings=state.settings
      settings.language=lang
      const n=narrator([p],state,output)
      const dwell=t.on==='seen'?2:t.on==='enter'?1.5:0
      share=.049
      player.position=point
      player.route=t.on==='route'?{id:p.owner.slice(6),fraction:t.at-.001}:undefined
      run(n,0)
      run(n,4)
      expect(!n.current,p.id+' outside trigger')
      player.position=[500,0,0]
      share=.05
      if(player.route) player.route.fraction+=.001
      n.update(5,player,false)
      expect(!n.current,p.id+' before unlock')
      run(n,6)
      if(dwell>0) {
        hold(n,6,6+dwell-.01)
        expect(!n.current,p.id+' early')
      }
      const begin=6+dwell
      run(n,begin)
      expect(n.current===p&&spoken===p.audio&&!state.heard.has(p.id),p.id+' playback')
      for(const [i,cue] of p.cues.entries()) {
        run(n,begin+cue+.001)
        expect(shown===p.lines[i][lang],p.id+' line '+i)
        lines++
      }
      const starts=count
      settings.language=lang==='zh'?'en':'zh'
      time=begin+p.seconds-.2
      n.refresh(time)
      expect(shown===p.lines.at(-1)![settings.language]&&count===starts&&spoken===p.audio,p.id+' changed recording')
      run(n,begin+p.seconds+.1)
      run(n,begin+p.seconds+25)
      expect(!n.current&&state.heard.has(p.id)&&count===starts&&shown==='',p.id+' once')
      settings.narration.automatic=false
      n.replay(p.id)
      run(n,begin+p.seconds+26)
      expect(count===starts+1&&spoken===p.audio,p.id+' replay')
      run(n,begin+p.seconds*2+27)
    }
  }

  const flight=passages.filter(p=>p.trigger.on==='enter').slice(0,5)
  const reveal=passages.find(p=>p.trigger.on==='seen')!
  const state=newGame('surface',pose)
  const schedule=narrator([...flight,reveal],state,output)
  const options=state.settings.narration
  player.position=point
  player.sites=[arrival(flight[0],point)]
  options.automatic=false
  run(schedule,0)
  hold(schedule,0,2)
  expect(!schedule.current,'automatic off')
  options.automatic=true
  options.voice=false
  options.text=false
  run(schedule,3)
  expect(state.heard.size===0,'both off')
  options.text=true
  run(schedule,4)
  run(schedule,5)
  expect(shown!==''&&schedule.current===flight[0],'text only')
  for(let i=1;i<5;i++){
    player.sites=[arrival(flight[i],point)]
    run(schedule,4+2*i)
    hold(schedule,4+2*i,5.5+2*i)
  }
  share=.06
  player.sites=[arrival(reveal,point)]
  run(schedule,14)
  hold(schedule,14,16)
  share=0
  const end=4+flight[0].seconds
  // The sight passed under another passage. One who has gone on does not hear of it.
  player.position=[70,0,0]
  run(schedule,end+21)
  expect(!schedule.current,'stale or turned away')
  player.position=point
  player.sites=[arrival(flight[4],point)]
  run(schedule,end+22)
  expect(schedule.current===flight[4],'lost queued arrival')
  const finish=end+22+flight[4].seconds
  player.sites=[arrival(reveal,point)]
  share=.06
  run(schedule,finish)
  hold(schedule,finish,finish+19.9)
  expect(!schedule.current,'cooldown')
  run(schedule,finish+20)
  expect(schedule.current===reveal,'reveal recheck')
  const test=newGame('surface',pose)
  spoken=''
  let fresh=false
  player.camera.visibleShare=(_site,_target,final)=>final&&!fresh?0:.1
  const check=narrator([reveal],test,output)
  run(check,0)
  run(check,3)
  expect(!check.current,'unobserved dwell')
  hold(check,3,5)
  expect(!check.current,'reveal before fresh sample')
  fresh=true
  run(check,5.1)
  expect(check.current===reveal,'missing confirmed reveal')
  run(check,6+reveal.seconds)
  expect(test.heard.has(reveal.id)&&test.cooldown!>18,'persist cooldown')
  const restored=narrator(flight,test,output)
  player.sites=[arrival(flight[0],point)]
  hold(restored,0,2)
  expect(!restored.current,'reload bypassed cooldown')
  const route=passages.find(p=>p.id==='sea-meets-sky')!
  test.settings.narration.voice=false
  test.cooldown=0
  const text=narrator([route,reveal],test,output)
  player.route={id:'celephais-serannian',fraction:.6}
  run(text,0)
  expect(text.current===route&&!shown&&!test.heard.has(route.id),'unseen text committed')
  run(text,1)
  text.present(1,true)
  run(text,7,false)
  expect(shown===route.lines[0].zh&&text.elapsed(7)===1,'paused cue changed')
  text.present(7,false)
  text.replay(reveal.id)
  run(text,7,false)
  expect(text.current===reveal,'chart replay waited')
  run(text,7+reveal.seconds)
  run(text,28+reveal.seconds)
  expect(text.current===route,'interrupted arrival lost')
  test.settings.narration.voice=true
  text.present(time,false)
  text.replay(reveal.id)
  const interruption=time
  run(text,interruption+.49,false)
  expect(fade===.5&&!text.current&&!spoken,'replay overlapped outgoing voice')
  run(text,interruption+.5,false)
  expect(text.current===reveal&&spoken===reveal.audio,'manual replay waited for cooldown')
  // One who is still near hears a missed sight as soon as the other passage ends.
  spoken=''
  player.route=undefined
  player.camera.visibleShare=()=>share
  const near=narrator([flight[0],reveal],newGame('surface',pose),output)
  player.sites=[arrival(flight[0],point)]
  share=0
  hold(near,0,2)
  player.sites=[arrival(reveal,point)]
  share=.06
  hold(near,3,5)
  share=0
  player.position=[50,0,0]
  run(near,flight[0].seconds+3)
  expect(near.current===reveal,'missed sight passed over')
  return {frames,lines,passages:passages.length,scenes:Object.keys(coverage.scenes).length,regions:Object.keys(coverage.regions).length}
}
