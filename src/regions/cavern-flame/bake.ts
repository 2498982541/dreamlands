import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { tau, v, Wood, type Lamp } from '../../flora/limb.ts'
import { cavern, seventy } from '../../routes/threshold/way.ts'

export const inputs=['src/flora/limb.ts','src/routes/threshold/*.ts']
const { sin,cos,min,max,abs,PI }=Math
const vault=30

// A lens of flesh or bone at a place of the face: q round the head, t from crown to chin.
const swell=(q: number,t: number,at: number,down: number,wide: number,high: number)=>Math.exp(-(((q-at)/wide)**2)-((t-down)/high)**2)

// Ink: 0 robe, 1 gold band, 2 white crown, 3 skin, 4 red crown, 5 hair.
function priest(tall: number,beard: number) {
  const w=new Wood(), body=(t: number)=>.37-.1*t+.07*(1-t)**3-.13*max(0,(t-.86)/.14)**2
  const front=PI/2
  // A robe that falls to the floor in deep folds, arms joined inside the sleeves.
  const fold=(q: number,t: number)=>1+(1-t)**.8*(.075*sin(q*11+t*2)+.035*sin(q*19+t*5+1)+.02*sin(q*31-t*3))
  const robe=(q: number,t: number,out=0)=> {
    const f=fold(q,t), k=body(t)+out
    return v(cos(q)*k*f*1.08,t*1.46+(t<.02 ? .012*sin(q*11) : 0),sin(q)*k*f*.8)
  }
  w.sheet(120,46,(u,t)=>robe(u*tau,t),(u,t)=>({tone:.8,curve:.5*sin(u*tau*11+t*2)*(1-t*.6)+.2*sin(u*tau*19+t*5+1),flow:v(0,1,0)}),[2.2,1.46],true,true)
  // The stole of the office lies over both shoulders and reaches the knees.
  for (const s of [-1,1]) w.sheet(8,40,(u,t)=> { const y=.30+t*.70, q=front+s*(.20+.13*t)+(u-.5)*.22; return robe(q,y,.014+.004*sin(u*PI)) },
    (u,t)=>({tone:.95,ink:1,curve:abs(u-.5)>.4 || abs(sin(t*46))>.97 ? .5 : 0,flow:v(0,1,0)}),[.12,1],true,true)
  // The hands are folded, each in the other sleeve.
  for (const s of [-1,1]) w.limb([v(s*.10,1.39,-.01),v(s*.235,1.33,0),v(s*.315,1.14,.05),v(s*.275,.985,.19),v(s*.12,.985+s*.012,.322),v(-s*.10,1.0+s*.02,.318)],
    {radius:t=>.078+.022*sin(t*PI)+.030*t*t,sides:28,rings:46,strands:7,depth:.10,twist:.7,phase:s,tone:.85,cap:true})
  // Their cuffs hang down in one fold.
  w.sheet(26,18,(u,t)=> { const x=(u-.5)*.30*(1-.45*t); return v(x,.99-.30*t+.02*sin(u*PI),.335+.030*cos(u*PI*5)*(.3+t)+.03*(1-t)) },
    (u,t)=>({tone:.75,curve:.6*cos(u*PI*5)*(.3+t),flow:v(0,1,0)}),[.3,.3],true,true)
  const head=v(0,1.60,.03)
  const face=(q: number,t: number)=> {
    const a=t*PI, r=sin(a)*(1-.15*max(0,t-.55)/.45)
    const nose=t<.62 ? .034*Math.exp(-(((q-front)/(.10+.09*max(0,t-.5)*8))**2))*max(0,min(1,(t-.42)/.17))*min(1,(.62-t)/.025) : 0
    let k=nose+.011*(swell(q,t,front-.38,.425,.30,.022)+swell(q,t,front+.38,.425,.30,.022))
    k-=.015*(swell(q,t,front-.36,.475,.17,.034)+swell(q,t,front+.36,.475,.17,.034))
    k+=.009*(swell(q,t,front-.62,.56,.24,.05)+swell(q,t,front+.62,.56,.24,.05))-.007*(swell(q,t,front-.55,.66,.2,.06)+swell(q,t,front+.55,.66,.2,.06))
    // Furrows of the brow and beside the mouth. They are very old.
    k-=.0022*max(0,sin(t*150))*swell(q,t,front,.36,.6,.035)+.004*(swell(q,t,front-.24-(t-.6),.63,.05,.07)+swell(q,t,front+.24+(t-.6),.63,.05,.07))
    return head.clone().add(v(cos(q)*(.083*r+k),cos(a)*.138,sin(q)*(.104*r+k)))
  }
  w.sheet(96,80,(u,t)=>face(u*tau,t),(u,t)=> {
    const q=u*tau, socket=swell(q,t,front-.36,.475,.15,.022)+swell(q,t,front+.36,.475,.15,.022)
    return {tone:1-.45*socket,ink:3,curve:-.5*socket+.3*swell(q,t,front,.58,.12,.04)}
  },[.6,.4],true)
  for (const s of [-1,1]) {
    const at=face(front+s*.36,.476).add(v(0,0,-.0035))
    w.sheet(16,10,(u,t)=>at.clone().add(v(cos(u*tau)*sin(t*PI)*.0125,cos(t*PI)*.0082,sin(u*tau)*sin(t*PI)*.0095)),(_u,t)=>({tone:t<.42 ? .5 : .9,ink:t<.42 ? 3 : 5}),[.05,.03],true)
    w.limb([face(front+s*.12,.428).add(v(0,0,.003)),face(front+s*.38,.412).add(v(0,.002,.004)),face(front+s*.62,.44).add(v(0,0,.003))],{radius:t=>.0075*(1-t*.6),sides:8,rings:12,strands:4,depth:.3,twist:60,tone:.95,ink:5})
    w.limb([v(s*.004,1.558,.150),v(s*.036,1.546,.140),v(s*.060,1.508,.118),v(s*.066,1.455,.105)],{radius:t=>.0135*(1-t*.75)+.002,sides:10,rings:18,strands:5,depth:.28,twist:22,tone:1,ink:5})
    w.limb([v(s*.086,1.625,.028),v(s*.097,1.612,.018),v(s*.092,1.585,.024),v(s*.084,1.575,.032)],{radius:()=>.009,sides:8,rings:8,tone:.8,ink:3})
  }
  // One full beard, combed and parted by the years.
  const lock=(q: number,t: number)=>(.5+.5*sin(q*30+3*sin(t*5+q*2)))
  w.sheet(110,44,(u,t)=> {
    const q=(u-.5)*2.5, narrow=1-.72*t**1.35, long=beard*(1-.42*abs(q)**1.4*.8)
    const r=.093*(1+.35*sin(min(1,t*1.6)*PI))*(1+.07*lock(q,t))
    return v(sin(q)*r*narrow*1.0,1.556-.030*cos(q)-long*t,.030+cos(q)*(r*1.02+.030*sin(t*PI))+.035*t)
  },(u,t)=>({tone:.62+.38*lock((u-.5)*2.5,t),curve:lock((u-.5)*2.5,t)-.6,ink:5,flow:v(0,1,0)}),[.3,beard],true,true)
  // The double crown: the flared red one, the tall white one within it.
  w.sheet(64,20,(u,t)=> { const q=u*tau, back=max(0,-sin(q))**2, k=.006*(t<.12 ? 1 : 0); return v(cos(q)*(.100+.034*t+k),1.655+t*(.125+.2*back),.026+sin(q)*(.118+.038*t+k)-.03*t) },
    (_u,t)=>({tone:.9,ink:4,curve:t<.12 || t>.93 ? .6 : 0,flow:v(0,1,0)}),[.8,.3],true,true)
  w.sheet(64,20,(u,t)=> { const q=u*tau, back=max(0,-sin(q))**2; return v(cos(q)*(.128-.006*t),1.78+.2*back-t*.11,.0+sin(q)*(.150-.006*t)-.002) },
    ()=>({tone:.45,ink:4,flow:v(0,1,0)}),[.8,.12],true,true)
  w.sheet(48,40,(u,t)=> { const q=u*tau, r=.094*(1-t)**.42*(1+.25*sin(t*PI))+(t>.8 ? .030*sin((t-.8)*PI/.2) : 0); return v(cos(q)*r,1.70+t*.44,.012+sin(q)*r-.05*t) },
    ()=>({tone:1,ink:2,curve:.1}),[.6,.44],true)
  for (let i=0;i<w.xyz.length;i++) w.xyz[i]*=tall/1.8
  return w
}
// A floor lies in its own plan, whatever sheet it was turned from.
function planed(w: Wood,from: number) {
  for (let i=from;i<w.tone.length/2;i++) { w.chart[2*i]=w.xyz[3*i]; w.chart[2*i+1]=-w.xyz[3*i+2] }
}

