import { live,shade } from '../_kit-west/live.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'
import { random } from '../../core/random.ts'
import { pods } from './site.ts'

// Lanterns hang in the great tree, more of them the higher one looks, like fruit that ripens at dusk.
const fruit:readonly Ink[]=[[1.9,.86,.20],[1.9,.52,.13],[1.7,1.14,.42]]
const rng=random('lanterns of Ennon')
// Undersides of the baked boughs, sounded from below, and the length of the line that hangs there.
const boughs=[
  [9.5,63.4,-35.6,1.4],[10.8,60.2,-26.2,1.7],[23.9,59.2,-15.2,1.9],[7.1,50.3,19.7,2.1],[5.1,47.9,26.5,1.5],[-4.6,62.1,27.8,1.6],
  [-25.5,49.1,-16.4,1.5],[26.8,53.4,4,1.2],[-3.3,48,-19.5,1.5],[-14.2,55.6,-33.2,2.0],[31.3,54.3,-11.7,2.0],[-7.4,59.7,20.9,1.9],
  [-4.2,56.2,-32.7,1.2],[-24.7,58,-9.4,1.5],[-27.3,57,5.4,1.9],[-35.6,63.1,-6,1.7],[36.7,58.2,0,1.5],[13.9,33.1,-4.9,2.0],
  [-12.4,33.6,4.2,1.7],[23,47.8,-2.2,1.6],[-23.4,52,2.1,1.4],[-5.1,33.3,-11.4,1.5],[-14.1,65,29.4,1.2],[1.4,45.3,20.8,1.3],
  [-4,56.5,14.4,2.1],[-8.7,51.4,-27.4,1.3],[11.3,33.4,16.4,1.4],[-10.4,58.8,-18.7,1.3],[22.2,60.6,-37.6,1.4],[-0.8,41.9,14.6,1.3],
  [-32,52.4,-17.2,1.6],[-1.7,50.8,-27.8,1.4],[9.5,53.8,33.2,2.0],[13.5,53.7,23.5,1.6],[3.1,46.2,-19,1.6],[8.7,34.2,-14.3,1.9],
]
const lamps:Lamp[]=boughs.map(([x,y,z,line],i):Lamp=>
  ({at:[x,y-line,z],hung:y+.2,ink:fruit[i%3],size:2.6+1.3*rng(),power:2.2,reach:11,late:i%3===2?.4+.5*rng():0}))
for(const k of [-1,1]) lamps.push({at:[k*3.7,2.5,74],foot:.2,ink:fruit[0],power:2.4,reach:10,size:1.2},{at:[k*6,11.6,36],foot:8,ink:fruit[0],power:2.6,reach:12,size:1.2})

export const attach=live([
  {kind:'gull',action:'glide',count:19,path:[[38,79,55],[60,91,-19],[5,112,-61],[-69,76,11],[0,92,64]]},
  {kind:'merchant',action:'walk',path:[[-8,8,-27],[-8,8,31]]},
  {kind:'child',action:'stand',path:[[5,8,25]],yaw:1.6},
],async rt=>{ attachGarden(rt)
  const dark=night(rt,{lamps,panes:awake(west(pods,'hip'),'ennon',{ink:fruit[0],share:.9,rooms:.6})})
  const off=await shade(rt,'fall',ctx=>({...plain(ctx),
  vertex:`uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      p.y+=mod(round(p.y)+.09*uTime,37.)-round(p.y);
      p.x+=.74*sin(.14*uTime+.63*p.z);
      p.z+=.92*cos(.08*uTime+.4*p.x);
      p.y+=9.;
    }`,
  discard:'uniform float uTime;bool clipped(){return abs(mod(uTime/3600.,24.)-6.)>1.;}',
  surface:'vec3 surface(){return 1.18*vColour;}',
}))
  return ()=>{dark();off()} })
