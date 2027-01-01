import { at, pi, solid, Stone, type Body, type P, type Paint, type Point } from '../_kit-baharna/stone.ts'
import { court, hitch, post } from './plan.ts'

export type Height=(x:number,z:number)=>number

export function camp(m:Stone,b:Body) {
  const [x,y,z]=post
  const column:Paint=[0xe3c592,2]
  m.lathe(column,x,z,[[y-.24,.73],[y+.27,.67],[y+.43,.48],[y+1.21,.37],[y+1.31,.52],[y+1.61,.48]],18)
  solid(b,x,y,z,1,1.65,1)
  for(let i=0;i<9;i++) {
    const a=2*pi*i/9
    const f=at(x,y,z,a)
    m.rod(column,f(-.12,.43,.45),f(.12,1.18,.36),.048,4)
    m.rod(column,f(.12,.43,.45),f(-.12,1.18,.36),.048,4)
  }
  m.lathe([0xb09478,2],x,z,[[y+1.06,.436],[y+1.18,.44]],18)
  const blanket=at(-9.3,court,-2.17,-.91)
  for(let k=0;k<14;k++) {
    const a=k*.17-1.2,b=a+.17
    const edge=(u:number,s:number)=>blanket(u,.066+.046*Math.sin(u*13+s),s*.71)
    m.quad([0x9c787a,2],edge(a,1),edge(b,1),edge(b,-1),edge(a,-1))
  }
  m.box(0x68413c,.92,0,-.22,.58,.43,.61,blanket)
  m.box(0xb69e82,.92,.38,-.22,.66,.14,.69,blanket)
}
export function tether(m:Stone,fallen:boolean) {
  const [x,y,z]=post
  const [u,,v]=hitch
  const q=(t:number):P=>[x+.27+(u-x-.27)*t,y+1.12+(fallen?-.88:.33)*t-(fallen?.26:.5)*Math.sin(pi*t),z+.21+(v-z+1.05)*t]
  for(let i=0;i<12;i++) m.rod([0xffd5a5,2],q(i/12),q((i+1)/12),.038,5)
}

// Each web joins the pads of five splayed toes. Their points all face inland.
export function prints(m:Stone,height:Height) {
  const path:Point[]=[[-13,-41],[-12,-35],[-10,-29],[-8,-24],[-6,-19],[-3,-13],[-1.1,-8],[1,-4],[5,-1.2],[10,0]]
  const route:Point[]=[]
  for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1],[x,z]=path[i]
    for(const t of [0,.5]) route.push([a+(x-a)*t,b+(z-b)*t])
  }
  route.push(path.at(-1)!)
  for(let i=0;i<route.length;i++) {
    const [x,z]=route[i],[a,b]=route[Math.max(0,i-1)],[c,d]=route[Math.min(route.length-1,i+1)]
    const foot=i%2?1:-1,yaw=Math.atan2(c-a,d-b)+foot*.19
    const f=at(x+foot*.47*Math.cos(yaw),0,z-foot*.47*Math.sin(yaw),yaw)
    const q=(r:number,l:number,h:number):P=>{
      const [u,,v]=f(r,0,l)
      return [u,height(u,v)+h,v]
    }
    const shape:Point[]=[[-.26,-.65],[-.41,-.32],[-.55,.07],[-.81,.56],[-.79,.65],[-.59,.46],
      [-.34,.36],[-.47,.98],[-.39,1.09],[-.28,.82],[-.13,.58],[0,1.28],[.09,1.26],[.19,.62],
      [.32,.73],[.47,1.11],[.53,1.04],[.43,.36],[.58,.48],[.84,.63],[.89,.57],[.46,-.02],[.37,-.35],[.23,-.69],[0,-.78]]
    const centre=q(0,0,.047)
    const point=(k:number,r:number,h:number)=>q(shape[k][0]*r,shape[k][1]*r,h)
    for(let j=0;j<shape.length;j++) {
      const k=(j+1)%shape.length
      m.face([0x14306a,4],[centre,point(j,.943,.061),point(k,.943,.061)])
      m.quad([0x88ecff,5],point(j,.943,.061),point(j,1,.092),point(k,1,.092),point(k,.943,.061))
      m.quad([0x375fae,4],point(j,1,.092),point(j,1.055,.038),point(k,1.055,.038),point(k,1,.092))
    }
    for(let k=0;k<3;k++) {
      const point=q((k-1)*.21,-1-.19*Math.sin(k+i),.051)
      m.lathe([0x9deafa,5],point[0],point[2],[[point[1],.05],[point[1]+.022,.045]],5)
    }
  }
}
