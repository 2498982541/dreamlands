import type { BakeContext } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import { random } from '../../core/random.ts'
import { at, pi, pose, repeat, show, Stone, type P } from '../_kit-baharna/stone.ts'
import { bronze, flame, shade, sides, trim, wood, type Town } from './blocks.ts'
import { level, quay } from './plan.ts'

function flowers() {
  const rand=random('bougainvillea')
  const m=new Stone()
  const greens=[0x477447,0x356243,0x325d49], reds=[0xff3165,0xff3165,0xff3165,0xffb079]
  for(let i=-3;i<=3;i++) for(let j=0;j<27;j++) {
    // Boughs hang over one another, longest in the middle.
    const fall=rand()**.8*(2.3-.22*Math.abs(i))*(.62+.38*Math.sin(i*2.7+1.9)**2)
    const u=i*.36+.30*(rand()-.5), out=.10+.34*Math.sin(Math.min(1.5,fall*1.3+.3))*(.6+.6*rand())
    const a=at(u,.52-fall,out,(rand()-.5)*2.2), r=.10+.075*rand(), dip=rand()*.10
    for(const s of sides) {
      const blade=[a(0,.04,0),a(.45*s*r,.05,-.05),a(1.35*s*r,-dip,.03),a(.5*s*r,-.11,.05)]
      const c=greens[Math.floor(rand()*3)]
      m.face(c,s<0?blade:blade.toReversed())
    }
    if(rand()<.42) continue
    const c=reds[Math.floor(rand()*4)], t=rand()*pi
    for(let k=0;k<3;k++) {
      const p=(v:number,w:number)=>a(Math.cos(v)*w,Math.sin(v)*w-.03,.13)
      const v=t+2*pi*k/3
      m.face(c,[a(0,-.03,.085),p(v-.62,.075),p(v,.115),p(v+.62,.075)])
    }
  }
  return m
}

// The window is sunk behind a carved stone reveal. Tiny members fade into the
// lead lines in the glass as the wall recedes.
function surrounds() {
  const m=new Stone()
  for(const s of sides) {
    const q=(x:number,y:number,z:number):P=>[s*x,y,z]
    const side=(c:number,...rim:P[])=>m.face(c,s>0?rim:rim.reverse())
    side(trim,q(.189,-.246,.22),q(.24,-.246,.22),q(.24,.134,.22),q(.189,.134,.22))
    side(shade,q(.189,-.246,0),q(.189,-.246,.22),q(.189,.134,.22),q(.189,.134,0))
    side(trim,q(.24,-.246,.22),q(.24,-.246,0),q(.24,.134,0),q(.24,.134,.22))
  }
  m.box(trim,0,-.28,.12,.535,.049,.28)
  const p=(i:number,r:number,z:number):P=>[r*Math.cos(pi*i/7),.133+.79*r*Math.sin(pi*i/7),z]
  for(let i=0;i<7;i++) {
    m.quad(i===3?0xffddad:trim,p(i,.189,.221),p(i,.24,.221),p(i+1,.24,.221),p(i+1,.189,.221))
    m.quad(shade,p(i,.189,.22),p(i+1,.189,.22),p(i+1,.189,0),p(i,.189,0))
    m.quad(trim,p(i,.24,.22),p(i,.24,0),p(i+1,.24,0),p(i+1,.24,.22))
  }
  return m
}

function arcade() {
  const m=new Stone()
  const p=(i:number,r:number,z:number):P=>[r*Math.cos(pi*i/11),5.53+6.93*r*Math.sin(pi*i/11),z]
  for(let i=0;i<11;i++) {
    m.quad(i===5?trim:0xbaa0a1,p(i,.333,.76),p(i,.429,.76),p(i+1,.429,.76),p(i+1,.333,.76))
    m.quad(shade,p(i,.333,.76),p(i+1,.333,.76),p(i+1,.333,0),p(i,.333,0))
    m.quad(trim,p(i,.429,.76),p(i,.429,0),p(i+1,.429,0),p(i+1,.429,.76))
  }
  for(const s of sides) {
    m.box(0x997880,s*.38,0,.36,.09,5.7,.78)
    m.box(trim,s*.38,5.21,.48,.137,.41,.98)
    m.box(trim,s*.38,0,.45,.131,.82,.99)
  }
  return m
}

