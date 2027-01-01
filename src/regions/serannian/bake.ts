import { BoxGeometry, CylinderGeometry, Matrix4, type BufferGeometry } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import { needles, pavilions } from './perches.ts'
import { colour, join, oval, sheet, studio, tau, turn } from '../_lab-carved/kit.ts'

export const inputs = ['src/regions/_lab-carved/kit.ts','src/routes/places.ts']
const { sin, cos, PI } = Math
const pink=0xffb9b8, alabaster=0xffefe2, lilac=0x9d72a3, shadow=0x493161, rose=0xeb7984
const gilt=0xffb134, light=0xffdf8e, roof=0xe6899f
const vertical = { axis:[0,1,0] } as const

const box=(x:number,y:number,z:number,w:number,h:number,d:number) => new BoxGeometry(w,h,d).translate(x,y,z)
const slab=(c:number,x:number,y:number,z:number,w:number,h:number,d:number) => colour(box(x,y,z,w,h,d),c)
const wheel=(c:number,profile:number[][],n=24) => colour(turn(profile,n),c)

function crown(r:number,h:number,gold:boolean,n:number) {
  const profile = [[0,1],[.11,1.02],[.27,1.005],[.43,.932],[.56,.818],[.69,.65],[.78,.485],[.87,.26],[1,.046]]
  const parts = [
    wheel(gold ? gilt : roof,profile.map(([y,a])=>[y*h,a*r]),n*2),
    wheel(light,[[-.09*r,r],[-.04*r,r*1.08],[0,r*1.08],[.025*r,r]],n*2),
    wheel(gilt,[[h*.94,.19*r],[h,.069*r],[h+.07*r,.089*r],[h+.69*r,.009*r]],10),
    colour(oval(0,h+.18*r,0,.102*r,.136*r,.102*r,8),light),
  ]
  for (let i=0;i<n;i++) parts.push(colour(sheet(2,8,(u,v)=>{
    const [y,a]=profile[Math.round(v*8)]
    const angle=(i+.074*(u-.5))*tau/n
    const radius=(a+.023*sin(PI*u))*r
    return [radius*sin(angle),h*y,radius*cos(angle)]
  }),gold ? light : gilt))
  return join(parts)
}

function column(h:number,r:number) {
  const n=r<.25?6:10
  return join([
    wheel(alabaster,[[0,r*1.56],[.07*h,1.56*r],[.092*h,r],[.85*h,.77*r],[.93*h,1.48*r],[h,1.48*r]],n),
    wheel(gilt,[[.085*h,1.21*r],[.117*h,1.22*r],[.13*h,r]],n),
    wheel(gilt,[[.82*h,.79*r],[.85*h,1.02*r],[.88*h,.99*r],[.924*h,1.61*r],[.95*h,1.61*r]],n),
  ])
}

// A pointed arcade has a real reveal and a bright inner lip.
function arch(w:number,h:number,depth:number) {
  const n=w<4?8:14
  const a=(u:number)=>h*Math.pow(Math.abs(2*u-1),1.45)
  return join([
    ...[-1,1].flatMap(s=>[
      colour(sheet(n,1,(u,v)=>[s*(u-.5)*w,-a(u)*(1-v)+v*.58,s*depth*.5]),pink),
      colour(sheet(n,1,(u,v)=>[s*(u-.5)*w,-a(u)+v*.16,s*(depth*.5+.044)]),gilt),
    ]),
    colour(sheet(n,1,(u,v)=>[(u-.5)*w,-a(u),(v-.5)*depth]),lilac),
    slab(alabaster,0,.64,0,w,.26,depth*1.35),
  ])
}

function rotunda(r:number,h:number,n:number,gold:boolean) {
  const parts=[
    wheel(rose,[[-h*.7,.42*r],[-h*.26,r],[0,r]],n*2),
    wheel(alabaster,[[-.42,r],[0,1.13*r],[.34,1.13*r],[.57,r]],n*2),
    wheel(shadow,[[0,.37*r],[.16*h,.37*r],[.18*h,.34*r],[h,.34*r]],n),
    wheel(gilt,[[.16*h,.38*r],[.18*h,.38*r]],n),
    wheel(lilac,[[-h*.78,.01*r],[-.31*h,.87*r]],n),
    wheel(pink,[[h-.5,r],[h,r*1.13],[h+.52,1.13*r],[h+.74,.98*r],[h+r*.24,.98*r]],n*2),
    wheel(gilt,[[h+.2,1.14*r],[h+.39,r*1.14]],n*2),
    crown(r*.99,r*1.18,gold,n).translate(0,h+r*.24,0),
  ]
  const a=tau/n
  const pillar=column(h,r*.052), span=arch(r*2*sin(a/2),h*.36,r*.103)
  for(let i=0;i<n;i++) {
    parts.push(pillar.clone().translate(0,0,r).rotateY(a*i))
    parts.push(span.clone().translate(0,h-.54,r*cos(a/2)).rotateY(a*(i+.5)))
  }
  return join(parts)
}

