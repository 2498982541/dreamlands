import type { FrameId,Vec3 } from '../../../src/core/frames.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Simulation, dt } from '../../../src/travel/simulation.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { ways } from '../../../src/ui/guide.ts'
import { places } from '../../../src/ui/world.ts'
import type { visits } from '../../../src/travel/visits.ts'
import onward from '../../../content/ui/route-hints.json'
import { prepare } from '../routes/live.ts'

function check(value:unknown,reason:string) {
  if(!value) throw Error(reason)
}

export async function run() {
  const {game,state,ui,viewpoint,events}=window.dreamlands
  const {input,guide,book}=ui!
  const {world}=game!.sim
  const {settings}=state
  settings.narration.automatic=false
  const hint=document.querySelector<HTMLElement>('#hint')!
  const buttons=Array.from({length:16},()=>({pressed:false}))
  const axes=[0,0,0,0]
  Object.defineProperty(navigator,'getGamepads',{value:()=>[{mapping:'standard',buttons,axes}],configurable:true})
  function button(i:number) {
    buttons[i].pressed=true
    input.poll()
    buttons[i].pressed=false
    input.poll()
  }
  function key(code:string,shiftKey=false) {
    for(const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type,{code,shiftKey}))
  }
  let sim=game!.sim
  function draw() {
    const p=game!.player!(viewpoint())
    p.position=sim.position.toArray()
    p.frame=sim.frame
    ui!.frame(p)
    // The way onward from a place shares the line and yields to every prompt: the prompts are what is checked.
    const text=hint.textContent!
    return Object.values(onward).some(lines=>lines.includes(text)) ? '' : text
  }
  function step(n=1) {
    for(let i=0;i<n;i++) {
      const c=input.read(sim)
      guide.step(sim,c)
      sim.step(c)
    }
  }
  function fresh(p:Vec3,frame:FrameId='surface') {
    const contact=new Contact(world.contact.terrain,world.contact.solids)
    sim=new Simulation({...world,contact,visit:undefined},settings,frame,p)
    ui!.connect(sim)
    input.clear()
    for(const k in book.lessons) delete book.lessons[k]
  }
  async function load(p:Vec3,frame:FrameId='surface') {
    game!.sim.position.set(...p)
    game!.sim.frame=frame
    await prepare()
  }
  function prompt(key:string) {
    const text=draw()
    check(text.startsWith(key+' '),sim.position.toArray()+' '+sim.authority+' '+sim.mode+' '+sim.interaction()?.kind+' expected '+key+' got '+text)
    check(hint.scrollWidth<=innerWidth && hint.offsetHeight<innerHeight*.06,'overflow '+text)
  }
  function shift(pad:boolean) {
    if(pad) button(4)
    else key('KeyZ')
  }
  function act(pad:boolean) {
    if(pad) button(2)
    else key('KeyF')
    step()
  }

  for(const [place,[line]] of Object.entries(ways)) check(line.length<=26,place+' long way')
  check(!sim.interaction(),'Gate needs a key')
  settings.language='en'
  sim.time=2
  check(draw().includes('W A S D') && draw().includes('Mouse'),'missing first lesson')
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  step()
  input.clear()
  check(!draw().includes('W A S D') && draw().includes('Mouse'),'taught movement again')
  sim.time=11
  check(draw().includes('Shift'),'missing run lesson')
  sim.time=20
  check(draw().includes('Space'),'missing jump lesson')
  key('Space')
  const jump=input.read(sim)
  check(jump.jump&&!jump.depart,'Space did not jump')
  guide.step(sim,jump)
  check(!draw(),'repeated jump')
  jump.consume()
  button(0)
  check(input.read(sim).jump,'A did not jump')
  input.clear()
  button(12)
  check(settings.travel.free,'D-pad up')
  for(const code of ['Space','KeyC','KeyE','KeyQ']) {
    window.dispatchEvent(new KeyboardEvent('keydown',{code}))
    const c=input.read(sim)
    check(c.rise===(code==='Space'||code==='KeyE'?1:-1) && !c.jump && !c.depart,code+' vertical motion')
    input.clear()
  }
  for(const [n,rise] of [[0,1],[1,-1]]) {
    buttons[n].pressed=true
    input.poll()
    check(input.read(sim).rise===rise,'vertical pad motion')
    buttons[n].pressed=false
    input.poll()
  }
  button(12)
  axes[1]=-1
  button(10)
  check(input.read(sim).sprint,'left stick run')
  axes[1]=0
  input.poll()
  let transfers=0,passages=0
  for(const v of game!.sim.vehicles) {
    const berth=docks.get(v.home)
    const ship=v.mode==='aboard'
    const point=ship?(berth?.home.shore??[v.position.x,2,v.position.z]):v.station.toArray()
    await load(point)
    for(const pad of [false,true]) {
      settings.language=pad?'zh':'en'
      fresh(point)
      if(!ship) sim.position.y=sim.world.contact.support('surface',sim.position)
      const p=sim.position.clone()
      sim.position.y+=10
      shift(pad)
      check(!/^[FX] /.test(draw()),'out of reach '+v.id)
      act(pad)
      check(!sim.vehicle && !sim.journey,'accepted far '+v.id)
      fresh(p.toArray())
      shift(!pad)
      prompt(pad?'F':'X')
      shift(pad)
      prompt(pad?'X':'F')
      act(pad)
      check(sim.vehicle?.id===v.id && sim.authority==='boarding','wrong vehicle '+v.id)
      check(!/^[FX] /.test(draw()),'prompt during transfer '+v.id)
      step(54)
      check(sim.mode===v.mode,'failed transfer '+v.id)
      prompt(pad?'X':'F')
      act(pad)
      if(v.home==='kadath'||v.home==='sunken-city') {
        check(sim.journey?.route.from.site===v.home,'missed special entry '+v.id)
        sim.dispose()
      } else {
        step(54)
        check(!sim.vehicle && sim.mode==='walk','failed to leave '+v.id)
      }
      transfers++
    }
  }

  for(const r of world.routes) {
    if(r.id==='threshold') continue
    for(const reverse of r.reversible?[false,true]:[false]) {
      const p=reverse?r.segments.at(-1)!.exit.position:r.segments[0].entry.position
      const frame=reverse?r.to.frame:r.from.frame
      await load(p,frame)
      for(const pad of [false,true]) {
        fresh(p,frame)
        settings.language=pad?'zh':'en'
        sim.position.y+=10
        shift(pad)
        check(!/^[FX] /.test(draw()),'out of reach '+r.id)
        act(pad)
        check(!sim.journey,'accepted far '+r.id)
        fresh(p,frame)
        if(r.mode==='aboard') {
          const ship=sim.vehicles.find(v=>v.mode==='aboard'&&v.home===r.from.site)!
          if(reverse) {
            ship.position.copy(sim.position).y-=ship.seat
            ship.position.z-=gangway(ship.kind).offset
            sim.position.z=ship.position.z
          } else {
            sim.vehicle=ship
            sim.mode='aboard'
            sim.position.copy(ship.position).y+=ship.seat
            if(pad) button(3)
            else key('KeyH')
            step()
            check(input.choice?.id===r.to.site,'missing course '+r.id)
          }
        }
        if(r.mode==='dive'&&!reverse) {
          sim.vehicle=sim.vehicles.find(v=>v.home==='sunken-city')!
          sim.mode='aboard'
        }
        if(r.mode==='flying'||r.id==='leap') {
          sim.vehicle=sim.vehicles.find(v=>v.home==='kadath')!
          sim.vehicle.frame=frame
          sim.vehicle.position.copy(sim.position).y-=sim.vehicle.seat
          sim.mode='flying'
        }
        shift(pad)
        if(input.choice) check(draw().includes((pad?'X':'F')+' '),'missing cast off '+r.id)
        else prompt(pad?'X':'F')
        if(pad) button(0)
        else key('Space')
        const control=input.read(sim)
        check(!control.act&&!control.depart,'jump started '+r.id)
        control.consume()
        act(pad)
        check(sim.journey?.route.id===r.id && sim.journey.reverse===reverse,r.id+' direction '+reverse)
        sim.dispose()
        passages++
      }
    }
  }
  const dock=docks.get('celephais')!
  await load(dock.home.shore)
  settings.language='en'
  fresh(dock.home.shore)
  shift(false)
  settings.hints=false
  check(!draw(),'disabled hints')
  settings.hints=true
  check(!guide.text(sim,true),'prompt with narration')
  for(let i=0;i<2;i++) {
    prompt('F')
    sim.position.y+=10
    draw()
    sim.position.y-=10
  }
  check(!draw().startsWith('F '),'taught a third time')
  sim.time=3.99
  check(!draw().startsWith('F '),'early reminder')
  sim.time=4
  prompt('F')
  key('KeyF')
  step(55)
  state.visited.add('rinar')
  const ports=sim.destinations(state.visited)
  const known=(id:string)=>!!places.get(id)!.scene || state.visited.has(id)
  for(const [i,p] of ports.entries()) {
    check(Number.isFinite(p.seconds)&&p.seconds>0,p.id+' time')
    if(i<2) continue
    const prev=ports[i-1]
    check(known(prev.id)===known(p.id)?prev.distance<=p.distance:known(prev.id),'harbour order '+p.id)
  }
  key('KeyH')
  step()
  check(draw().includes('Serannian') && draw().includes('min') && !sim.journey,'blind sky course')
  key('KeyH')
  step()
  const first=ports[1]
  check(input.choice?.id===first.id&&!sim.harbour,'blind harbour order')
  key('KeyH',true)
  step()
  check(input.choice?.id==='serannian','Shift+H')
  key('KeyH')
  step(120)
  check(!sim.harbour,'early sailing')
  step()
  check(sim.harbour===first.id,'two seconds without order')
  const message=draw()
  sim.time+=6
  check(!draw().includes(message) && !!message,'permanent destination')
  key('KeyH')
  step()
  check(draw()===message,'lost destination')
  sim.harbour=''
  key('KeyH')
  step()
  key('KeyH')
  key('Enter')
  step()
  check(sim.harbour===first.id,'Enter course')
  state.visited.add('inganok')
  draw()
  key('KeyM')
  check(document.querySelector('.me svg')!.getAttribute('style')!.includes('rotate') &&
    document.querySelector('.bearing')!.textContent!.includes('Celephaïs'),'position or bearing')
  check(document.querySelector('[data-vehicle="ulthar/mounted"]')&&
    document.querySelector('[data-vehicle="dylath-leen/aboard"]'),'missing carriers')
  document.querySelector<HTMLButtonElement>('[data-ports]')!.click()
  const panel=document.querySelector('aside')!
  check(panel.querySelectorAll('[data-course]').length===ports.length,'chart list')
  check(panel.scrollHeight<=panel.clientHeight && panel.scrollWidth<=panel.clientWidth,'chart courses overflow')
  check(document.querySelector('.atlas')!.getBoundingClientRect().right<=panel.getBoundingClientRect().left,'harbours cover map')
  key('Escape')
  const pin=document.querySelector<HTMLButtonElement>('[data-place=inganok]')!
  pin.click()
  check(document.activeElement?.getAttribute('data-course')==='inganok','no chart course')
  key('Enter')
  step()
  check(sim.harbour==='inganok' && ui!.playing,'wrong chart course')
  sim.dispose()
  let returns=0,arrivals=0
  events.on('event',e=>{if(e.site==='ulthar'&&e.name==='return') returns++})
  events.on('visit',e=>{if(e.place==='ulthar') arrivals++})
  const visit=game!.sim.world.visit!,p=game!.sim.position.set(...world.find('ulthar'))
  visit('surface',p)
  const name=document.querySelector('#arrival')!
  name.innerHTML=''
  // Away is 600 m past the edge of the town.
  const edge=(visit as ReturnType<typeof visits>).areas.find(a=>a.id==='ulthar')!.reach+600
  function away(distance:number,ticks:number) {
    p.x+=distance
    for(let i=0;i<ticks;i++) visit('surface',p)
    p.x-=distance
  }
  const twoMinutes=Math.ceil(120/dt)
  away(edge+1,twoMinutes-1)
  away(edge-1,1)
  away(edge+1,twoMinutes-1)
  visit('surface',p)
  check(returns===0 && !name.textContent,'early return')
  for(let i=1;i<=2;i++) {
    away(edge+1,twoMinutes)
    away(edge-1,30)
    visit('surface',p)
    check(returns===i && name.textContent==='Ulthar' && arrivals===1 && !ui!.audio.narration.current,'name on return')
  }
  // A message of the road goes with its place, however the place is left.
  fresh(world.find('nir'))
  draw()
  book.ways.length=0
  guide.leave('ulthar')
  check(ways.ulthar.includes(draw() as never),'no road message on leaving')
  sim.position.x+=500
  check(!draw(),'road message carried away')
  guide.visit('serannian')
  check(ways.serannian.includes(draw() as never),'no road message on arrival')
  guide.leave('serannian')
  check(!draw(),'road message outlived its place')
  sim.dispose()
  return {transfers,passages,returns,ports:ports.length}
}