// The wheel leaves no corners: turn the flat faces of a pot towards the curve they stand for.
export function thrown(m:Stone,x:number,z:number,from=0) {
  for(let i=from;i<m.xyz.length;i+=3) {
    const u=m.xyz[i]-x,v=m.xyz[i+2]-z,r=Math.hypot(u,v),flat=Math.hypot(m.normal[i],m.normal[i+2])
    if(flat<.2) continue
    m.normal[i]=u/r*flat*Math.sign(u*m.normal[i]+v*m.normal[i+2])
    m.normal[i+2]=v/r*flat*Math.sign(u*m.normal[i]+v*m.normal[i+2])
  }
}

export function details(t:Town,ctx:BakeContext) {
  repeat(ctx,'reveal',surrounds(),t.glass,31)
  const shutter=new Stone()
  for(const s of sides) {
    shutter.box(0x593643,s*.313,-.229,.049,.136,.427,.08)
    for(const h of [-.16,.139]) shutter.box(bronze,s*.313,h,.107,.144,.034,.07)
  }
  repeat(ctx,'shutters',shutter,t.shutters,39)
  repeat(ctx,'arcade',arcade(),t.niche)
  repeat(ctx,'flower',flowers(),t.vines,44)
  const jar=new Stone()
  jar.lathe(0xca754a,0,0,[[0,.3],[.07,.32],[.3,.47],[.56,.565],[.82,.56],[1.02,.50],[1.17,.38],[1.29,.25],[1.36,.232],[1.42,.27]],26)
  jar.lathe(0xffbb75,0,0,[[1.38,.29],[1.44,.315],[1.51,.31],[1.51,.22],[1.36,.18]],26)
  thrown(jar,0,0)
  for(const x of sides) jar.rod(wood,[x*.27,1.36,0],[x*.56,.91,0],.085)
  for(const x of [-16,23,94,-67]) for(let i=0;i<4;i++) t.jars.push(pose(x+i*1.35,quay,123+t.rng(),0,.48+t.rng()*.62))
  repeat(ctx,'potter',jar,t.jars)
  const lamp=new Stone(),fire=new Stone()
  // Cast in one mould for the whole town: plinth, collars, a cage of eight bars.
  lamp.lathe(0x814750,0,0,[[0,.36],[.13,.36],[.17,.31],[.30,.29],[.36,.22],[.50,.20],[.56,.155],[1.35,.125],[2.06,.105],
    [2.11,.15],[2.17,.15],[2.21,.11],[2.36,.13],[2.44,.27],[2.50,.33],[2.54,.33]],12)
  lamp.lathe(bronze,0,0,[[3.19,.44],[3.25,.45],[3.29,.38],[3.42,.30],[3.53,.17],[3.57,.10],[3.63,.10],[3.68,.055],[3.80,.02]],12)
  for(let i=0;i<6;i++) {
    const v=pi*i/3
    lamp.rod(wood,[.27*Math.sin(v),2.52,.27*Math.cos(v)],[.385*Math.sin(v),3.22,.385*Math.cos(v)],.021,4)
  }
  lamp.lathe(bronze,0,0,[[2.83,.337],[2.85,.345],[2.87,.337]],6)
  repeat(ctx,'lantern',lamp,t.lamps)
  for(const matrix of t.lamps) {
    const [x,y,z]=matrix.elements.slice(12,15),s=matrix.elements[5]
    fire.lathe(flame,x,z,[[y+2.5*s,.245*s],[y+3.22*s,.35*s]],6)
  }
  show(ctx,'burners',fire)
  const plants=garden(ctx)
  for(const tree of t.trees) {
    const [x,y,z]=tree.elements.slice(12,15)
    plants.add('cypress',x,y,z,t.rng()*6,tree.elements[5])
  }
  for(const a of [-31,-17]) for(const b of [-55,-62]) for(let i=0;i<9;i++) for(let j=0;j<9;j++) {
    const u=(i-4+.7*(t.rng()-.5))*.57, v=(j-4+.7*(t.rng()-.5))*.57, r=Math.max(Math.abs(u),Math.abs(v))
    if(r<.6 || r>2.4) continue
    // Box and lavender along the rim, roses and grass within.
    const kind=r>1.9 ? 'lavender' : t.rng()<.3 ? 'rose' : t.rng()<.5 ? 'meadow' : 'grass'
    plants.add(kind,a+u,level(5)+1.12-.1*Math.max(0,r-1.2),b+v,t.rng()*6,(kind==='rose' ? .62 : .8)+.35*t.rng())
  }
  for(let i=0;i<126;i++) {
    const x=-125+t.rng()*16,z=121.3+t.rng()*19
    plants.add(i%7?'grass':'lavender',x,quay+.069,z,t.rng()*pi,.6+t.rng()*.69)
  }
  plants.bake()
}
