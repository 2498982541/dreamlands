import { DoubleSide } from 'three'
import { stableId } from '../../core/random.ts'
import type { Attach } from '../../core/site.ts'
import { attachLife } from '../../life/index.ts'
import { kindle, type Fire } from '../../render/extensions/fires.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { reach } from '../hatheg-kla/display.ts'
import { beside, every, struck } from '../../audio/scene.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { shade } from '../_kit-west/live.ts'
import { cross, drive, lane, pew, slope } from './plan.ts'

const gold=0xffad53
const fires:Fire[]=[
  {at:[-9.86,1.31,0],reach:9,ink:0xff8232,power:5,flicker:1},
  {at:[9.52,1.64,-.33],reach:4,ink:gold,power:1.5,flicker:.55},
  ...[-5.1,4.6].map((x):Fire=>({at:[x,3.16,0],reach:7,ink:gold,power:3,flicker:.45})),
  ...[-1,1].flatMap((s):Fire[]=>[
    {at:[cross+1.64*s,pew+1.79,19.91],reach:8,ink:gold,power:5.3,flicker:.58},
    {at:[s*2.96,3.18,5.91],reach:7.5,ink:gold,power:3.4,flicker:.58},
    {at:[s*3,drive(32)+2.54,32.82],reach:5,ink:gold,power:2.5,flicker:.32},
  ]),
  ...[27,48,59,77,96].map((x):Fire=>({at:[x,slope(x)+3.33,lane(x)+(x%2?-2.5:2.5)],reach:8,ink:gold,power:3.8,flicker:.5})),
]
export const attach:Attach=async rt=>{
  attachGarden(rt)
  reach(rt,{ivy:27,library:17,'carved-trim':35,'lead-glass':91,ancestors:26,pews:17,chancel:16,bench:48,crate:46,barrel:55,'harbour-lamps':96})
  const light=kindle(rt.gpu,rt.site,fires)
  const off=await Promise.all([
    // The passage belongs to the hills. Count only the stone and slate in the player's depth-tested view.
    shade(rt,'trevor-towers',ctx=>({...plain(ctx),side:DoubleSide,objectId:stableId('tanarian-hills/trevor-towers')+'u',
      surface:realmGLSL+'vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,vTone,vColour,1.);}'})),
    shade(rt,'candlelight',ctx=>({...plain(ctx),side:DoubleSide,
      surface:'uniform vec3 uDirect; vec3 surface(){return vColour*(2.5-2.12*min(1.,uDirect.r));}'})),
    smoke(rt,[[-5.86,15.76,-1.44],[5.86,15.08,-1.44]]),
    attachLife(rt,[
      {kind:'merchant',action:'sit',path:[[9.36,.54,.57]],yaw:1.57},
      {kind:'gardener',action:'stand',path:[[-4.86,drive(32),31.14]],yaw:1.88},
      {kind:'sailor',action:'talk',path:[[100,-27.86,-10]],yaw:1.65},
      {kind:'sailor',action:'stand',path:[[101.39,-27.86,-10.32]],yaw:-1.27},
      {kind:'gull',action:'glide',count:4,path:[[77,-2,-13],[98,-4,8],[130,-10,3],[108,-13,-25],[71,-6,-34]]},
    ]),
  ])
  // D and G of the village church on the hour, and the small bell at the gate.
  const bells=struck(rt,'body-bell',here=>[1,4/3].map((rate,i)=>
    ({...beside(here,[59,6]),beat:every(here.t,120,i*2.3-10),rate})).map(b=>({...b,gain:1.2*b.gain})))
  const gate=struck(rt,'body-chime',here=>{
    const {gain,pan}=beside(here,[2,32])
    return [{beat:every(here.t,19),gain:.18*gain,pan,rate:1.1225}]
  })
  return ()=>{light.put();bells();gate();off.forEach(stop=>stop())}
}
