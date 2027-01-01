import { live } from '../_kit-middle/live.ts'

import { ember, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { lots, ribs } from './site.ts'

// Fires burn at the feet of the ribs, and the old carcass stands lit from below over a dark village.
const tallow:Ink=[1.6,.86,.32]
const lamps:Lamp[]=ribs.flatMap(({z,r},i)=>i%2 ? [] : [-1,1].map((k):Lamp=>
  ({at:[k*(r*.93-.6),1.05,z+3.1],as:'fire',ink:ember,foot:0,size:1.1,power:7,reach:23})))

export const attach=live([
  {kind:'woman-with-jar',action:'walk',path:[[-4.4,0,21],[-4.6,0,0],[-5,0,-15],[-3.7,0,4]]},
  // Side by side across the road. A pair by itself stands along it, one behind the other for whoever comes.
  {kind:'sailor',action:'talk',path:[[4.1,0,14.2]],yaw:1.4},
  {kind:'sailor',action:'talk',path:[[5.5,0,13.8]],yaw:-1.7},
  {kind:'cat-white',action:'watch',path:[[4,0,-10]]},
],async rt=>{
  const ribs=rt.root.getObjectByName('ribs-bone')!
  // A single contraction just before each low water.
  const dark=night(rt,{lamps,panes:awake(middle('andahad',lots),'andahad',{ink:tallow,share:.5,rooms:.4})})
  const off=rt.events.on('tick',({clock})=>{
    const t=Math.max(0,1-Math.abs(clock.hours%6-5.84)*9)
    ribs.scale.set(1-.052*t*t*(3-2*t),1+.041*t*t*(3-2*t),1)
  })
  return ()=>{off();dark()}
})
