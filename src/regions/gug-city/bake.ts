import { Matrix4 } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, embers, inputs as common, pose, Relief, scree, skyline, solid, tau } from '../pnath/relief.ts'
import { avenue, pits, radius, streets } from './avenue.ts'
import { crag } from '../pnath/crag.ts'
import { collision, drum, entrance, upper } from './masonry.ts'

export const inputs=[...common,'src/regions/gug-city/{avenue,masonry}.ts']
const {sin,cos}=Math

function cemetery(ctx:BakeContext,body:Body) {
  const rng=random('aisles in the cemetery')
  const slabs:Matrix4[][]=[[],[],[],[]], chips:Matrix4[]=[]
  for(let i=0;i<25;i++) for(let j=-15;j<=15;j++){
    const x=j*9.4+rng()*5-2.5,z=i*10.5+26+4*rng()
    if(!j || Math.abs(z-146)<8 || Math.abs(z-240)<7 || rng()<.22 || pits.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+4)) continue
    const form=Math.floor(4*rng()),w=1+rng()*1.1,h=4+20*rng()**2,d=w*.67
    const yaw=(rng()-.5)*.67
    slabs[form].push(pose(x,0,z,yaw,w,h/10,d))
    solid(body,0,-.45,0,2.1*w,h,1.62*d,at(x,0,z,yaw))
    if(rng()<.46) chips.push(pose(x+w*.82,0,z+d*.87,yaw,rng()*1.39+.63))
  }
  for(const [i,list] of slabs.entries()){
    const s=new Relief()
    // Hewn once and weathered since: a head knocked askew, a shoulder gone.
    crag({seed:'monolith '+i,r:1.28,low:-.9,high:10,top:.62-.06*i,sheer:2.4,beds:6+i,sides:4+i%2,flat:.92,lean:[.013*sin(i*2.1),.008]}).build(s,28)
    s.grid(9,3,(u,v)=>{ const a=u*tau,r=(1-v)*(.80-.07*i); return [r*sin(a)+.142*sin(i*2.1),9.96+.12*v*(1+.4*sin(a+i)),r*cos(a)*.9+.087] },.9)
    s.instances(ctx,i?'grave-basalt-'+i:'lichened-slabs',list,1,128)
  }
  scree(ctx,chips)
}

function sleeper(ctx:BakeContext) {
  const hide=new Relief(),claws=new Relief(),rng=random('the hand at the door')
  const hand=at(31,1.82,-62.65,-Math.PI*.5)
  const f=(x:number,y:number,z:number)=>hand(x*1.52,y*1.51,18.95+(z-18.35)*1.71)
  hide.bulb(.6,.57,15.3,1.01,.75,2.7,17,.16,f)
  hide.bulb(.08,.27,18.71,.53,.32,.86,18,.38,f)
  hide.tube([f(.4,.61,14.2),f(-.1,.43,16),f(0,.34,18.4)],[1.13,.87,.56],14,.22)
  for(let i=0;i<77;i++){
    const x=rng()-.5,z=16.4+rng()*2.45,y=.49+.23*(18.92-z)-x*x*.53
    hide.tube([f(x,y,z-.35),f(x+.08,y+.037,z-.12),f(x+.06,y-.085,z+.13)],[.112,.082,.013],5,.21)
  }
  for(let i=-2;i<=2;i++){
    const x=i*.23,z=19.4-.123*Math.abs(i)+(i===1?.11:0)
    hide.tube([f(x*.68,.32,18.62),f(x,.29,z-.12),f(x*1.18,.17,z),f(x*1.43,.03,z+.24)],
      [.27,.25,.22,.161],9,.63)
    hide.bulb(x,.31,z-.16,.155,.157,.16,10,.65,f)
    // The nails hang clear of the sill and turn back under the hand.
    claws.tube([f(x*1.41,.07,z+.16),f(x*1.5,-.07,z+.34),f(x*1.58,-.33,z+.41),
      f(x*1.6,-.58,z+.37),f(x*1.65,-.86+.086*Math.abs(i),z+.13)],[.16,.18,.127,.092,.021],9,.96)
  }
  hide.emit(ctx,'black-fur')
  claws.emit(ctx,'claws')
}

function pavement(ctx:BakeContext) {
  const s=new Relief(),rng=random('hewn black street')
  for(let j=0;j<5;j++) for(let i=0;i<4;i++)
    s.block((i-1.5)*6,-.62,(j-2)*4.8,5.96,.66+rng()*.038,4.76,.09,.27+.27*rng())
  const bed=new Relief()
  bed.grid(5,5,(u,v)=>[114*u,.014,-114*v],.29)
  const foundation=[]
  for(let j=0;j<10;j++) for(let i=-2;i<3;i++)foundation.push(pose(114*i+(j>=6?40:0),0,329-114*j))
  bed.instances(ctx,'ground-basalt',foundation,1,450)
  const list=[]
  for(let j=-32;j<=13;j++) for(let i=-7;i<=9;i++) {
    const z=j*24,x=Math.round(avenue(z)/24)*24+i*24
    list.push(pose(x,0,z,Math.PI*Math.round(rng())))
  }
  s.instances(ctx,'floor-flag',list,1,72)
}

export const bake:Bake=async ctx=>{
  const body=new Body(),horizon=new Relief(),rng=random('stone without limit')
  for(const [i,r] of radius.entries()){
    const group=streets.filter(t=>t.form===i)
    const bases=group.map(t=>pose(t.x,0,t.z,t.yaw))
    const low=new Relief(),head=new Relief(),trunk=new Relief()
    entrance(low,r,false)
    low.instances(ctx,i?'arch-basalt-'+i:'round-towers',bases,1,112)
    drum(head,r,17,i)
    head.instances(ctx,'blind-arcade-'+i,bases,1,112)
    upper(trunk,r,360)
    trunk.instances(ctx,'storeys-'+i,group.map(t=>pose(t.x,37,t.z,t.yaw,1,.91+rng()*.91,1)),3,210)
    for(const t of group) collision(body,t.x,t.z,r,t.yaw)
  }
  cemetery(ctx,body)
  sleeper(ctx)
  pavement(ctx)
  embers(ctx,pits.map(([x,z,r])=>[x,0,z,r]))
  ctx.collider('masonry',body.geometry())
  for(const t of streets.slice(0,18)){
    const f=at(t.x,0,t.z,t.yaw)
    horizon.turn([[-4,16],[89,15]],9,.74,f)
  }
  skyline(ctx,horizon)
}
