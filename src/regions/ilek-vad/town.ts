import { at, half, pi, solid, Stone, type P, type Paint, type Point } from '../_kit-baharna/stone.ts'
import { amber, arcade, arch, basalt, column, floor, gilt, lancets, lead, opal, type Palace, pearl, sides, slate, wall, wing } from './masonry.ts'
import { cliffTop, rim, street } from './plan.ts'

const stone=[0xc6a6a5,0xad7f80,0xdbc1ae,0x997893,0xc89989]
const roofs=[0x514169,0x453355,0x7c4859,0x604062]

function turret(t:Palace,x:number,y:number,z:number,r:number,h:number,spire:number,main=false) {
  // From the water one sees the town over the whole height of the glass. It has to stand tall.
  if(h>40) { r*=1.18; h*=1.42; spire*=1.45 }
  const m=t.towers, rng=t.rng
  const n=main?12:8, skin=stone[Math.floor(5*rng())], roof=roofs[Math.floor(4*rng())]
  const a=pi/n, w=2*r*Math.sin(a), lip=r*Math.cos(a)
  const top=y+h, base=top-spire, shaft=base-y-(main?13:7)
  const ring=(c:Paint,profile:Point[])=>m.lathe(c,x,z,profile,n)
  const b=y+shaft
  ring(lead,[[y-.57,1.13*r],[y+.54,1.13*r],[y+1.21,r]])
  ring(wing,[[b-.6,r*.99],[b+.24,r*1.14],[b+.78,r*1.14]])
  ring(gilt,[[b+.28,r*1.15],[b+.51,r*1.16]])
  for(let i=0;i<n;i++) {
    const yaw=(i+.5)*2*a
    const f=at(x,y,z,yaw),p=f(0,.92,lip)
    lancets(m,skin,at(...p,yaw),w,shaft-1,main?2:1,Math.max(1,Math.round(shaft/8.4)),rng())
    const post=f(-w/2,0,lip)
    m.rod(column,post,f(-w/2,shaft,lip),main?.49:.26,5)
    t.body.quad(f(-w/2,-.3,lip),f(w/2,-.3,lip),f(w/2,shaft,lip),f(-w/2,shaft,lip))
    const upper=base-b
    m.box([skin,1],-w/2,shaft+.74,lip,w*.24,upper-.7,w*.3,f)
    const frame=at(...f(0,shaft,lip),yaw)
    arch(m,frame,w*.385,upper*.54,upper*.33,upper,w*.305,wall,0,6)
    if(main||i%2===0) t.lamp(...f(0,shaft+.77,lip*.66),main?1.7:1)
  }
  ring(lead,[[base-.08,r*1.04],[base+.59,r*1.28],[base+1.13,r*1.29]])
  ring(gilt,[[base+.81,r*1.32],[base+1.04,r*1.32]])
  ring([roof,7],[[base+1.11,r*1.28],[base+spire*.2,r*.93],[top-spire*.3,r*.3],[top,.16]])
  ring(gilt,[[top-.93,.34],[top-.22,.22],[top+.34,.41],[top+2.38,.038]])
  for(let i=0;i<n;i++) {
    const f=at(x,base,z,2*a*i)
    m.rod(wing,f(0,1.02,r*1.27),f(0,spire*.2,r*.93),.103,4)
    m.rod(wing,f(0,spire*.2,r*.93),f(0,spire*.7,r*.31),.094,4)
    if(main && i%2) {
      const [a,,c]=f(0,0,r*1.12)
      m.lathe(lead,a,c,[[base-4,.48],[base+1,1.03],[base+3,.72],[base+9,.08]],6)
    }
  }
  t.body.fan(Array.from({length:n},(_,i)=>[x+r*Math.sin(i*a*2),y+shaft,z+r*Math.cos(i*a*2)]))
  t.far.lathe([skin,3],x,z,[[y-1,r],[base,r*1.11],[base+1,r*1.3],[top,.23]],7)
  if(h>100) t.skyline.lathe(skin,x,z,[[y-1,r*1.24],[base,r*1.26],[top,.62]],4)
}

