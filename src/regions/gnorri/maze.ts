import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, pi, pose, repeat, show, skyline, Stone, type P, type Point, type Paint } from '../_kit-baharna/stone.ts'
import { arch, lamplight, sides } from '../ilek-vad/masonry.ts'
import { heart } from '../ilek-vad/plan.ts'
import { broken, weed } from './shafts.ts'
import { sink, span, turns, walks } from './plan.ts'

const rock=0x315961, nacre=0x76a58b, light:Paint=[0xe5ffc0,5], trim=0xb3c084
class Vaults extends Stone {
  fires:P[]=[]
  ways:[a:Point,b:Point,y:number][]=[]
  rng=random('Gnorri: drowned vaults')
}

function beacon(m:Vaults,x:number,y:number,z:number,size:number) {
  m.fires.push([x,y+40+1.36*size,z])
  const f=at(x,y,z)
  const land=(c:Paint,p:Point[])=>m.lathe(c,0,0,p.map(([y,r])=>[y*size,r*size]),6,f)
  land(rock,[[-.2,.72],[.13,.82],[.49,.46],[.63,.33],[.81,.54]])
  land(trim,[[.72,.56],[.94,.59],[.98,.44]])
  land(light,[[.97,.37],[1.36,.54],[1.73,.35],[1.99,.16]])
  land(nacre,[[1.81,.58],[2.06,.26],[2.49,.049]])
}

function gate(m:Vaults,x:number,z:number,h:number,r:number) {
  const y=h-6
  for(const s of sides) {
    const a=x+s*(r+1.43)
    m.lathe(rock,a,z,[[-39,3.45],[-29,2.46],[y-3,1.34],[y,1.75]],8)
    m.box(rock,a,y-.18,z,2.94,8,3.84)
    m.lathe(nacre,a,z,[[h,2.78],[h+1.23,2.07],[h+3,.47]],7)
    beacon(m,a,h+2.9,z,.89)
  }
  arch(m,at(x,0,z),r,y,6, h+1.81,3.86,rock,.5,12)
  m.box(nacre,x,h+1.7,z,2*r+.95,.32,4.47)
}

function line(m:Vaults,a:Point,b:Point,y:number,lamp:boolean) {
  m.ways.push([a,b,y])
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
  const f=at(a[0],y,a[1],Math.atan2(-dz,dx))
  const h=y+35
  m.box(rock,0,-h-3,0,2.28,h+3,3.72,f)
  m.box(nacre,d/2,-.67,0,d+.06,.73,4.34,f)
  m.box(rock,d/2,-1.35,0,d,.74,3.91,f)
  const r=d*.5-1.1
  arch(m,at(...f(d/2,-1.27,0),Math.atan2(-dz,dx)),r,-h*.58,h*.5,0,3.7,rock,0,8)
  for(const s of sides) {
    m.rod(nacre,f(0,.17,s*1.55),f(d,.17,s*1.55),.25,5)
    m.lathe(nacre,0,s*1.54,[[-h-2,1.17],[-h*.55,.68],[-.64,.4],[.36,.48]],6,f)
  }
  if(lamp) beacon(m,...f(0,.18,1.51),.83)
}

function deep(m:Vaults) {
  const [x,,z]=heart
  gate(m,x,z,-7,7.2)
  gate(m,x-23,z+31,-13,6)
  gate(m,x+24,z-29,-11,5.6)
  line(m,[-116,41],[-116,14],-7,true)
  // Eccentric spirals split and rejoin on different levels.
  for(const [x,z,yaw] of [[-116,78,-.9],[43,-71,2.1],[-153,-74,.5],[-23,58,-1.3]]) {
    const f=at(x,0,z,yaw)
    for(const k of [0,1,2]) {
      const r=17+15*k, count=8+k*6
      const h=-8-k*5-m.rng()*3
      let last:Point=[0,0]
      for(let i=0;i<=count;i++) {
        const a=i/count*pi*1.78+k*.92
        const radius=r+5*i/count
        const [u,,v]=f(radius*Math.cos(a),0,radius*.89*Math.sin(a))
        const p:Point=[u,v]
        if(i && i!==count-k*3) line(m,last,p,h,i%2===0)
        last=p
      }
    }
  }
  for(const [i,[x,y,z]] of walks.entries()) {
    const s=i%2?1:-1
    line(m,[x-14*s,z],[x,z],y,true)
    line(m,[x,z],[x,z+15*s],y,true)
    m.lathe(rock,x,z+15*s,[[-39,4],[y-4,2.2],[y+2,2.13],[y+3,1.81]],7)
    beacon(m,x,y+3,z+15*s,1.12)
  }
}

export function labyrinth(ctx:BakeContext) {
  const m=new Vaults(),floor=new Stone(),sky=new Stone()
  deep(m)
  const {rng}=m
  lamplight(ctx,m.fires,248,161,1.21)
  for(const [x,z] of [[-116,78],[-153,-74],[43,-71],[-23,58]]) {
    sky.lathe(rock,x,z,[[-35,35],[-16,32],[-14,11],[-8,5]],8)
  }
  // The isolated picture viewer has no streamed seabed or underwater horizon.
  const bed:P[]=[[-246,-35,-149],[-246,-35,159],[147,-35,159],[147,-35,-149]]
  floor.face(rock,bed)
  floor.band([rock,10],bed,bed.map(([x,,z])=>[x,.78,z]),false)
  const pier=new Stone()
  // Shafts of an older fold, given up before they carried anything.
  broken(pier,rock,[[0,3.6],[1.1,3.6],[1.5,2.7],[8,2.2],[8.3,2.5],[8.9,2.5],[9.2,2.1],[17,1.75],[23.5,1.6],[25,1.55]],rng,12,2.6)
  weed(pier,0,21.5,0,1.65,rng,6,5)
  const stacks=[]
  for(let i=0;i<110;i++) {
    const x=-226+340*rng(),z=-138+291*rng()
    const yaw=rng()*6, wide=.56+rng()*.76, tall=.49+rng()*.57
    // None may come up through a way that was built after it.
    const through=m.ways.some(([a,b,y])=>{
      const u=b[0]-a[0], v=b[1]-a[1], t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)))
      return -37+25*tall>y-3 && Math.hypot(x-a[0]-t*u,z-a[1]-t*v)<5
    })
    if(!through) stacks.push(pose(x,-37,z,yaw,wide,tall,.9))
  }
  repeat(ctx,'reefs',pier,stacks)
  // Keep the draw order of the whole sequence in one instance cell.
  const work=new Stone()
  arch(work,at(0,0,0),5.22,-11,9,0,3.5,rock,0,9)
  work.box(rock,-5.58,-34,0,1.46,34,3.61)
  work.box(nacre,0,-.48,0,span,.61,4)
  broken(work,trim,[[-2,.62],[.1,.62],[.3,.74],[.6,.74],[.8,.52],[2.1,.47]],rng,9,.8,-5.58,1.21)
  for(const name of ['rising','sinking']) repeat(ctx,name,work,
    turns.map(([x,yaw,z],i)=>pose(x+256,i*sink,z+256,yaw)),512)
  const lamp=new Vaults()
  beacon(lamp,0,0,0,1.65)
  show(ctx,'worklight',lamp)
  show(ctx,'labyrinth',m,heart)
  show(ctx,'silt',floor)
  skyline(ctx,sky)
}
