import { createInterface, updateInterface } from '../../../src/ui/index.ts'
import { DreamClock } from '../../../src/core/clock.ts'
import { mapToFrame } from '../../../src/core/coordinates.ts'
import { EventBus } from '../../../src/core/events.ts'
import { fresh,load,newGame } from '../../../src/core/save.ts'
import { surface as map } from '../../../src/ui/geography.ts'
import { places } from '../../../src/ui/world.ts'
import type { Player } from '../../../src/audio/types.ts'

const pose={position:mapToFrame('surface',.513,.54,0),forward:[0,0,-1],up:[0,1,0]} as const
const state=load()??fresh(newGame('surface',pose))
const clock=new DreamClock(state.hours)
const events=new EventBus()
const ui=await createInterface(events,clock,state)
const player:Player={frame:'surface',zone:'ground',position:pose.position,bright:1,nightfall:0,sites:[],
  camera:{requestSight(){},eye:pose.position,forward:pose.forward,up:pose.up,visibleShare:()=>0,occluded:()=>false}}
function tick() {return updateInterface(ui,player)}
function move(u:number,v:number,layer:'surface'|'underworld'='surface') {
  player.frame=layer
  player.position=mapToFrame(layer,u,v,0)
  player.camera.eye=player.position
  tick()
}
function visit(id:string) {
  const l=places.get(id)!
  state.visited.add(id)
  events.emit('event',{site:id,name:'enter'})
  events.emit('visit',{place:id,first:true})
  move(l.u!,l.v!,l.layer as 'surface'|'underworld')
  player.sites=[]
}
function travel(stage:number) {
  if(stage===1) visit('celephais')
  if(stage===2) {
    for(const id of 'ulthar enchanted-wood thran hatheg-kla kled mt-aran yuth dylath-leen'.split(' ')) visit(id)
    move(.509,.609)
  }
  if(stage===3) {
    for(let i=0;i<32;i++) move(.19+i*.015,.675+.039*Math.cos(i*.31))
    for(const id of 'sarnath teloth ilek-vad baharna ngranek'.split(' ')) visit(id)
    move(.564,.773)
    move(.485,.637)
  }
  if(stage===4) {
    for(const id of 'gug-city koth zin ghoul-crag thok sarkomand-stair pnath ngranek-rubble fungus-forest'.split(' ')) visit(id)
    for(let i=0;i<24;i++) move(.224+i*.01,.202+.02*i,'underworld')
    move(.342,.40,'underworld')
  }
}
const stage={map,ui,state,clock,events,player,tick,visit,move,travel}
declare global {interface Window {stage:typeof stage}}
window.stage=stage
function draw() {
  tick()
  requestAnimationFrame(draw)
}
draw()
