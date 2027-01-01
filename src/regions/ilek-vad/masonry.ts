import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, pi, pose, repeat, show, skyline, solid, Stone, type Frame, type P, type Paint } from '../_kit-baharna/stone.ts'

export const sides=[-1,1]
export const pearl=0xe4c7af, gilt=0xecaf60, basalt=0x443646, lead=0x4f4762, wing=0x765569
export const slate:Paint=[0x685572,2], wall:Paint=[0xb49a9d,1], floor:Paint=[0x907786,2]
export const amber:Paint=[0xffc17c,5], opal:Paint=[0xbaf6ea,6]
export const column:Paint=[0x68546b,1]

export class Palace {
  body=new Body()
  stone=new Stone()
  city=new Stone()
  towers=new Stone()
  far=new Stone()
  skyline=new Stone()
  lamps:Matrix4[]=[]
  capitals:Matrix4[]=[]
  fires:P[]=[]
  rng=random('The glass headlands')

  lamp(x:number,y:number,z:number,s=1) {
    this.lamps.push(pose(x,y,z,0,s))
    this.fires.push([x,y+1.84*s,z])
  }

  slab(m:Stone,c:Paint,x:number,y:number,z:number,w:number,h:number,d:number,f?:Frame) {
    m.box(c,x,y,z,w,h,d,f)
    solid(this.body,x,y,z,w,h,d,f)
  }

  bake(ctx:BakeContext) {
    const stem=new Stone()
    stem.lathe(lead,0,0,[[0,.41],[.17,.41],[.27,.26],[.44,.2],[1.23,.124],[1.46,.36],[1.57,.31]],8)
    stem.lathe(gilt,0,0,[[1.51,.41],[1.63,.34],[1.66,.28]],8)
    stem.lathe(gilt,0,0,[[2.06,.33],[2.12,.35],[2.29,.14],[2.53,.033]],8)
    for(let j=0;j<4;j++) {
      const a=pi*j/2
      stem.rod(lead,[.26*Math.cos(a),1.6,.26*Math.sin(a)],[.26*Math.cos(a),2.1,.26*Math.sin(a)],.03,4)
    }
    repeat(ctx,'lanterns',stem,this.lamps,108)
    const caps=new Stone()
    caps.lathe(gilt,0,0,[[0,1],[.36,1.2],[.49,1.01],[.63,1.27],[1.07,1.38],[1.21,1.36]],10)
    repeat(ctx,'capitals',caps,this.capitals)
    const lights=new Stone()
    for(const [i,[x,y,z]] of this.fires.entries()) {
      const r=this.lamps[i].elements[5]*.25
      lights.lathe(amber,x,z,[[y-r,r*.77],[y,r*1.08],[y+r,r*.75]],6)
    }
    lamplight(ctx,this.fires,305,16,.8)
    show(ctx,'lamps',lights)
    show(ctx,'causeways',this.stone)
    show(ctx,'headlands',this.far)
    ctx.collider('promontory',this.body.geometry())
    skyline(ctx,this.skyline)
  }
}

export function lamplight(ctx:BakeContext,fires:P[],dx:number,dz:number,scale:number) {
  const map=new Uint8Array(500*500*4)
  for(const [x,y,z] of fires) {
    const u=(x+dx)*scale, v=(z+dz)*scale
    for(let j=Math.floor(v)-12;j<=v+12;j++) for(let i=Math.max(0,Math.floor(u)-12);i<=u+12;i++) {
      const level=Math.round(242*Math.exp(-.26*Math.hypot(i-u,j-v)))
      const k=(j*500+i)*4
      if(level>map[k]) {
        map[k]=level
        map[k+1]=Math.round(y*255/350)
      }
    }
  }
  ctx.texture('lamplight',500,500,map)
}

// Each archivolt has an intrados, two springing faces and an independent gilded lip.
export function arch(m:Stone,f:Frame,r:number,spring:number,h:number,top:number,depth:number,col:Paint,trim:number,n=10) {
  const q=(i:number,b:number,z:number)=>{
    const a=i*pi/n
    return f((r+b)*Math.cos(a),spring+(h+b)*Math.sin(a)*(1-.23*Math.abs(Math.cos(a))),z)
  }
  const d=depth/2
  for(let i=0;i<n;i++) {
    const j=i+1
    m.quad(lead,q(i,0,-d),q(j,0,-d),q(j,0,d),q(i,0,d))
    for(const k of sides) {
      const z=k*d
      m.quad(col,q(i,0,z),q(j,0,z),f(r*Math.cos(pi*j/n),top,z),f(r*Math.cos(pi*i/n),top,z))
      if(trim) {
        const v=z+k*trim*.38, w=trim*(i===n/2||j===n/2?1.19:1)
        m.quad(i%3?pearl:gilt,q(i,0,v),q(i,w,v),q(j,w,v),q(j,0,v))
        m.quad(wing,q(i,w,z),q(j,w,z),q(j,w,v),q(i,w,v))
        m.quad(lead,q(i,0,z),q(j,0,z),q(j,0,v),q(i,0,v))
      }
    }
  }
  m.quad(col,f(-r,top,d),f(r,top,d),f(r,top,-d),f(-r,top,-d))
}

export function arcade(t:Palace,m:Stone,x:number,y:number,z:number,yaw:number,n:number,pitch:number,h:number,d:number) {
  const f=at(x,y,z,yaw), w=pitch*.165
  for(let i=0;i<=n;i++) {
    const u=(i-n/2)*pitch
    const [a,b,c]=f(u,0,0)
    t.slab(m,column,u,-.08,0,w,h,d,f)
    m.box(pearl,u,.05,0,w+.45,.47,d+.33,f)
    m.box(gilt,u,h*.49,0,w+.42,.29,d+.39,f)
    t.capitals.push(pose(a,b+h*.44,c,0,w*.56))
    if(i===n) break
    const p=f(u+pitch/2,0,0)
    arch(m,at(...p,yaw),(pitch-w)/2,h*.52,h*.36,h,d,wall,w*.25)
    t.body.quad(f(u,h*.83,-d/2),f(u,h*.83,d/2),f(u+pitch,h*.83,d/2),f(u+pitch,h*.83,-d/2))
  }
  t.slab(m,lead,0,h-.02,0,n*pitch+w+.44,.49,d+.57,f)
  m.box(gilt,0,h+.23,0,n*pitch+w+.55,.1,d+.64,f)
}

export function lancets(m:Stone,col:number,f:Frame,w:number,h:number,bays:number,rows:number,seed:number,door=false) {
  const p=(u:number,v:number)=>f(w*(u/bays-.5),h*v/rows,0)
  const pane=(l:number,r:number,b:number)=>m.face([col,3,.68+seed*.32],
    [p(l,b),p(r,b),p(r,rows),p(l,rows)],[[l,b],[r,b],[r,rows],[l,rows]])
  if(!door) return pane(0,bays,0)
  const a=1.55*bays/w
  pane(0,bays/2-a,0)
  pane(bays/2+a,bays,0)
  pane(bays/2-a,bays/2+a,5.42*rows/h)
}
