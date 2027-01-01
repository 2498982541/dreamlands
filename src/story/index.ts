import type { startGame } from '../app/game.ts'
import type { DreamClock } from '../core/clock.ts'
import type { EventBus } from '../core/events.ts'
import { handover, newGame, save, toTitle, type SaveState } from '../core/save.ts'
import { Controls } from '../travel/simulation.ts'
import type { createInterface } from '../ui/index.ts'
import { card } from './card.ts'
import { chapters, type Chapter, type End } from './chapters.ts'
import { keep, progress, upcoming } from './progress.ts'
import { aim, stage } from './stage.ts'

const digits='〇一二三四五六七八九十'
const numeral=(n:number)=>n<=10 ? digits[n] : (n<20 ? '' : digits[Math.floor(n/10)])+'十'+(n%10 ? digits[n%10] : '')

function leaf(c:Chapter,language:'zh'|'en',shut?:boolean) {
  const i=language==='zh' ? 0 : 1, n=chapters.indexOf(c)+1
  return card(i ? 'Chapter '+n : '第'+numeral(n)+'章',c.title[i],c.line[i],shut)
}

// What the page should hold before the world is loaded: the dream under way, or a new one at the chapter's scene.
export function prologue(saved:SaveState|null) {
  const given=handover(), p=progress()
  const chapter=chapters.find(c=>c.id===p.current) ?? upcoming(p) ?? chapters[0]
  const anew=saved?.chapter!==chapter.id || !!given?.restart
  let state=saved!
  if(anew) {
    const {yaw}=aim(chapter)
    state=newGame(chapter.frame,{position:chapter.at,forward:[-Math.sin(yaw),0,-Math.cos(yaw)],up:[0,1,0]})
    state.hours=(chapter.day??0)*24+chapter.hour
    if(saved) Object.assign(state,{heard:saved.heard,settings:saved.settings,graphics:saved.graphics})
    state.settings.travel.free=false
  }
  if(given) {
    state.settings=given.settings
    state.graphics=given.graphics
  }
  return {state,chapter,cover:anew ? leaf(chapter,state.settings.language,true) : undefined}
}

type Game=Awaited<ReturnType<typeof startGame>>
type Interface=Awaited<ReturnType<typeof createInterface>>
export interface Story {
  next():void
  frame():void
  hint():string
  readonly busy:boolean
  readonly still:boolean
  readonly chapter:Chapter
}

// Seconds of play between what ends a chapter and the leaf over it.
const linger:Record<End['on'],number>={arrival:4,departure:6,board:1.5,metres:0,gone:2}

export function story(opening:ReturnType<typeof prologue>,game:Game,ui:Interface,state:SaveState,
  clock:DreamClock,events:EventBus,settled:()=>boolean):Story {
  const {sim}=game
  let {chapter,cover}=opening
  let phase:''|'cover'|'load'|'settle'|'ending'=cover ? 'cover' : ''
  let ticks=0, since=sim.time, last=sim.time, left:number|undefined

  function arm(on:End['on'],of?:string) {
    const end=chapter.end
    if(!phase && left===undefined && end?.on===on && (!('of' in end) || end.of===of)) left=linger[on]
  }
  const off=events.on('event',({site,name})=>{
    if(name==='arrival' || name==='departure') arm(name,site)
    if(name==='gone') arm('gone')
  })
  game.signal.addEventListener('abort',off)

  function next() {
    if(phase) return
    const p=progress(), following=chapters[chapters.indexOf(chapter)+1]
    if(!p.done.includes(chapter.id)) p.done.push(chapter.id)
    p.current=following?.id
    keep(p)
    left=undefined
    ui.input.clear()
    ui.audio.pause(true)
    const zh=state.settings.language==='zh'
    if(following) {
      chapter=following
      cover=leaf(chapter,state.settings.language)
      phase='cover'
    } else {
      cover=card('',zh ? '终' : 'The End',zh ? '你在波士顿的晨光里醒来。' : 'You wake in Boston, in the light of morning.')
      phase='ending'
    }
  }

  function frame() {
    if(phase==='ending') {
      if(cover!.seconds>6) toTitle()
    } else if(phase==='cover') {
      if(!cover!.shut) return
      ui.audio.pause(true)
      ui.audio.narration.reset()
      stage(sim,chapter)
      clock.hours=(chapter.day??0)*24+chapter.hour
      state.settings.travel.free=false
      state.visited.clear()
      state.scenes.clear()
      // What belongs to the chapters before is past; this chapter's own is told again.
      for(const c of chapters.slice(0,chapters.indexOf(chapter))) for(const id of c.narration) state.heard.add(id)
      for(const id of chapter.narration) state.heard.delete(id)
      game.reset()
      ticks=0
      phase='load'
    } else if(phase==='load') {
      if(settled()) phase='settle'
    } else if(phase==='settle') {
      // A few moments behind the leaf: feet on the ground, the camera behind, a passage under way.
      for(let i=0;i<6 && (ticks<90 || sim.authority==='waiting' || sim.authority==='boarding');i++,ticks++) {
        sim.step(new Controls())
        game.chase.step(sim,false)
      }
      if(ticks<90 || !settled() || cover!.seconds<5) return
      state.chapter=chapter.id
      state.hours=clock.hours
      game.reset()
      game.snapshot()
      save(state)
      ui.audio.pause(false)
      ui.input.clear()
      cover!.lift()
      cover=undefined
      phase=''
      since=last=sim.time
    } else {
      const end=chapter.end
      if(end?.on==='board' && sim.vehicle?.id===end.of && sim.authority==='player') arm('board',end.of)
      if(end?.on==='metres' && sim.journey?.route.id===end.of && sim.journey.distance>=end.at) arm('metres',end.of)
      if(left!==undefined) {
        left-=sim.time-last
        if(left<=0) next()
      }
      last=sim.time
    }
  }

  // The line of the chapter: from the start, and again after a while.
  function hint() {
    const t=sim.time-since
    if(phase || t>=18 && (t-18)%80<68) return ''
    const i=state.settings.language==='zh' ? 0 : 1, key=ui.input.gamepad ? 'RB' : 'N'
    return chapter.hint[i]+'<small>'+(i ? 'Press '+key+' when you have seen enough' : '看够了按 '+key+'，去下一章')+'</small>'
  }

  return {
    next,frame,hint,
    // Nothing is the player's between two chapters, and behind the leaf nothing moves by itself.
    get busy() { return !!phase },
    get still() { return phase==='load' || phase==='settle' },
    get chapter() { return chapter },
  }
}
