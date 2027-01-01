import { frame, matrix, solid, type Form, type Frame, type Works } from './model.ts'
import { pi, sides } from './plan.ts'

// A complete bay. Cut through the wall, then set the joinery back inside the cut.
export function bay(w:Works,f:Frame,wall:Form,c:number,width:number,h:number,
  opening:'light'|'door'|'walk',depth=.65) {
  const half=opening==='walk'?1.8:opening==='door'?.84:.55
  const sill=opening==='light'?1.14:0,top=sill+ (sill?1.4:opening==='walk'?3.72:2.48)
  for(const s of sides) {
    const d=width/2-half
    wall.box(c,s*(half+d/2),-.16,-depth/2,d,h+.16,depth,f)
  }
  if(sill) wall.box(c,0,-.16,-depth/2,2*half,sill+.16,depth,f)
  wall.box(c,0,top,-depth/2,2*half,h-top,depth,f)
  const trim=w.part('architecture-frames-trim'),a=sill?.14:.23
  for(const s of sides) trim.block(0xb59d81,s*(half+a/2),sill,.025,a,top-sill,.31,f)
  trim.block(0xd0b999,0,top,.04,2*half+a*3,.24,.44,f)
  trim.block(0xab937f,0,sill-.1,.05,2*half+a*2,.18,.59,f)
  if(opening==='walk') return
  w.put(opening==='door'?'architecture-door-oak':'architecture-shutter-oak',matrix(frame(f,0,sill,-.24)),p=>{
    const t=top-sill
    p.block(sill?0x282331:0x50342a,0,0,0,2*half,t,.19)
    for(const y of [.29,t-.3]) p.block(0x7d5641,0,y,.12,half*1.89,.135,.09)
    if(sill) p.block(0x694438,0,.08,.14,.11,t-.16,.14)
    else p.lathe(0xa0784b,.55,.17,[[.98,.095],[1.19,.082]],7)
  })
}

export function hip(p:Form,f:Frame,c:number,y:number,w:number,d:number,rise:number,ridge:number,lip=.38) {
  const rect=(h:number,a:number,b:number)=>[f(-a,h,b),f(a,h,b),f(a,h,-b),f(-a,h,-b)]
  const eave=rect(y+lip,w,d),cap=rect(y+rise,ridge,.29)
  const soffit=rect(y,w-.1,d-.1)
  p.face(c,soffit.slice().reverse())
  p.band(c,soffit,eave,false)
  p.band(c,eave,rect(y+lip+.28,w-.53,d-.49),false)
  p.band(c,rect(y+lip+.28,w-.53,d-.49),cap,false)
  p.face(c,cap)
  p.block(c,0,y+rise-.09,0,2*ridge+.42,.33,.71,f)
}

export function chimney(w:Works,f:Frame,h:number) {
  const p=w.part('architecture-stack-dryStone')
  p.block(0x67524d,0,0,0,.94,h,1.13,f)
  p.block(0x91745c,0,h-.3,0,1.21,.27,1.37,f)
  p.lathe(0x443431,0,0,[[h,.37],[h+.48,.32],[h+.58,.41],[h+.69,.4]],9,f)
}

// Arch barrel with a chamfer along both intrados edges.
export function arch(p:Form,f:Frame,c:number,r:number,spring:number,thick:number,d:number,n=14) {
  const row=(i:number)=>{
    const a=i*pi/n
    return [[r+.08,d],[r,d-.08],[r,-d+.08],[r+.08,-d],[r+thick,-d],[r+thick,d]]
      .reverse().map(([u,z])=>f(u*Math.cos(a),spring+u*Math.sin(a),z))
  }
  for(let i=0;i<n;i++) p.band(c,row(i),row(i+1),false)
}

export function pier(w:Works,f:Frame,name:string,c:number,h:number,width:number) {
  const p=w.part(name)
  p.block(c,0,-.35,0,width+.38,.66,width+.38,f,.11)
  p.block(c,0,.31,0,width,h-.53,width,f,.13)
  p.block(c,0,h-.4,0,width+.24,.4,width+.24,f)
  solid(w.body,0,-.35,0,width,h+.35,width,f)
}