// A hipped roof with a broken eave. The windows belong to the recessed wall behind the arcade.
function house(t:Palace,x:number,y:number,z:number,w:number,d:number,h:number,front:number) {
  const rng=t.rng, m=t.city
  const skin=stone[Math.floor(rng()*5)],roof=roofs[Math.floor(rng()*4)]
  const high=3+rng()*4.7
  solid(t.body,x,y-.82,z-front*.79,w,h+.87,d-1.58)
  for(const k of sides) for(const end of [true,false]) {
    const a=end?x:x+k*w/2, b=end?z+k*d/2:z
    const yaw=end?(k<0?pi:0):k*half
    const width=end?w:d, n=2*Math.floor(width/9)+1
    const door=end && k===front
    const f=at(a,y-.41,b,yaw), sy=Math.round(h/4.35)
    lancets(m,skin,f,width,h+.41,n,sy,rng(),door)
    if(door) {
      for(const s of sides) {
        solid(t.body,s*(w+3.08)/4,0,-.79,w/2-1.54,h,1.58,f)
        m.box(column,1.77*s,.29,-.35,.48,5.11,2.51,f)
        m.box(gilt,1.77*s,3.38,.42,.62,.29,1.24,f)
        m.box(0x572f37,s*.77,.38,-1.62,1.51,4.9,.17,f)
        m.box(gilt,s*.18,1.3,-1.48,.074,.81,.1,f)
        m.box(amber,s*.75,3.63,-1.52,.57,.6,.065,f)
        t.lamp(...f(2.7*s,.47,1.38))
      }
      arch(m,at(...f(0,0,-.33),yaw),1.54,3.4,1.4,5.4,2.51,wall,.27)
      m.box(lead,0,5.37,.46,4.62,.32,1.32,f)
    }
    const spacing=width/n
    for(let i=0;i<n;i++) {
      const u=(i+.5)*spacing-width/2
      if(door && i===Math.floor(n/2)) continue
      const level=(h+.41)/sy
      m.box(pearl,u,.23*level,.13,spacing*.57,.18,.48,f)
      for(const s of sides) m.box(lead,u+s*.236*spacing,level*.25,.08,.15,level*.5,.22,f)
    }
  }
  m.box(lead,x,y-.73,z,w+.54,.85,d+.54)
  m.box(wing,x,y+h-.45,z,w+.49,.53,d+.49)
  m.box(pearl,x,y+h,z,w+1,.28,d+1)
  const rim=(r:number,s:number,k:number):P[]=>[[x-r,k,z+s],[x+r,k,z+s],[x+r,k,z-s],[x-r,k,z-s]]
  const low=rim(w*.5+.86,d*.5+.86,y+h+.25),upper=rim(w*.3,d*.08,y+h+high)
  m.band([roof,7],low,upper)
  m.box(gilt,x,y+h+high-.04,z,w*.65,.31,d*.165)
  t.far.box(skin,x,y-1,z,w,h+1,d)
  t.far.band(roof,low,upper)
}