function spire() {
  return join([
    wheel(pink,[[-14,.06],[-6,3.4],[1,4.3],[5,4.3],[9,2.7],[27,2.33],[28,3.67],[30,3.67],[31,2.2],[40,1.98]],16),
    ...[6,28,39].map((y,i)=>wheel(gilt,[[0,2.35],[1,i===2?3:4.12],[1.45,i===2?3:4.12]],16).translate(0,y,0)),
    rotunda(2.68,5.88,8,true).translate(0,40,0),
    ...Array.from({length:8},(_,i)=>slab(lilac,0,18,2.52,.51,16,.22).rotateY(i*tau/8)),
  ])
}

export const bake: Bake = async ctx => {
  const { show,profile }=studio(ctx)
  const rng=random('the windward stair')
  const floors: BufferGeometry[]=[], walls: BufferGeometry[]=[], collision: BufferGeometry[]=[]
  const towers: Matrix4[]=[], temples: Matrix4[]=[], braziers: Matrix4[]=[]
  const colonnade: Matrix4[]=[], rails: Matrix4[]=[], bays: Matrix4[]=[]
  const at=(x:number,y:number,z:number,scale=1,sy=scale) =>
    new Matrix4().makeScale(scale,sy,scale).setPosition(x,y,z)
  function paving(name:string) {
    ctx.mesh({name,geometry:join(floors),tone:1,ink:0,position:[0,0,0]})
  }
  function repeat(name:string,g:BufferGeometry,list:Matrix4[]) {
    ctx.mesh({name,geometry:strokes(g,vertical),tone:1,ink:0,position:[0,0,0]},{ repeated:true })
    ctx.place(name,list)
  }
  function court(x:number,y:number,z:number,w:number,d:number) {
    // Only the perimeter of each marble course is exposed.
    function course(c:number,top:number,bottom:number) {
      const g=slab(c,x,y-(top+bottom)/2,z,w,bottom-top,d)
      const a=g.index!.array
      g.setIndex([...a.slice(0,12),...a.slice(24)])
      floors.push(g)
    }
    course(0xf09aa2,1.5,10.6)
    course(0xb8495f,.95,1.5)
    course(gilt,.82,.95)
    course(alabaster,0,.82)
    floors.push(colour(sheet(1,1,(u,v)=>[x+w*(u-.5),y,z+d*(.5-v)]),alabaster),
      colour(sheet(1,1,(u,v)=>[x+w*(u-.5),y-10.6,z+d*(v-.5)]),pink))
    collision.push(box(x,y-1.5,z,w,3,d))
    for(let i=-w/2+4;i<w/2;i+=8) floors.push(slab(0xe9a13a,x+i,y+.012,z,.07,.025,d))
    for(let i=-d/2+4;i<d/2;i+=8) floors.push(slab(0xe9a13a,x,y+.013,z+i,w,.027,.07))
  }
  function parapet(x:number,y:number,z:number,n:number,side=false) {
    const len=n*2
    for(let i=0;i<n;i++) rails.push(new Matrix4().makeRotationY(side?PI/2:0)
      .setPosition(x+(side?0:i*2),y,z+(side?i*2:0)))
    const a=x+(side?0:n-1), b=z+(side?n-1:0)
    collision.push(box(a,y+.52,b,side?.48:len,1.04,side?len:.48))
  }

  for(const s of [-1,1]) {
    court(7*s,0,-1,8,42)
    const gangway=box(0,0,0,3.31,.16,1.54).rotateZ(-s*.34).translate(s*4.23,.477,3.21)
    floors.push(colour(gangway,0xa15433))
    collision.push(gangway.clone().deleteAttribute("color"))
    for(const end of [1,-1]) floors.push(colour(box(0,0,0,3.33,.09,.066)
      .rotateZ(-s*.34).translate(s*4.23,.59,3.21+.72*end),gilt))
    parapet(10.76*s,0,-20,20,true)
    parapet(4*s-3,0,19.65,4)
    court(56*s,0,-47,72,24)
    court(42*s,0,-73,46,32)
    court(83*s,0,-3,13,66)
    parapet(s*56-35,0,-35.3,36)
    for(let i=0;i<6;i++) {
      const x=s*(25+12*i)
      temples.push(at(x,2,-50,1.03+rng()*.4,1+rng()*.81))
      if(i===1) towers.push(at(x,0,-60,.79))
    }
    towers.push(at(83*s,0,14,.87),at(42*s,0,-72,1.07))
    paving(s===1?'sky-quay':'west-quay')
    floors.length=0
  }
  court(0,0,-30,46,16)
  court(0,12,-68,48,12)
  paving('lower-landing')
  floors.length=0
  court(0,24,-119,86,42)
  court(0,24,-155,120,34)
  paving('upper-landing')
  floors.length=0
  for(let i=0;i<2;i++) {
    const z=-38-36*i,y=12*i
    for(let step=0;step<60;step++) {
      floors.push(slab(step%5 ? 0xcb6474 : 0xd98a5c,0,y+.2*step+.09,z-.4*step-.2,15,.22,.41))
      floors.push(slab(alabaster,0,y+.2*step+.196,z-.4*step-.19,15,.03,.43))
    }
    collision.push(new BoxGeometry(15,1,Math.hypot(24,12)+.7).rotateX(Math.atan(.5)).translate(0,y+5.5,z-12))
    for(const s of [-1,1]) {
      const angle=Math.atan(.5)
      walls.push(colour(box(0,0,0,1,3,27).rotateX(angle).translate(s*7.8,y+5.5,z-12),pink),
        colour(box(0,0,0,1.2,.19,27).rotateX(angle).translate(s*7.8,y+7,z-12),gilt))
      collision.push(box(0,0,0,1,2,27).rotateX(angle).translate(s*7.8,y+6,z-12))
      for(let j=0;j<5;j++) {
        const h=y+3*j
        braziers.push(at(9.7*s,h,z-6*j,.96))
        walls.push(slab(0xc25468,s*11,h-1.5,z-6*j,6,3,6),slab(alabaster,s*11,h+.03,z-6*j,6.1,.16,6.1),slab(gilt,s*11,h-.14,z-6*j,6.16,.14,6.16))
      }
    }
  }
  for(const s of [-1,1]) {
    towers.push(at(16*s,0,-28,.46),at(35*s,24,-124,.82))
    for(let j=0;j<6;j++) {
      const z=-102-6*j
      colonnade.push(at(16*s,24,z))
      collision.push(box(16*s,29,z,1.16,10,1.16))
      if(j<5) bays.push(new Matrix4().makeRotationY(PI/2).setPosition(16*s,34,z-3))
    }
    parapet(s*15-7,0,-37.68,8)
    parapet(s*15-8,12,-73.65,9)
    parapet(s*23.7,12,-72,5,true)
    parapet(s*26-16,24,-98.48,17)
    parapet(42.66*s,24,-137,20,true)
    parapet(s*15-8,12,-62.5,9)
  }
  const palace=join([
    rotunda(25,28,20,false),rotunda(14.4,19,16,true).translate(0,44,0),
    wheel(pink,[[-9,24],[0,24],[.6,23],[1,23],[1.5,21]],40),
  ])
  show('palace-of-the-west-wind',palace,vertical,1,0,[0,24,-158])
  collision.push(new CylinderGeometry(21,21,36,24).translate(0,41,-158))
  for(const [x,y,z,scale,needle,tall] of pavilions) {
    temples.push(at(x,y,z,scale))
    if(needle) towers.push(at(x,y,z-8,needle,tall))
  }
  for(const [i,[x,y,z]] of needles.entries()) towers.push(at(x,y,z,.79,1.91-.22*(i%3)))
  for(const s of [-1,1]) for(let i=0;i<3;i++) temples.push(at(s*(31+27*i),24,-143,1.7))
  repeat('pinnacles',spire(),towers)
  repeat('wind-temples',rotunda(3.36,6.1,8,false),temples)
  repeat('braziers',join([column(3.3,.48),crown(.76,1.17,true,8).translate(0,3.32,0)]),braziers)
  repeat('peristyle',column(10,.56),colonnade)
  repeat('arches',arch(6,4.16,.85),bays)
  repeat('balustrade',join([column(1,.13),slab(pink,0,.1,0,2,.19,.44),
    slab(gilt,0,1.03,0,2,.11,.34),slab(alabaster,0,1.12,0,2,.1,.35)]),rails)
  paving('marble-stair')
  ctx.mesh({name:'wings-of-the-stair',geometry:join(walls),tone:1,ink:0,position:[0,0,0]})
  for(const m of towers.concat(temples)) {
    const radius=m.elements[0]*(towers.includes(m)?4.3:3.34)
    collision.push(new CylinderGeometry(radius,radius,23,12)
      .translate(m.elements[12],m.elements[13]+6,m.elements[14]))
  }
  ctx.collider('windward-stair',join(collision))
  profile(join([new CylinderGeometry(15,32,71,12).translate(0,56,-158),
    box(0,4,-101,180,15,77),...towers.map(m=>new CylinderGeometry(.49,4,50,4,1,true).translate(0,23,0).applyMatrix4(m))]))
}
