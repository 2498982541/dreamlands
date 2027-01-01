import { localToFrame } from '../core/coordinates.ts'
import type { SaveState } from '../core/save.ts'
import type { Passage, Player } from './types.ts'

type Output = {
  ready(p:Passage):boolean
  clock():number
  start(p:Passage,offset:number):void
  stop(fade:number):void
  line(text:string):void
}

export function narrator(passages:Passage[], state:SaveState, output:Output) {
  const {heard,settings}=state
  const queue:Passage[]=[]
  const since=new Map<string,number>()
  const eligible=new Set<string>()
  // Sights that came up while another passage was read, and where the traveller stood.
  const missed=new Map<string,readonly [number,number,number]>()
  let active:Passage|undefined, requested:Passage|undefined, checking:Passage|undefined
  let manual=false, speaking=false, paused=false
  let last="", previous=-Infinity, gap=state.cooldown??0
  let started=0, offset=0, origin=0, fadeUntil=0
  let tick:number|undefined

  function observe(now:number, player:Player) {
    eligible.clear()
    if(now-previous>.75) since.clear()
    previous=now
    for(const passage of passages) {
      const {trigger:t,id,owner}=passage
      if(heard.has(id)) continue
      let matches=false, local=false, dwell=0
      if(t.on==='route') {
        matches=player.route?.id===owner.slice(6)&&player.route.fraction>=t.at
        local=matches
      } else {
        const site=player.sites.find(s=>s.frame===player.frame&&Object.hasOwn(s.owns,owner))
        if(site&&t.on==='enter') {
          const a=site.anchors[t.anchor]
          if(a) {
            const [x,y,z]=localToFrame(site,a.position), p=player.position
            const distance=Math.hypot(x-p[0],y-p[1],z-p[2])
            matches=distance<=t.radius
            local=distance<=Math.max(200,t.radius*2)
            dwell=1.5
          }
        }
        if(site&&t.on==='seen') {
          const reveal=site.views.find(v=>v.name===t.view)?.reveal
          matches=!!reveal&&player.camera.visibleShare(site.id,reveal.target)>=reveal.minShare
          local=matches
          dwell=2
        }
      }
      if(!matches) since.delete(id)
      else if(!since.has(id)) since.set(id,now)
      const held=matches&&now-since.get(id)!>=dwell
      if(held&&!queue.includes(passage)) queue.push(passage)
      // Such a sight is told when that passage ends, as long as the traveller has not gone far.
      if(held&&t.on==='seen'&&active&&active!==passage) missed.set(id,[...player.position])
      const from=missed.get(id)
      if(from) {
        if(Math.hypot(from[0]-player.position[0],from[1]-player.position[1],from[2]-player.position[2])>60) missed.delete(id)
        else eligible.add(id)
      }
      // Keep distant arrivals dormant. A reveal must earn its full dwell again after a turn.
      if(local&&(t.on!=='seen'||held)) eligible.add(id)
    }
  }

  function display(text:string) {
    if(last===text) return
    last=text
    output.line(text)
  }
  function elapsed(now:number) {
    return offset+(paused?0:(speaking?output.clock():now)-origin)
  }
  function refresh(now:number) {
    let text=''
    if(active&&settings.narration.text) {
      const time=elapsed(now)
      const i=active.cues.findLastIndex(t=>t<=time)
      if(i>=0) text=active.lines[i][settings.language]
    }
    display(text)
  }
  function audible() {
    const c=settings.controls
    return settings.narration.voice&&(!c||c.master*c.speech>0)
  }
  function present(now:number,hold:boolean) {
    const voice=audible()
    const freeze=hold||!voice&&!settings.narration.text
    if(hold) {
      since.clear()
      checking=undefined
    }
    if(active&&(paused!==freeze||speaking!==(voice&&!freeze))) {
      offset=elapsed(now)
      if(speaking) output.stop(0)
      speaking=false
      if(!freeze&&voice&&output.ready(active)) {
        output.start(active,offset)
        speaking=true
      }
      origin=speaking?output.clock():now
    }
    paused=freeze
    tick=now
    refresh(now)
  }
  function finish(now:number) {
    const extra=elapsed(now)-active!.seconds
    if(extra<0) return
    if(speaking) output.stop(0)
    if(!manual) {
      heard.add(active!.id)
      queue.splice(queue.indexOf(active!),1)
    }
    state.cooldown=gap=Math.max(0,20-extra)
    active=undefined
    speaking=false
    display('')
  }
  function update(now:number,player:Player,playing:boolean) {
    if(!paused&&gap&&tick!==undefined) state.cooldown=gap=Math.max(0,gap-(now-tick))
    tick=now
    if(active&&!paused) finish(now)
    if(playing) observe(now,player)
    else since.clear()
    const voice=audible()
    if(active) {
      if(!paused&&voice&&!speaking) present(now,false)
      refresh(now)
      return
    }
    if(paused||!voice&&!settings.narration.text) return
    const auto=playing&&settings.narration.automatic
    // A sight passes while a place stays: of those waiting, what is on the screen is told first.
    // A missed sight does not wait out the pause between passages.
    const waiting=auto?queue.filter(q=>eligible.has(q.id)&&(!gap||missed.has(q.id))):[]
    const p=requested??waiting.find(q=>q.trigger.on==='seen')??waiting[0]
    if(checking!==p) checking=undefined
    if(!p||voice&&!output.ready(p)||output.clock()<fadeUntil) return
    if(!requested&&p.trigger.on==='seen'&&!missed.has(p.id)) {
      // Decode can outlast the pose that earned the dwell. Ask for another GPU sample.
      const t=p.trigger
      const site=player.sites.find(s=>s.frame===player.frame&&Object.hasOwn(s.owns,p.owner))!
      const reveal=site.views.find(v=>v.name===t.view)!.reveal!
      if(!checking) { checking=p; player.camera.requestSight() }
      if(player.camera.visibleShare(site.id,reveal.target,true)<reveal.minShare) return
    }
    active=p
    missed.delete(p.id)
    manual=!!requested
    checking=requested=undefined
    started=now
    offset=0
    speaking=voice
    origin=voice?output.clock():now
    if(voice) output.start(p,0)
    refresh(now)
  }
  function replay(id:string) {
    if(!heard.has(id)) return
    requested=passages.find(p=>p.id===id)!
    if(!active) return
    if(speaking) {
      output.stop(.5)
      fadeUntil=output.clock()+.5
    }
    speaking=false
    active=undefined
    display('')
  }
  function failed(p:Passage) {
    if(requested===p) requested=undefined
    const i=queue.indexOf(p)
    if(i>=0) queue.splice(i,1)
    since.delete(p.id)
    missed.delete(p.id)
  }
  // Another scene altogether: what was being read or waiting to be read is let go.
  function reset() {
    if(speaking) output.stop(.5)
    speaking=false
    active=requested=checking=undefined
    queue.length=0
    for(const kept of [since,missed,eligible]) kept.clear()
    state.cooldown=gap=0
    display('')
  }
  return {update,replay,reset,refresh,present,failed,elapsed,get current(){return active},get started(){return started}}
}
