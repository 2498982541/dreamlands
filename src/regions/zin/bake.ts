import type { Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { crag } from '../pnath/crag.ts'
import { at, Body, pose, Relief, scree, skyline, solid, type P } from '../pnath/relief.ts'
import { silt } from './site.ts'

export {inputs} from '../pnath/relief.ts'
const {sin,cos,PI}=Math

const mod=(i:number)=>(i%40+40)%40
export const bake:Bake=async ctx=>{
  const mouth=new Relief(),cliff=new Relief(),outline=new Relief(),body=new Body()
  const rng=random('they cannot tell one from the other')
  // Beds of limestone, each worn back by its own measure, with the joints running through them.
  const course=Array.from({length:40},()=>rng()-.5)
  const worn=(a:number,v:number)=>{
    const bed=Math.floor(8.7*Math.abs(a-PI/2)+.4*sin(v*21)),joint=Math.floor(v*13+.5*sin(a*3))
    return 1.7*course[mod((bed*3+joint))]+.9*course[mod((joint*7+bed))]+.55*sin(a*9+v*17)+.3*sin(a*23-v*31)
  }
  const cave=(u:number,v:number):P=>{
    const a=u*PI,r=(1-.74*v)*(17+worn(a,v))
    return [r*cos(a)+12*(cos(4*v)-1),r*1.44*sin(a)-2,-8-103*v+.8*cos(7*a)]
  }
  mouth.grid(96,64,cave,(_u,v)=>.25+.6*(1-v)**2)
  mouth.grid(110,40,(u,v)=>{
    const [x,y,z]=cave(1-u,0),a=(1-u)*PI,out=Math.min(1,v*9)
    const face=course[mod(Math.floor(u*31+4*sin(v*7)))]*7+course[mod(Math.floor(v*15+2*sin(u*9)))]*5+1.3*sin(u*51+9*v)
    return [x+86*v*cos(a),y+99*v*sin(a),z+out*(face*.8-14*v)]
  },.85)
  for(const side of [-1,1]) for(let j=0;j<22;j++){
    const u=side===1?0:1
    const edge=(v:number,w:number)=>{
      const [x,,z]=cave(u,v)
      return [x,-3+w*7,z] as const
    }
    body.quad(edge(j/22,0),edge(j/22,1),edge((j+1)/22,1),edge((j+1)/22,0))
  }
  const stacks:Matrix4[][]=[[],[],[]]
  for(const side of [-1,1]) for(let i=0;i<14;i++){
    const x=side*(31+i*11.8),z=-14-rng()*12
    stacks[i%3].push(pose(x,-4,z,rng()*6,1,1.13+rng()*.9,1.04))
    solid(body,x,-3,z,20,76,24)
    outline.rock(i+1,4,12,46,17,at(x*.31,0,z*.31))
  }
  for(const [i,list] of stacks.entries()) {
    const wall=new Relief()
    wall.unit=2
    crag({seed:'cliff of Zin '+i,r:14.5,low:-2,high:118,top:.55,sheer:1.7,beds:19,sides:6+i,flat:1,lean:[0,-.03]}).build(wall,34)
    wall.instances(ctx,'cliff-limestone-'+i,list,2)
  }
  const teeth=[]
  for(let k=0;k<44;k++){
    const u=.13+.74*rng(),[x,y,z]=cave(u,0)
    teeth.push(pose(x,y+1.02,z-.45,u*PI,.46+rng()*.84,2.1+5.2*rng(),.81))
  }
  cliff.turn([[-1,.03],[-.8,.10],[-.61,.20],[-.5,.19],[-.33,.33],[-.1,.52],[.07,.62],[.3,.95],[.72,1.25]],12,.86)
  cliff.instances(ctx,'flowstone',teeth)
  const talus=[]
  for(let i=0;i<137;i++){
    const x=(rng()>.5?1:-1)*(7+rng()*80),z=rng()*41-9
    talus.push(pose(x,silt(x,z)-.06,z,rng()*6,.72+rng()*3))
  }
  scree(ctx,talus)
  mouth.emit(ctx,'vault-limestone')
  ctx.collider('vault',body.geometry())
  for(const [i,[x,y,z]] of [[-2.7,1.9,-23],[2.89,1.66,-19],[-6.2,2.27,-28]].entries()){
    const eyes=new Relief()
    for(const side of [-1,1]) eyes.bulb(side*.148,0,0,.087,.047,.059,10)
    eyes.emit(ctx,'ghast-eyes-'+i,[x,y,z])
  }
  skyline(ctx,outline)
}
