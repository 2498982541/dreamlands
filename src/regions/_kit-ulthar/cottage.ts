import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell, type Stuff } from './shell.ts'
import type { Yield } from './house.ts'

export interface Cottage { x:number;y:number;z:number;yaw:number;w:number;d:number;tint:number;roof:number;dead?:true;drop?:number }

// A long low house under a coat of thatch, front to +Z, origin in the middle of the front.
export function cottage(s:Shell,h:Cottage,out:Yield) {
  const {w,d,tint,dead}=h, hw=w/2, top=2.45, rise=d*.62, rng=s.rng, over=.62
  const site=new Matrix4().makeRotationY(h.yaw).setPosition(h.x,h.y,h.z)
  const put=(name:string,x:number,y:number,z:number,yaw=0)=>out.put(name,site.clone().multiply(new Matrix4().makeRotationY(yaw).setPosition(x,y,z)))
  const sway=rng()*6
  s.stand(site,p=>{ if(p.y>1) p.y+=(dead?.16:.06)*Math.sin(p.x*.7+sway) },()=>{
    const wall=(a:number,b:number,c:number,e:number,y0:number,y1:number,t:number,k:Stuff)=>s.quad([a,y0,b],[c,y0,e],[c,y1,e],[a,y1,b],t,k)
    for(const [y0,y1,g,t,k] of [[-(h.drop??1.4),.45,.07,ink.stone,'rubble'],[.45,top,0,tint,'plaster']] as const) {
      wall(-hw-g,g,hw+g,g,y0,y1,t,k)
      wall(hw+g,g,hw+g,-d-g,y0,y1,t,k)
      wall(hw+g,-d-g,-hw-g,-d-g,y0,y1,t,k)
      wall(-hw-g,-d-g,-hw-g,g,y0,y1,t,k)
    }
    for(const x of [-hw,hw]) for(let i=0;i<5;i++) s.box(x,.45+i*.4,.0,.42+.16*(i%2),.38,.12,ink.pale,'ashlar','flrt')
    // The coat: a rounded section that also turns down over the ends.
    const profile=(t:number)=>{ // 0 eave .. 1 ridge
      const y=top-.38+(rise+.5)*Math.sin(t*Math.PI*.5)**1.12, z=(d/2+over)*(1-t**1.35)
      return [y,z] as const
    }
    const rows=5, cols=8, L=hw+over*.8
    const at=(u:number,t:number,k:number):Vec3=>{
      const [y,z]=profile(t), inset=1.35*Math.max(0,t-.25)/.75
      const x=u*(L-inset), droop=.12*Math.abs(u)**3
      return [x,y-droop,-d/2+k*z]
    }
    for(const k of [1,-1]) for(let i=0;i<cols;i++) {
      const a=i/cols*2-1,b=(i+1)/cols*2-1
      for(let j=0;j<rows;j++) {
        const p:Vec3[]=[at(a,j/rows,k),at(b,j/rows,k),at(b,(j+1)/rows,k),at(a,(j+1)/rows,k)]
        s.poly(k>0?p:[p[1],p[0],p[3],p[2]],h.roof,'thatch',undefined,.85+.25*rng())
      }
      const e:Vec3[]=[at(a,0,k),at(b,0,k)], lo=e.map(([x,y,z])=>[x,y-.36,z-k*.06] as Vec3)
      s.poly(k>0?[lo[0],lo[1],e[1],e[0]]:[lo[1],lo[0],e[0],e[1]],h.roof,'thatch',undefined,.7)
      const wallTop:Vec3[]=[[a*hw,top+.1,k>0?0:-d],[b*hw,top+.1,k>0?0:-d]]
      s.poly(k>0?[lo[1],lo[0],wallTop[0],wallTop[1]]:[lo[0],lo[1],wallTop[1],wallTop[0]],h.roof,'thatch',undefined,.42)
    }
    for(const u of [1,-1]) for(let j=0;j<rows;j++) {
      const p:Vec3[]=[at(u,j/rows,1),at(u,j/rows,-1),at(u,(j+1)/rows,-1),at(u,(j+1)/rows,1)]
      s.poly(u>0?p:[p[1],p[0],p[3],p[2]],h.roof,'thatch',undefined,.8+.2*rng())
      if(!j) {
        const lo=[p[0],p[1]].map(([x,y,z])=>[x-u*.05,y-.36,z] as Vec3), e:Vec3[]=[p[0],p[1]]
        s.poly(u>0?[lo[0],lo[1],e[1],e[0]]:[lo[1],lo[0],e[0],e[1]],h.roof,'thatch',undefined,.7)
        const t:Vec3[]=[[u*hw,top+.1,0],[u*hw,top+.1,-d]]
        s.poly(u>0?[lo[1],lo[0],t[0],t[1]]:[lo[0],lo[1],t[1],t[0]],h.roof,'thatch',undefined,.42)
      }
    }
    const [ry]=profile(1), rl=L-1.35
    for(let i=0;i<6;i++) {
      const a=-rl+2*rl*i/6,b=a+rl/3
      for(const k of [1,-1]) {
        const p:Vec3[]=[[a,ry-.42,-d/2+k*.62],[b,ry-.42,-d/2+k*.62],[b,ry+.12,-d/2],[a,ry+.12,-d/2]]
        s.poly(k>0?p:[p[1],p[0],p[3],p[2]],h.roof,'thatch',undefined,1.12)
        s.rod([a,ry-.36,-d/2+k*.64],[b,ry-.36,-d/2+k*.64],.03,0x8a6a38,'timber',.03,4)
      }
    }
    if(dead) {
      // Nobody has lit a fire or a candle here since the night of the cats.
      for(const x of [-w*.3,w*.3]) {
        s.quad([x-.45,1,.03],[x+.45,1,.03],[x+.45,1.8,.03],[x-.45,1.8,.03],0x07070a,'plaster')
        for(const e of [-.5,.5]) s.box(x+e,.95,.05,.1,.95,.1,0x4a4038,'timber','flr')
        s.beam(x-.55,1.05,x+.5,1.7,.06,.14,.05,0x5c5146)
      }
      s.quad([-.5,.02,.02],[.5,.02,.02],[.5,2.05,.02],[-.5,2.05,.02],0x050507,'plaster')
      s.within(new Matrix4().makeRotationY(-1.1).setPosition(-.5,0,.05),()=>s.box(.45,.05,0,.9,1.95,.05,0x4d4237,'timber'))
      s.box(0,2.02,.06,1.3,.16,.2,0x4a4038,'timber','ftlru')
      for(const x of [-.58,.58]) s.box(x,0,.05,.14,2.05,.16,0x4a4038,'timber','flr')
    }
  })
  if(!dead) {
    put('door-oak',0,.05,0)
    for(const x of [-w*.31,w*.31]) {
      put('window-2',x,.98,0)
      if(rng()<.7) put('flowers',x,.98,0)
      put('window-1',x,1,-d,Math.PI)
    }
    s.stand(site,()=>{},()=>{
      s.box(-hw+.45,1.8,-d/2,.95,rise+1.75,.85,ink.stone,'rubble','fblr')
      s.box(-hw+.45,rise+3.5,-d/2,1.15,.16,1.05,ink.pale,'ashlar')
    })
    put('pots-2',-hw+.45,rise+3.62,-d/2)
    for(let u=-rl(w);u<=rl(w);u+=1.3) out.perch('ridge',new Vector3(u,2.45-.38+rise+.62,-d/2).applyMatrix4(site))
  }
  out.solid(site,0,-(h.drop??1.4),-d/2,w+.16,(h.drop??1.4)+top,d+.16)
  out.roof(site,0,top-.4,-d/2,d/2+over,rise+.4,w+1,false)
}
const rl=(w:number)=>w/2-1.1