function streets(t:Palace) {
  const m=t.city
  // The buildings stop well short of the mountain. Both side lanes open onto the brow.
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const x=s*[45,126,207][i], z=[315,318,322][i]
      house(t,x,rim,z,47,30,12+Math.floor(t.rng()*3)*4,-1)
      arcade(t,m,x,rim,z-21,0,5,8.35,10,2.2)
      for(const k of sides) {
        const a=x+k*22
        turret(t,a,rim,z+9,4+t.rng()*2.5,32+t.rng()*20,10+5*t.rng())
        t.lamp(a,rim,z-24,1.32)
      }
      if(i===2) continue
      house(t,x,rim,367,44,24,15+6*t.rng(),1)
      turret(t,x+13*s,rim,355,4.66,43+14*t.rng(),15)
    }
    for(let i=0;i<2;i++) {
      const x=s*(38+i*59)
      house(t,x,226,464,39,24,15+7*t.rng(),1)
      turret(t,x+s*15,226,475,6.4,56+t.rng()*19,17)
      t.lamp(x,226,484,1.32)
    }
    for(let i=0;i<5;i++) {
      const x=s*10,z=386+i*13.74
      t.lamp(x,street(z),z,1.39)
    }
    turret(t,s*18,226,511,7,54+9*s,18)
    turret(t,s*37,rim,269,7.5,65+s*11,17,true)
    turret(t,s*162,rim,274,6.1,47-s*8,13)
    const a=s*234
    turret(t,a,rim,cliffTop(a)+22,6,59+6*s,19)
    arcade(t,m,s*99,rim,391,0,5,9,13.5,3.4)
  }
  // Houses crowd the brow itself, their lit fronts over the sea.
  for(const [x,w,h] of [[205,25,29],[245,18,18],[268,22,24]]) for(const s of sides) {
    const z=cliffTop(s*x)+18
    house(t,s*x,rim,z,w,17,h,-1)
    turret(t,s*x+w*.42*s,rim,z+6,3.5+t.rng(),h+20+16*t.rng(),11)
  }
  arcade(t,m,0,226,511,0,1,22,22,4.3)
  arcade(t,m,-82,rim,278,0,6,8.7,12.7,2.9)
  arcade(t,m,93,rim,279,0,7,8.5,9.3,3.1)
  for(const [x,z,r,h,s] of [[-93,366,12.5,108,25],[-73,376,6.6,71,23],[-114,361,5.9,58,19],
    [94,338,10,87,28],[107,346,4.6,51,15],[-157,338,8,69,19],[186,342,6.7,53,17]])
    turret(t,x,rim,z,r,h,s,h>80)
  for(const s of sides) for(const x of [7,67,98,148]) t.lamp(s*x,rim,342,1.2)
  keep(t)
}

// The round keep over all roofs: three drums, each with its ring of lit arches.
function keep(t:Palace) {
  const m=t.towers, x=-205,z=440,n=20
  let y=226
  for(const [r,h,bays] of [[34,44,2],[25,38,2],[16,46,1]]) {
    const a=pi/n, w=2*r*Math.sin(a), lip=r*Math.cos(a)
    m.lathe(lead,x,z,[[y-.5,r*1.05],[y+1.4,r*1.05],[y+2.2,r]],n)
    for(let i=0;i<n;i++) {
      const f=at(x,y,z,(i+.5)*2*a)
      lancets(m,stone[i%5===0 ? 2 : 0],at(...f(0,0,lip),(i+.5)*2*a),w,h-12,bays,Math.round((h-12)/8.5),t.rng())
      m.rod(column,f(-w/2,0,lip),f(-w/2,h-2,lip),.55,6)
      arch(m,at(...f(0,h-12,lip-1.2),(i+.5)*2*a),w*.36,5.2,3.6,11,2.4,wall,.4,8)
      m.lathe(amber,...spot(f(0,0,lip-4)),[[y+h-11,.5],[y+h-9.6,.62],[y+h-7.6,.1]],6)
    }
    m.lathe(lead,x,z,[[y+h-12.6,r*1.02],[y+h-12,r*1.05],[y+h-11.7,r*1.05],[y+h-11.6,r*.66]],n)
    m.lathe(wing,x,z,[[y+h-11.8,r*.7],[y+h-1,r*.7]],n)
    m.lathe(lead,x,z,[[y+h-1.2,r*1.02],[y+h,r*1.1],[y+h+1.3,r*1.1]],n)
    m.lathe(gilt,x,z,[[y+h+.5,r*1.112],[y+h+.9,r*1.112]],n)
    solid(t.body,x,y-1,z,1.5*r,h,1.5*r)
    t.far.lathe([stone[0],3],x,z,[[y-1,r],[y+h+1,r*1.08]],8)
    t.skyline.lathe(stone[0],x,z,[[y-1,r],[y+h+1,r*1.08]],6)
    y+=h
  }
  m.lathe([roofs[0],7],x,z,[[y+1.2,17.4],[y+9,12.5],[y+22,4.4],[y+34,.2]],n)
  m.lathe(gilt,x,z,[[y+33,.6],[y+35,.9],[y+36,.4],[y+41,.05]],8)
  t.far.lathe([roofs[0],3],x,z,[[y+1,17],[y+34,.2]],8)
  t.skyline.lathe(roofs[0],x,z,[[y+1,17],[y+34,.6]],6)
  for(let i=0;i<4;i++) {
    const a=i*half+.6
    turret(t,x+31*Math.sin(a),226,z+31*Math.cos(a),4.4,62+7*i,16)
  }
}
const spot=([a,,c]:P)=>[a,c] as const

