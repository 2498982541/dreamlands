import type { Simulation } from '../travel/simulation.ts'
import { guidance } from './guide.ts'
import { shantakCall } from './call.ts'
import { headings, manual } from './manual.ts'
import { controls as bind } from '../app/controls.ts'
import { surface } from './geography.ts'
import { sheets } from './sheets.ts'
import './style.css'
import { sight } from './sight.ts'
import { tiers, type Choice } from '../core/quality.ts'
import { damaged, load, save, telling, tell, toTitle, type SaveState } from '../core/save.ts'
import type { Story } from '../story/index.ts'
import { chapterPage } from '../story/page.ts'
import { keep, progress } from '../story/progress.ts'
import type { Chapter } from '../story/chapters.ts'
import type { EventBus } from '../core/events.ts'
import type { DreamClock } from '../core/clock.ts'
import type { Player } from '../audio/types.ts'
import { sound } from '../audio/index.ts'
import { chart, placeName, prepare } from './chart.ts'
import { discovery } from './discovery.ts'
import { mapPoint, places, words, type Place } from './world.ts'
import { savedDreams } from './saves.ts'
import { routeHint } from './hints.ts'
import { star } from './marks.ts'

export async function createInterface(events:EventBus, clock:DreamClock, state:SaveState) {
  const root=document.querySelector<HTMLElement>('#dream')!
  const {settings}=state
  const returning=!!load()
  let started=false
  settings.hints??=true
  const controls=settings.controls??={master:85,speech:100,music:75,ambience:80,speed:100,invert:false}
  const tracker=discovery()
  const press=sheets(surface)
  const controller=new AbortController()
  const {signal}=controller
  root.innerHTML='<div id="morning"></div><div id="broken" hidden><span></span></div><div id="arrival"></div><div id="hint"></div><div id="line"></div><section id="menu" hidden></section>'
  const morning=root.querySelector<HTMLElement>('#morning')!
  const broken=root.querySelector<HTMLElement>('#broken')!
  const title=broken.querySelector('span')!
  const arrival=root.querySelector<HTMLElement>('#arrival')!
  const hint=root.querySelector<HTMLElement>('#hint')!
  const line=root.querySelector<HTMLElement>('#line')!
  const menu=root.querySelector<HTMLElement>('#menu')!
  line.hidden=true
  const audio=await sound(events,state,text=>{
    if(text) {
      line.textContent=text
      line.hidden=false
      line.getAnimations().forEach(a=>a.cancel())
      if(page==='play') line.animate([{opacity:0},{opacity:1}],420)
    } else if(!settings.narration.text||page!=='play') {
      line.textContent=''
      line.hidden=true
    } else {
      const fade=line.animate([{opacity:1},{opacity:0}],580)
      fade.onfinish=()=>{line.hidden=true}
    }
  })
  await press.ready
  let sim:Simulation|undefined
  let flyTo:((id:string)=>void)|undefined
  let story:Story|undefined
  let page:'controls'|'title'|'menu'|'chart'|'settings'|'play'|'saves'|'chapters'='title'
  let chaptersFrom:'title'|'menu'='title'
  let savesFrom:'title'|'settings'='title'
  let lastHint='',hintLeft=0,hintAt=0,within=''
  let atlas:ReturnType<typeof chart>|undefined
  let player:Player
  let place:Place|undefined,selected=0
  const seen=sight(()=>audio.update(player,page==='play'))
  const input=await bind(state,signal,()=>page==='play'&&broken.hidden===true,key,audio.unlock)
  const guide=guidance(settings,tracker.book,input,!telling)
  const call=shantakCall(tracker.book.ridden)
  function welcome() {
    arrival.innerHTML=placeName(place!,settings.language)
    arrival.getAnimations().forEach(a=>a.cancel())
    arrival.animate([{opacity:0},{opacity:1,offset:.17},{opacity:1,offset:.69},{opacity:0}],5400)
  }
  function name(id:string) {
    if(id==='bronze-gate') return
    place=places.get(id)!
    if(page==='play') welcome()
  }
  const off=events.on('visit',({place})=>{
    name(place)
    guide.visit(place)
  })
  const offTravel=events.on('event',({site,name:event})=>{
    if(event==='return') name(site)
    if(event==='enter') {
      within=site
      // A step out and back is the same visit: its hint is not begun again.
      if(!telling && site!==lastHint && routeHint(site,settings.language)) {
        lastHint=site
        hintLeft=9
      }
    }
    if(event==='leave') {
      within=''
      guide.leave(site)
      arrival.getAnimations().forEach(a=>a.cancel())
      place=undefined
    }
  })
  const labels=()=>({...words[settings.language],...headings[settings.language]})
  let t=labels()
  const items:readonly Item[]=telling
    ? ['resume','next','chapters','chart','dusk','fullMoon','dawn','unstick','controls','settings','quit']
    : ['resume','chart','dusk','fullMoon','dawn','wake','unstick','controls','settings','quit']
  const choices:Choice[]=['auto',...tiers]
  type Item='resume'|'next'|'chapters'|'chart'|'dusk'|'fullMoon'|'dawn'|'wake'|'unstick'|'controls'|'settings'|'quit'
  const all=['language','voice','text','automatic','hints','master','speech','music','ambience','quality','free','speed','invert','benchmark','saves','back'] as const
  type Option=typeof all[number]
  // The saved dreams belong to the ordinary game.
  const options=all.filter(o=>!telling || o!=='saves'&&o!=='benchmark')
  function value(option:Option) {
    switch(option) {
      case 'benchmark':case 'back':case 'saves':return ''
      case 'language':return t.lang
      case 'hints':return settings.hints?t.on:t.off
      case 'quality':return settings.quality==='auto' && state.graphics
        ? t.auto+' · '+t[state.graphics.tier] : t[settings.quality]
      case 'free':return settings.travel.free?t.on:t.off
      case 'invert':return controls.invert?t.on:t.off
      case 'voice':case 'text':case 'automatic':return settings.narration[option]?t.on:t.off
      default:return controls[option]+'%'
    }
  }
  function persist() {
    if(!started) return
    state.hours=clock.hours
    tracker.save()
    save(state)
  }
  function change(option:Option,dir:number) {
    switch(option) {
      case 'benchmark':
        persist()
        if (window.desktop) window.desktop.benchmark()
        else location.search='?benchmark'
        return
      case 'back':return show('menu')
      case 'saves':return openSaves('settings')
      case 'language':settings.language=settings.language==='en'?'zh':'en';break
      case 'hints':settings.hints=!settings.hints;break
      case 'quality':settings.quality=choices[(choices.indexOf(settings.quality)+dir+choices.length)%choices.length];break
      case 'free':settings.travel.free=!settings.travel.free;break
      case 'voice':case 'text':case 'automatic':settings.narration[option]=!settings.narration[option];break
      case 'invert':controls.invert=!controls.invert;break
      default:{
        const speed=option==='speed'
        controls[option]=Math.max(speed?20:0,Math.min(speed?200:100,controls[option]+dir*5))
      }
    }
    audio.apply()
    events.emit('event',{site:'ui',name:'settings'})
    show('settings',options.indexOf(option))
    persist()
  }
  function show(next:typeof page,focus=0) {
    input.clear()
    if(page==='title'&&next==='play'&&place) welcome()
    selected=focus
    atlas?.dispose()
    atlas=undefined
    page=next
    root.dataset.page=page
    input.syncPointer()
    if(page!=='play') seen.invalidate()
    audio.pause(page!=='play'&&page!=='chart')
    if(page!=='play') line.getAnimations().forEach(a=>a.finish())
    document.documentElement.lang=settings.language
    t=labels()
    document.title=t.title
    if(place) arrival.innerHTML=placeName(place,settings.language)
    menu.hidden=page==='play'||page==='chart'
    menu.replaceChildren()
    if(page==='play') { started=true; return }
    if(page==='chart') {
      atlas=chart(root,tracker.book,tracker.sheet,player,state,
        press,audio.library.passages,id=>{
          audio.narration.replay(id)
          audio.update(player,false)
        },port=>{
          show('play')
          if(port) input.course(port)
        },id=>{flyTo?.(id);show('play')},sim)
      return
    }
    menu.innerHTML='<header>'+star+'<h1>'+(page==='menu'||page==='title'?t.title:t[page])+'</h1></header>'
    if(page==='title') {
      menu.innerHTML+='<button data-action="resume">'+(returning?t.resume:t.begin)+'</button><button data-action="story">'+t.story+
        '</button><button data-action="saves">'+t.saves+'</button>'
      menu.querySelector<HTMLButtonElement>('[data-action=resume]')!.onclick=()=>show('play')
      menu.querySelector<HTMLButtonElement>('[data-action=story]')!.onclick=()=>openChapters('title')
      menu.querySelector<HTMLButtonElement>('[data-action=saves]')!.onclick=()=>openSaves('title')
      if(damaged) menu.innerHTML+='<small>'+(settings.language==='zh'
        ? '上次的记录已损坏，从头开始新的梦。' : 'The saved dream was damaged. A new one begins.')+'</small>'
      return
    }
    if(page==='saves') {
      savedDreams(menu,settings,()=>show('play'),closeSaves)
      return
    }
    if(page==='chapters') {
      chapterPage(menu,settings.language,pick)
      for(const [action,label,run] of [['back',t.back,closeChapters],['toTitle',t.toTitle,toTitle]] as const) {
        if(action==='toTitle' && !telling) continue
        const b=document.createElement('button')
        b.dataset.action=action
        b.textContent=label
        b.onclick=run
        menu.append(b)
      }
      menu.querySelector<HTMLButtonElement>('button.next,button:not(:disabled)')!.focus()
      return
    }
    if(page==='controls') {
      menu.innerHTML+=manual(settings.language,telling)+'<button data-action="back">'+t.back+'</button>'
      const back=menu.querySelector('button')!
      back.onclick=()=>show('menu',items.indexOf('controls'))
      back.focus()
      return
    }
    const isSettings=page==='settings'
    for(const item of isSettings?options:items) {
      const b=document.createElement('button')
      b.dataset.action=item
      b.innerHTML=item==='benchmark'?(settings.language==='zh'?'帧率测试':'Benchmark'):t[item]
      if(isSettings&&item!=='back'&&item!=='benchmark'&&item!=='saves') b.innerHTML+='<span><i></i>'+value(item as Option)+'<i></i></span>'
      b.onclick=e=>{
        if(isSettings) return change(item as Option,e.target===b.querySelector('i')?-1:1)
        switch(item) {
          case 'settings':case 'controls':case 'chart':return show(item as typeof page)
          case 'chapters':return openChapters('menu')
          case 'next':show('play');return story!.next()
          case 'unstick':sim?.unstick();break
          // The game notes where the traveller stands before the new hour is written.
          case 'dawn':case 'dusk':case 'fullMoon':clock.wait(item);events.emit('event',{site:'ui',name:'wait'});persist();break
          case 'wake':case 'quit':persist();events.emit('event',{site:'ui',name:item});break
        }
        show('play')
      }
      b.onfocus=()=>{selected=[...menu.querySelectorAll("button")].indexOf(b)}
      menu.append(b)
      if (item==='quality' && settings.quality==='auto' && state.graphics) {
        const {name,bytes}=state.graphics
        const card=document.createElement('small')
        const model=name.replace(/^NVIDIA GeForce /,'').replace(/ Laptop GPU$/,'')
        card.textContent=model+(bytes===undefined ? '' : bytes<2**31 ? ' · '+t.integrated : ' · '+Math.round(bytes/2**30)+' GB')
        menu.append(card)
      }
    }
    menu.querySelectorAll('button')[focus].focus()
    const advice=story ? story.chapter.hint[settings.language==='zh'?0:1]
      : settings.hints&&lastHint ? routeHint(lastHint,settings.language) : ''
    if(page==='menu'&&advice) {
      const note=document.createElement('p')
      note.className='route-hint'
      note.textContent=advice
      menu.append(note)
    }
  }
  function openChapters(from:typeof chaptersFrom) {
    chaptersFrom=from
    show('chapters')
  }
  function closeChapters() {
    show(chaptersFrom,chaptersFrom==='menu'?items.indexOf('chapters'):0)
  }
  // A finished chapter begins again, and so does any chosen from within the story. From the title the
  // one under way goes on where it was left.
  function pick(c:Chapter) {
    persist()
    const p=progress()
    keep({...p,current:c.id})
    tell({settings,graphics:state.graphics,restart:telling||p.done.includes(c.id)})
  }
  function openSaves(from:typeof savesFrom) {
    savesFrom=from
    events.emit('event',{site:'ui',name:'save'})
    persist()
    show('saves')
  }
  function closeSaves() {
    show(savesFrom,savesFrom==='settings'?options.indexOf('saves'):0)
  }
  function key(code:string,shift=false) {
    if(!player||story?.busy) return
    // The key onward works whatever has happened to the traveller.
    if(!broken.hidden) { if(code==='KeyN') story?.next(); return }
    if(atlas) atlas.key(code,shift)
    else if(page==='title'&&!['Tab','ArrowDown','ArrowUp'].includes(code)) {
      if((code==='Space'||code==='Enter')&&menu.contains(document.activeElement))
        (document.activeElement as HTMLButtonElement).click()
      else show('play')
    } else if(page==='saves'&&code==='Escape') closeSaves()
    else if(page==='chapters'&&code==='Escape') closeChapters()
    else if(code==='KeyN') {
      if(page==='play') story?.next()
    } else if(code==='KeyM'&&page!=='saves'&&page!=='chapters') show('chart')
    else if(code==='Escape') show(page==='menu'?'play':'menu')
    else if(page!=='play') {
      const buttons=[...menu.querySelectorAll('button')].filter(b=>!b.disabled)
      const active=buttons.indexOf(document.activeElement as HTMLButtonElement)
      if(code==='Tab'||code==='ArrowDown'||code==='ArrowUp')
        buttons[(Math.max(active,shift||code==='ArrowUp'?0:-1)+buttons.length+(shift||code==='ArrowUp'?-1:1))%buttons.length].focus()
      else if(code==='Enter'||code==='Space') buttons[Math.max(active,0)].click()
      else if(page==='settings'&&value(options[selected])&&(code==='ArrowRight'||code==='ArrowLeft'))
        change(options[selected],code==='ArrowRight'?1:-1)
    }
  }
  window.addEventListener('resize',()=>{previous=-1;atlas?.resize()},{signal})
  window.addEventListener('pagehide',persist,{signal})
  document.addEventListener('visibilitychange',()=>{
    seen.invalidate()
    input.clear()
    audio.pause(document.hidden||page!=='play'&&page!=='chart')
  },{signal})
  let daylight=false,idle=0,previous=-1,layer='',visited=-1,heard=-1,written=''
  function frame(p:Player,fade=0,progress?:number) {
    if(progress!==undefined) {
      if(broken.hidden) {
        input.clear()
        broken.hidden=false
        title.textContent='THE DREAM BREAKS'
      }
      const t=progress>=1 ? 0 : Math.max(0,Math.min(1,progress*3))
      broken.style.opacity=String(t*t*(3-2*t))
      title.style.scale=String(.98+.04*progress)
    } else if(!broken.hidden) broken.hidden=true
    if (fade || morning.style.opacity) {
      morning.style.background=fade<0 ? 'black' : 'white'
      morning.style.opacity=fade ? String(Math.abs(fade)) : ''
    }
    if(!player) {
      const resume=sessionStorage.getItem('dreamlands-play')
      sessionStorage.removeItem('dreamlands-play')
      show(resume||telling?'play':'title')
    }
    player=p
    if(daylight!==(p.bright>.6)) {
      daylight=!daylight
      root.dataset.light=daylight?'day':'night'
    }
    tracker.track(p.frame,p.zone,p.position,p.route?.id)
    const cell=tracker.cell
    if(!atlas&&(cell!==previous||tracker.sheet!==layer||visited!==state.visited.size||heard!==state.heard.size)) {
      visited=state.visited.size
      heard=state.heard.size
      layer=tracker.sheet
      previous=cell
      cancelIdleCallback(idle)
      idle=requestIdleCallback(()=>{
        if(!atlas) prepare(press,tracker.sheet,mapPoint(tracker.sheet,player.position),state)
      })
    }
    input.poll()
    if(atlas) root.toggleAttribute('data-gamepad',input.gamepad)
    if(page!=='title'&&!document.hidden) audio.update(p,page==='play'&&!story?.busy)
    if(sim && page==='play') {
      call(sim)
      // A prompt to board or mount speaks first; the way onward keeps its full time for after it.
      // The chapter's line gives way to a prompt to board or mount, but not to a lesson in the keys.
      const advice=story?.hint()
      const prompt=guide.text(sim,!line.hidden,!advice)
      const onward=!prompt&&settings.hints&&within===lastHint&&hintLeft>0
      if(onward) hintLeft-=sim.time-hintAt
      hintAt=sim.time
      const text=story ? story.busy ? '' : prompt||advice! : prompt||(onward?routeHint(lastHint,settings.language):'')
      if(text!==written) hint.innerHTML=written=text
    }
  }
  function dispose() {
    cancelIdleCallback(idle)
    off()
    offTravel()
    atlas?.dispose()
    press.dispose()
    controller.abort()
    seen.pass.dispose()
    audio.dispose()
    root.replaceChildren()
  }
  return {frame,dispose,audio,input,sight:seen,guide,book:tracker.book,
    connect(world:Simulation,fly?:(id:string)=>void){sim=world;flyTo=fly},narrate(s:Story){story=s},get started(){return started},get playing(){return page==='play'}}
}

export function updateInterface(ui:Awaited<ReturnType<typeof createInterface>>,player:Player) {
  ui.frame(player)
  return ui.playing
}