export const bake: Bake=async ctx=> {
  const rng=random('cavern of flame')
  const lamps: Lamp[]=[]
  for (let y=1;y<vault;y+=2.6) lamps.push({at:v(0,y,0),ink:[1,.4,.085],power:46,reach:70,size:6})
  const still=(name: string,w: Wood,position=v(),light=lamps)=>ctx.mesh({name,position:position.toArray(),ink:0,tone:1,
    geometry:w.shade(light).geometry(position)})

  const flame=new Wood()
  flame.sheet(48,60,(u,t)=> { const q=u*tau; return v(cos(q)*(1.15+.9*(1-t)**6+1.3*t**9),t*(vault+1)-.2,sin(q)*(1.15+.9*(1-t)**6+1.3*t**9)) },
    ()=>({tone:1,ink:2,glow:-1}),[tau*1.2,vault],true)
  still('flame',flame)

  // Raw rock, drawn up to the flame as if it had run while it was soft.
  const rock=new Wood()
  const shell=(q: number,y: number)=> {
    const t=y/vault, crag=1.3*sin(q*7+y*.31)*sin(y*.43+q*3)+.9*abs(sin(q*17+y*.22))**.5+.5*sin(q*31+y*1.1)
    return (cavern+1.4)*(1-t**2.6*.72)+crag*(.4+.6*t)
  }
  // Openings as wide as the stairs, arched, one down to the gate and one up to light sleep.
  const segments=[[PI/2+.2,PI*1.5-.165],[PI*1.5+.165,PI*2.5-.2]]
  for (const [a,b] of segments) rock.sheet(150,76,(u,t)=> { const q=a+(b-a)*u, y=-1+t*(vault+1), r=shell(q,max(0,y))*(t>.97 ? .5 : 1); return v(cos(q)*r,y,sin(q)*r) },
    (u,t)=> {
      const q=a+(b-a)*u, y=t*vault
      return {tone:.8,curve:.75*abs(sin(q*17+y*.22))**.5-.45+.2*sin(q*31+y*1.1),flow:v(0,1,0)}
    },[76,33],false,true)
  for (const [mid,half,h] of [[PI/2,.2,8.5],[PI*1.5,.165,6.5]]) rock.sheet(22,34,(u,t)=> {
    const q=mid+(u*2-1)*half, low=h*Math.sqrt(max(0,1-((u*2-1)*.98)**2))+.4, y=low+t*(vault-low), r=shell(q,y)
    return v(cos(q)*r,y,sin(q)*r)
  },(u,t)=>({tone:.7,curve:.5*sin(u*20)*sin(t*30),flow:v(0,1,0)}),[10,25],false,true)
  rock.sheet(90,12,(u,t)=> { const q=u*tau, r=(cavern+1.2)*.36*(1-t)+1.6; return v(cos(q)*r,vault-.4+1.3*sin(q*9+t*7)*(1-t)+t*1.6,sin(q)*r) },()=>({tone:.8,curve:.2}),[60,9],false)
  for (let i=0;i<46;i++) {
    const q=rng()*tau, r=6+15*rng(), y=vault*(1-(r/27)**3*.9), long=2+7*rng()**2
    rock.limb([v(cos(q)*r,y+2,sin(q)*r),v(cos(q)*r,y-long*.4,sin(q)*r),v(cos(q)*r+.2,y-long,sin(q)*r)],{radius:t=>(.5+long*.09)*(1-t)**1.2+.03,sides:11,rings:14,strands:5,depth:.2,twist:.3,phase:i,tone:.9})
  }
  still('rock',rock)

  const floor=new Wood()
  floor.sheet(110,34,(u,t)=> { const q=u*tau, r=1.2+t*(cavern+1.4); return v(cos(q)*r,-.02+.02*sin(q*19+r*2)*t,sin(q)*r) },
    ()=>({tone:.85,ink:1,flow:v(1,0,0)}),[tau*14,cavern])
  planed(floor,0)
  // The temple is the cavern itself: shafts left standing in the rock round the fire.
  const shafts=new Wood()
  for (let i=0;i<10;i++) {
    const a=(i+.5)/10*tau, r=13.5, x=cos(a)*r, z=sin(a)*r
    if (abs(x)<3.4) continue
    floor.sheet(26,30,(u,t)=> {
      const q=u*tau, y=t*17, k=1.55-.55*sin(min(1,t*1.15)*PI*.9)+.9*max(0,t-.8)*5*(t-.8)
      const flute=1-.07*abs(sin(q*7))
      return v(x+cos(q)*k*flute,y,z+sin(q)*k*flute)
    },(u)=>({tone:.8,curve:abs(sin(u*tau*7))-.4,flow:v(0,1,0)}),[7,17],true,true)
    shafts.limb([v(x,-.5,z),v(x,8,z)],{radius:()=>1.25,sides:10,rings:1,tone:1})
    const b=(i+1.5)/10*tau
    if (abs(cos(b))*r>3.4) floor.limb([v(x,16.4,z),v(cos((a+b)/2)*r*1.01,20.5,sin((a+b)/2)*r*1.01),v(cos(b)*r,16.4,sin(b)*r)],{radius:()=>1.05,sides:14,rings:22,strands:4,depth:.12,twist:.1,tone:.7})
  }
  // A kerb of worn stone keeps feet out of the fire.
  floor.sheet(60,6,(u,t)=> { const q=u*tau, a=t*PI; return v(cos(q)*(3.6-.45*cos(a)),.55*sin(a)**.6,sin(q)*(3.6-.45*cos(a))) },(u,t)=>({tone:.8,curve:.3*sin(u*90)*sin(t*3)}),[22,1.5],true)
  shafts.limb([v(0,-.5,0),v(0,3,0)],{radius:()=>3.75,sides:20,rings:1,tone:1})
  still('temple',floor)

  const up=new Wood(), run=1
  for (let k=0;k<36;k++) {
    const z0=-cavern-k*run, y=(k+.5)*seventy.rise
    up.sheet(10,2,(u,t)=>v((u*2-1)*3.85,y-.03*(1-(u*2-1)**2),z0-t*run),(u)=>({tone:.8-.2*max(0,1-abs(u-.5)*3.4),curve:.1}),[7.7,run])
    up.sheet(10,1,(u,t)=>v((u*2-1)*3.85,y-seventy.rise+t*seventy.rise,z0),()=>({tone:.9,curve:.3}),[7.7,.3])
  }
  // The passage opens like a throat, so that it meets the ragged wall of the cavern.
  up.sheet(44,70,(u,t)=> {
    const a=PI*(u*1.24-.12), z=-cavern-.4-t*(seventy.length-.4), y=max(0,-z-cavern)*seventy.rise, mouth=2.1*max(0,1-t*16)**2, rough=min(1,t*14)
    return v(cos(a)*(3.7+mouth+.3*rough*sin(a*9+z)),y+1.4+sin(a)*(4.4+mouth+.3*rough*sin(a*7-z)),z)
  },(u,t)=>({tone:.8,curve:.25*sin(u*30)*sin(t*50)}),[14,40])
  still('seventy',up)

  const men=[['nasht',v(-3.1,0,-9.6),.5,1.79,.42],['kaman-thah',v(3.3,0,-9.2),-.45,1.84,.6]] as const
  for (const [name,at,yaw,tall,beard] of men) {
    const figure=priest(tall,beard), c=cos(yaw), s=sin(yaw)
    for (let i=0;i<figure.xyz.length;i+=3) for (const list of [figure.xyz,figure.normal]) { const [x,z]=[list[i],list[i+2]]; list[i]=x*c+z*s; list[i+2]=z*c-x*s }
    for (let i=0;i<figure.xyz.length;i+=3) { figure.xyz[i]+=at.x; figure.xyz[i+2]+=at.z }
    still(name,figure,at,[...lamps,{at:v(at.x*.4,1.9,-6.4),ink:[1,.45,.12],power:6,reach:9,size:.8}])
    shafts.limb([v(at.x,-.4,at.z),v(at.x,1.9,at.z)],{radius:()=>.36,sides:8,rings:1,tone:1})
  }
  ctx.collider('shafts',shafts.geometry())
  const wall=new Wood()
  for (const [a,b] of segments) wall.sheet(26,1,(u,t)=> { const q=a+(b-a)*u; return v(cos(q)*(cavern+.2),-1+t*9,sin(q)*(cavern+.2)) },()=>({tone:1}),undefined,false)
  for (const s of [-1,1]) wall.sheet(1,12,(u,t)=>v(s*3.25,-1+u*4+t*11,-cavern+1-t*36),()=>({tone:1}),undefined,s<0)
  wall.sheet(1,1,(u,t)=>v(u*7-3.5,9+t*6,-cavern-36.2),()=>({tone:1}),undefined,false)
  ctx.collider('rock',wall.geometry())
  const far=new Wood()
  far.sheet(10,3,(u,t)=> { const q=u*tau; return v(cos(q)*1.4,t*vault,sin(q)*1.4) },()=>({tone:1,ink:1,glow:-1}),[8,vault],true)
  ctx.silhouette({name:'far-flame',position:[0,0,0],geometry:far.geometry(),ink:1,tone:1})
}
