import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Body, show, Stone, type P, type Point } from '../_kit-baharna/stone.ts'
import { pier } from '../ilek-vad/plan.ts'
import { sides } from '../ilek-vad/masonry.ts'
import { weed } from './shafts.ts'

const low=0x424151, trim=0xbf9265
export const high=4.4
const corners:Point[]=[[42,-75],[42,32],[-116,32],[-116,78],[-185,78],[-185,-75],[42,-75]]

export function gallery(ctx:BakeContext) {
  const rng=random('Gnorri: weed')
  const m=new Stone(), panes=new Stone(), body=new Body()
  function light(x:number,y:number,z:number) {
    m.lathe(trim,x,z,[[y, .33],[y+.18,.32],[y+.35,.19],[y+1.21,.14],[y+1.43,.4]],7)
    m.lathe([0xefa65d,5],x,z,[[y+1.43,.28],[y+1.73,.32],[y+2.26,.05]],7)
  }
  function deck(a:Point,b:Point,left:number,right:number) {
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    const p=(u:number,y:number,v:number):P=>[a[0]+(dx*u-dz*v)/len,y,a[1]+(dz*u+dx*v)/len]
    function cut(x:number,end:number,y:number,r:number) {
      const row=(h:number):P[]=>[p(x,h,r),p(end,h,r),p(end,h,-r),p(x,h,-r)]
      m.band(low,row(-1.5),row(y))
      body.fan(row(y))
      for(const k of [x,end]) body.quad(p(k,y,r),p(k,y,-r),p(k,-1,-r),p(k,-1,r))
    }
    if(left!==right) {
      cut(0,12,pier,4)
      for(let i=0;i<15;i++) cut(12+i*.6,12.6+i*.6,pier+(i+1)*.18,4)
      for(const x of [5,11,21]) for(const s of sides) light(...p(x,x===21?high:pier,s*3.49))
      return
    }
    const n=Math.round(len/15), d=len/n
    for(let i=0;i<n;i++) {
      const x=i*d,l=x+d
      const a=p(x,high,5.6),b=p(l,high,5.6),c=p(l,high,-5.6),e=p(x,high,-5.6)
      panes.face(0x75a5a2,[a,b,c,e],[[0,0],[1,0],[1,1],[0,1]])
      body.quad(a,b,c,e)
      for(const s of sides) {
        const edge=(u:number,y:number):P=>p(u,y,s*5.28)
        const [cx,,cz]=edge(x,0)
        // Banded shafts, thicker towards the bed, each grown over by the sea in its own way.
        const bands=[-31,-23.5,-16.5,-10,-4.2].flatMap((y,k):Point[]=>{ const r=1.22-.105*k; return [[y-.5,r],[y-.22,r*1.24],[y+.18,r*1.24],[y+.5,r*.97]] })
        m.lathe(low,cx,cz,[[-38,1.5],...bands,[high-1.27,.6],[high-.1,1.04],[high+.23,.91]],14)
        if((i*7+(s>0 ? 3 : 0))%5<3) weed(m,cx,-.9-rng()*2,cz,.85,rng,7,5.5)
        if((i*5+(s>0 ? 2 : 0))%4===0) weed(m,cx,-9.6,cz,1.05,rng,5,4)
        light(cx,high+.23,cz)
        for(const j of [5.4,4.76]) {
          const v=j*s, r=j===5.4?.38:.13
          m.rod(j===5.4?low:trim,p(x,high-.056,v),p(l,high-.056,v),r,6)
        }
        m.rod(0x675575,p(x,high-.2,0),edge(x,high-.2),.32,6)
        // The gallery is open overhead between pairs of high, ribbed bows.
        if(i%3===1) {
          let last=edge(x,high+.1)
          for(let k=0;k<=8;k++) {
            const a=k*Math.PI/16
            const next=p(x,high+4.6+4.1*Math.sin(a),s*5.29*Math.cos(a))
            m.rod(k<2?low:0x86687a,last,next,.38-.021*k,7)
            m.rod(trim,[last[0]-.28,last[1],last[2]],[next[0]-.28,next[1],next[2]],.096,5)
            last=next
          }
        }
      }
    }
  }
  deck([165,-75],[144,-75],pier,high)
  deck([144,-75],[48,-75],high,high)
  for(let i=0;i<corners.length-1;i++) {
    const [a,b]=corners[i],[c,d]=corners[i+1]
    const x=Math.sign(c-a)*6,z=Math.sign(d-b)*6
    deck([a+x,b+z],[c-x,d-z],high,high)
    const cap=(u:number,v:number):P=>[a+u,high,b+v]
    const ring:P[]=[cap(-6,6),cap(6,6),cap(6,-6),cap(-6,-6)]
    body.fan(ring)
    panes.face(0x73aba8,ring,[[0,0],[1,0],[1,1],[0,1]])
    for(const k of sides) for(const l of sides) {
      const p=cap(k*5.52,l*5.52)
      m.lathe(low,p[0],p[2],[[-38,1.85],[high-3,1.08],[high,.81],[high+.7,.76]],9)
      light(p[0],high+.7,p[2])
    }
  }
  show(ctx,'sea-gallery',m)
  show(ctx,'glazing',panes)
  ctx.collider('gallery',body.geometry())
}