function paving(t:Palace) {
  const m=t.city
  const row=(x:number,z:number):P=>[x,street(z)+.019,z]
  for(const [z,b] of [[372,400],[400,444],[444,534]]) {
    const a=row(-292,z),c=row(292,z),d=row(292,b),e=row(-292,b)
    m.quad(floor,a,e,d,c)
    t.body.quad(a,e,d,c)
    for(const s of sides) {
      const x=292*s
      m.quad(basalt,row(x,z),row(x,b),[x,197,b],[x,197,z])
    }
  }
  for(const x of [-291,291]) t.slab(m,column,x,207,396,2,15.47,48)
  for(let i=0;i<8;i++) t.lamp(-65+18*i,226,502)
  const s=t.skyline
  s.box(wing,0,214,365,416,23,100)
  t.far.box(wing,0,201,424,582,21,163)
}

// The back of the seat is one continuous shell of opal folded into five lobes.
function seat(t:Palace,m:Stone) {
  const x=-95,z=222
  const rings:Point[]=[[-26,23],[58,14],[119,18],[165,11],[197,12],[206,16],[214,23],[219,26],[222.13,26]]
  m.lathe(column,x,z,rings,14)
  m.lathe(gilt,x,z,[[218,25.75],[218.9,26.27],[219.2,26.34]],14)
  m.lathe(slate,x,z,[[221.6,26.48],[222.14,26.33]],14)
  solid(t.body,x,205,z,31,17.125,33)
  t.body.fan(Array.from({length:14},(_,i)=>[x+26.33*Math.sin(i*pi/7),222.14,z+26.33*Math.cos(i*pi/7)]))
  for(const k of sides) {
    turret(t,x+k*18,222.14,z,3.75,29,8)
    for(const a of [.45,.83,1.17,2.12,2.56]) t.lamp(x+k*23*Math.sin(a),222.14,z+23*Math.cos(a),1.23)
  }
  for(let i=0;i<9;i++) {
    const radius=10-i*.54
    const y=222.14+i*.183
    m.lathe(i%3?wall:pearl,x,z,[[y-.01,radius],[y+.183,radius]],24)
    t.body.fan(Array.from({length:24},(_,j)=>[x+radius*Math.sin(j*pi/12),y+.183,z+radius*Math.cos(j*pi/12)]))
  }
  const y=223.787
  t.slab(m,opal,x,y,z,2.44,.65,1.48)
  m.box(gilt,x,y+.06,z,2.54,.13,1.57)
  m.box(pearl,x,y+.61,z,2.49,.11,1.54)
  for(const s of sides) {
    m.box(opal,x+s*1.05,y+.66,z,.34,.62,1.6)
    m.lathe(gilt,x+s*1.05,z+.77,[[y+.15,.16],[y+1.21,.12],[y+1.29,.18],[y+1.41,.08]],8)
    m.rod(gilt,[x+s*1.05,y+1.28,z+.7],[x+s*1.05,y+1.52,z-.57],.083)
  }
  const point=(u:number,h:number,d:number):P=>[x+u*(1+.22*h),y+.71+h*(3.18-.91*u*u+.15*Math.cos(u*14)),z-.63-.31*h+u*u*.24+d]
  for(let i=0;i<32;i++) {
    const a=(i-16)/14,b=a+1/14
    const p=point(a,1,0),q=point(b,1,0)
    for(const d of [0,-.24]) m.quad(opal,point(a,0,d),point(b,0,d),point(b,1,d),point(a,1,d))
    m.quad(gilt,p,q,point(b,1,-.24),point(a,1,-.24))
    if(i%4===0) m.rod(gilt,point(a,0,.023),p,.042)
    m.rod(gilt,p,q,.064)
  }
  solid(t.body,x,y+.65,z-.61,2.5,2.8,.51)
}

export function town(t:Palace) {
  const throne=new Stone()
  paving(t)
  streets(t)
  seat(t,throne)
  return throne
}
