import { BufferGeometry, Color, Float32BufferAttribute, Matrix4 } from 'three'
import { mending } from '../sunset-city/mend.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { horizon, repeat, tau } from '../_kit-coast/form.ts'
import { Body, Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { distant, footprint, House, houses, meeting, near } from '../sunset-city/houses.ts'
import { plant, type Tree } from '../sunset-city/trees.ts'
import { bridge } from '../sunset-city/marble.ts'
import { noise, wide } from '../sunset-city/plan.ts'
import { far, hill, leaving, room, shore, tide, window as light } from './plan.ts'

export const inputs=['src/regions/_kit-oukranos/stone.ts','src/regions/_kit-coast/form.ts','src/regions/sunset-city/{houses,marble,plan,mend,trees}.ts','src/terrain/decks.ts']
const plaster=0,plank=1,beam=2,white=3,wool=4,linen=5,brass=7,hide=8,rag=9
const cream=0xe9d3aa

// Everything within arm's reach of a bed remembered from childhood.
function chamber() {
  const m=new House('garret'),{half:w,front:f,back:b,knee:k,ridge:r}=room
  m.inlay(plank,()=>{
    const n=22
    for(let i=0;i<n;i++) { const x=-w+(i+.5)*2*w/n; m.slab(i%3?0xa8794c:0x966a42,x,-.08,0,2*w/n,.08,b-f,.006) }
    m.slab(0x966a42,leaving[0],-.08,b+1,1.5,.08,2.1,.006)
  })
  m.inlay(plaster,()=>{
    m.face(cream,[-w,0,b],[-w,0,f],[-w,k,f],[-w,k,b])
    m.face(cream,[w,0,f],[w,0,b],[w,k,b],[w,k,f])
    m.face(0xe2caa0,[-w,k,b],[-w,k,f],[0,r,f],[0,r,b])
    m.face(0xe2caa0,[w,k,f],[w,k,b],[0,r,b],[0,r,f])
    const top=(x:number)=>k+(r-k)*(1-Math.abs(x)/w)
    const {sill:s,h}=light,a=light.w/2,t=s+h
    const wall=(x:number,y:number,p:number,_:number,u:number,v:number,z:number,front:boolean)=>front ? m.face(cream,[x,y,z],[p,y,z],[p,v,z],[x,u,z]) : m.face(cream,[p,y,z],[x,y,z],[x,u,z],[p,v,z])
    // Window wall, then the wall with the door.
    wall(-w,0,-a,0,top(-w),top(-a),f,true); wall(a,0,w,0,top(a),top(w),f,true)
    wall(-a,0,a,0,s,s,f,true); wall(-a,t,0,0,top(-a),r,f,true); wall(0,t,a,0,r,top(a),f,true)
    const [d]=leaving,l=d-.58,e=d+.58,g=2.28
    wall(-w,0,0,0,top(-w),r,b,false); wall(0,0,l,0,r,top(l),b,false); wall(l,g,e,0,top(l),top(e),b,false); wall(e,0,w,0,top(e),top(w),b,false)
    m.face(0xc9ad80,[l,0,b],[l,0,b+2],[l,2.6,b+2],[l,2.6,b]); m.face(0xc9ad80,[e,0,b+2],[e,0,b],[e,2.6,b],[e,2.6,b+2])
    m.face(0xc9ad80,[e,0,b+2],[l,0,b+2],[l,2.6,b+2],[e,2.6,b+2]); m.face(0xc9ad80,[l,2.5,b],[l,2.5,b+2],[e,2.5,b+2],[e,2.5,b])
  })
  // Rafters, purlins and a tie the taller visitor learns to duck.
  const slope=Math.hypot(w,r-k),lean=Math.atan2(r-k,w)
  m.inlay(beam,()=>{
    for(const z of [-3.86,-2.3,-.75,.8,2.35,3.86]) for(const s of sides) {
      const at=new Matrix4().makeTranslation(s*w/2,(k+r)/2-.05,z).multiply(new Matrix4().makeRotationZ(-s*lean))
      m.at(at,()=>m.slab(0x8d6844,0,-.09,0,slope,.18,.15,.02))
      m.slab(0x8d6844,s*(w-.06),0,z,.15,k+.05,.15,.02)
    }
    m.slab(0x81603e,0,r-.24,0,.2,.22,b-f,.02)
    for(const s of sides) m.slab(0x81603e,s*(w-.05),k-.08,0,.16,.16,b-f,.02)
  })
  for(const s of sides) m.block(white,0xf0dfbf,s*(w-.025),0,0,.05,.18,b-f,.012)
  // Three sashes side by side look over the roofs.
  m.at(pose(0,0,f+.1),()=>{ for(const x of [-1,0,1]) m.sash(x*(light.w/3),light.sill,light.w/3-.1,light.h) })
  m.block(white,0xfbeccd,0,light.sill-.09,f+.17,light.w+.4,.07,.42,.02)
  m.block(white,0xfbeccd,0,light.sill-.2,f+.04,light.w+.2,.12,.08,.012)
  for(const s of sides) m.block(white,0xfbeccd,s*(light.w/2+.1),light.sill,f+.03,.18,light.h+.16,.08,.012)
  m.block(white,0xfbeccd,0,light.sill+light.h,f+.03,light.w+.42,.19,.09,.012)
  // Curtains drawn back.
  m.inlay(linen,()=>{ for(const s of sides) m.patch(0xf3dfc0,24,10,(u,v)=>{
    const h=v*2.25,x=light.w/2+.1+(u-.3)*(.62-.3*Math.sin(Math.min(1,v*1.7)*pi)*.9)
    return [s*x*(1),light.sill-.32+h,f+.2+.05*Math.sin(u*31+s)*(.6+.4*v)]
  }) })
  m.inlay(brass,()=>m.rod(0xc9a050,[-2,light.sill+1.97,f+.2],[2,light.sill+1.97,f+.2],.018))
  // The bed, just left.
  m.at(pose(-2.15,0,2.35),()=>{
    for(const x of sides) for(const z of sides) m.inlay(plank,()=>m.turn(0x6b4327,x*.62,z*1.08,[[0,.05],[.1,.045],[.3,.055],[.5,.045],[z>0?1.18:.88,.04],[z>0?1.24:.94,.065],[z>0?1.32:1.02,.02]],10))
    for(const z of sides) m.block(plank,0x6b4327,0,z>0?.5:.34,z*1.08,1.24,z>0?.6:.42,.05)
    for(const x of sides) m.block(plank,0x6b4327,x*.62,.3,0,.05,.2,2.1)
    m.inlay(linen,()=>{ m.slab(0xf6ecd8,0,.42,0,1.2,.22,2.08,.07); m.slab(0xfaf0de,.02,.62,.76,.86,.17,.44,.07) })
    // A patchwork thrown back by someone who has just got up.
    const quilt=[0xa8483c,0xe9d8b4,0x49627a,0xc79a52,0x6d7a52,0xe4c9a0]
    m.inlay(wool,()=>{ for(let i=0;i<6;i++) for(let j=0;j<8;j++) m.patch(quilt[(i*2+j*3+(i*j)%3)%6],2,2,(u,v)=>{
      const x=((i+u)/6-.5)*1.62,z=-1.1+(j+v)/8*1.62,over=Math.max(0,Math.abs(x)-.62)
      const fold=j>5?.10*Math.sin((j+v-6)/2*pi)*(1+.5*Math.sin(x*5)):0
      return [x-Math.sign(x)*over*.8,.665-over*1.9+.018*Math.sin(x*9+z*5)+fold,-z*1-.06]
    }) })
  })
  // Desk, books, a candle and a chair pushed back.
  m.at(pose(2.3,0,-2.35,-pi/2),()=>{
    m.block(plank,0x7d5030,0,.7,0,1.5,.05,.72)
    for(const x of sides) for(const z of sides) m.block(plank,0x7d5030,x*.66,0,z*.27,.07,.7,.07,.01)
    m.block(plank,0x7d5030,0,.56,.0,1.36,.14,.6)
    for(let i=0;i<8;i++) m.block(hide,[0x7a2f26,0x3f4f3b,0x8a6a3a,0x2f3f55][i%4],-.55+i*.062,.75,-.2,.05,.22+.05*((i*7)%3)/2,.17,.006)
    m.at(pose(.25,.75,.06,.3),()=>{ m.block(linen,0xf6ead0,0,0,0,.42,.025,.29,.006); m.block(hide,0x5a3a26,0,-.004,0,.45,.012,.32,.004) })
    m.inlay(brass,()=>m.turn(0xc9a050,.62,-.12,[[.75,.08],[.77,.08],[.79,.02],[.88,.02],[.9,.035],[.92,.018]],12))
    m.inlay(linen,()=>m.turn(0xf7eed8,.62,-.12,[[.92,.014],[1.05,.014],[1.05,.002]],8))
  })
  m.at(pose(1.35,0,-2.2,2),()=>{
    m.block(plank,0x6f4a2c,0,.43,0,.44,.04,.42)
    for(const x of sides) { for(const z of sides) m.inlay(plank,()=>m.rod(0x6f4a2c,[x*.21,0,z*.2],[x*.18,.44,z*.17],.02)); m.inlay(plank,()=>m.rod(0x6f4a2c,[x*.18,.45,-.18],[x*.2,.98,-.26],.018)) }
    for(const y of [.62,.78,.92]) m.block(plank,0x6f4a2c,0,y,-.21-(y-.45)*.14,.4,.07,.02,.006)
  })
  // The sea chest at the foot of the bed, a rug, a shelf of small things.
  m.at(pose(-2.25,0,.05,.06),()=>{ m.block(plank,0x5e4a38,0,0,0,.95,.42,.5); m.block(plank,0x6b5540,0,.42,0,1,.09,.54,.03); for(const x of [-.34,.34]) m.block(brass,0x8c7a58,x,.02,.0,.06,.5,.55,.008) })
  m.inlay(rag,()=>{ for(let i=0;i<9;i++) m.patch([0x9c4b3c,0xd9bd8c,0x4e6175,0xc48b4a,0x71764f][i%5],1,36,(u,v)=>{
    const q=(i+1-u)/9,a=v*tau; return [.1+1.15*q*Math.sin(a),.012+.004*Math.sin(u*pi),-.5-1.65*q*Math.cos(a)]
  }) })
  m.block(plank,0x7d5030,2.86,1.32,.7,.2,.03,1.3,.006)
  for(let i=0;i<9;i++) m.block(hide,[0x4b5a40,0x8a3a2c,0xa07a44,0x34465c][i%4],2.88,1.35,.2+i*.055,.15,.2+.03*(i%3),.045,.005)
  m.inlay(brass,()=>m.oval(0xc9a050,2.86,1.47,1.05,.09,.09,.09,12))
  // The door has been left open for the morning.
  m.at(pose(leaving[0]+.56,0,room.back-.06,-2.25+pi),()=>{ m.block(plank,0xd9c7a2,-.54,.01,0,1.06,2.22,.045,.01); m.inlay(brass,()=>m.oval(0xc9a050,-1,1.02,-.06,.035,.035,.035,8)) })
  for(const s of sides) m.block(white,0xf0dfbf,leaving[0]+s*.65,0,b-.03,.14,2.34,.07,.012)
  m.block(white,0xf0dfbf,leaving[0],2.3,b-.03,1.5,.16,.08,.012)
  return m
}

export const bake:Bake=async raw=>{
  const ctx=mending(raw)
  const rng=random('the real roofs'),body=new Body(),wood=new Map<Tree,Matrix4[]>([['elm',[]],['maple',[]]])
  const whole=(name:string,geometry:BufferGeometry)=>{ ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true}); ctx.place(name,[new Matrix4()]) }
  const garret=chamber()
  whole('room',garret.geometry())
  const {half:w,front:f,back:b,knee:k,ridge:r}=room,[d]=leaving
  body.box(0,-.4,.8,2*w+.4,.4,b-f+2.4)
  for(const s of sides) { body.box(s*(w+.1),0,0,.2,k,b-f); body.face(s<0?[[-w,k,b],[-w,k,f],[0,r,f],[0,r,b]]:[[w,k,f],[w,k,b],[0,r,b],[0,r,f]]) }
  body.box(0,0,f-.05,2*w,5,.3)
  body.box((-w+d-.58)/2,0,b+.1,w+d-.58,5,.2); body.box((w+d+.58)/2,0,b+.1,w-d-.58,5,.2); body.box(d,2.28,b+.1,1.2,3,.2)
  for(const s of sides) body.box(d+s*.68,0,b+1.1,.2,2.6,2)
  body.box(d,0,b+2.1,1.4,2.6,.2)
  body.box(-2.15,0,2.35,1.3,.66,2.25); body.box(2.3,0,-2.35,.72,.75,1.5); body.box(-2.25,0,.05,1,.5,.54); body.box(1.35,0,-2.2,.42,.45,.42)
  body.bake(ctx)

  // Streets run along the hill, each lower than the last, down to the water.
  const seats=new Map<string,Matrix4[]>(),kinds=['bow','federal','bow','gabled','bow','federal','saltbox']
  const add=(name:string,m:Matrix4)=>{ if(!seats.has(name)) seats.set(name,[]); seats.get(name)!.push(m) }
  const hearths:number[]=[]
  for(let row=0;row<9;row++) {
    const z=-13-row*21.5,odd=row%2
    for(let x=-150+rng()*6;x<150;) {
      const kind=kinds[Math.floor(rng()*kinds.length)],[w,,,ridge]=footprint[kind]
      if(rng()<.05) { x+=5; continue }
      const u=x+w/2,y=hill(u,z)
      if(Math.hypot(u-88,z+118)>24&&Math.hypot(u+44,z+104)>15&&!(Math.abs(u)<9&&row===0)) {
        // Backs and fronts alternate over the yards.
        add((row<3?'house-':'hill-')+kind,pose(u,y+.1-(row===0?1.5:0),odd?z:z-9,odd?0:pi))
        if(rng()<.3&&row<6) hearths.push(u,y+ridge+2.4,z-4.5,1)
      }
      x+=w+.05
    }
  }
  for(const [name,list] of seats) {
    const close=name.startsWith('house-')
    ctx.mesh({name,...(close?near:distant)(houses[name.split('-')[1]]),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:close?48:160}); ctx.place(name,list)
  }
  repeat(ctx,'house-meeting',meeting(),[pose(-44,hill(-44,-104)+.3,-96,.5)],96)
  const smoke=new Float32Array(hearths)
  ctx.texture('hearths',4,smoke.length/4,new Uint8Array(smoke.buffer))

  // The State House on the crest. Its dome has been seen before.
  const s=new Stone('state house')
  s.at(pose(88,hill(88,-118)-1,-118,-.55),()=>{
    s.inlay(0,()=>{ s.slab(0xb35d45,0,0,0,40,13,17,.1); s.slab(0xb35d45,0,13,0,17,5,13,.1) })
    s.inlay(1,()=>{
      s.slab(0xf6e7ca,0,13,0,41,.7,18,.08); s.slab(0xf6e7ca,0,18,0,18,.7,14,.08)
      for(let i=0;i<10;i++) s.at(pose((i-4.5)*1.85,5.5,9.6),()=>s.column(0xfff2dc,.32,6.6,10))
      s.slab(0xf6e7ca,0,4.9,9.6,19,.6,3.4,.06); s.slab(0xf6e7ca,0,12,9.6,19.4,1.1,3.6,.06)
      s.turn(0xf6e7ca,0,0,[[18.7,6.2],[20.6,6.2],[20.8,6.6],[21.2,6.6],[21.2,5.9]],32)
      s.turn(0xf6e7ca,0,0,[[27,1.15],[29.6,1.1],[29.8,1.4],[30.1,1.4],[30.2,.7]],16)
    })
    s.inlay(2,()=>{ s.turn(0xffcf6a,0,0,Array.from({length:12},(_,i)=>[21.2+6*Math.sin(i/11*pi/2),6*Math.cos(i/11*pi/2)+.02]),36); s.turn(0xffcf6a,0,0,[[30.2,.8],[31.6,.12],[32.6,.02]],12) })
    s.inlay(6,()=>{ for(let i=0;i<10;i++) for(const y of [1.6,7.4]) s.at(pose((i-4.5)*3.9,y,8.56),()=>s.pane(0xffffff,.65,2.4,.65)) })
    s.inlay(1,()=>{ for(let i=0;i<10;i++) for(const y of [1.6,7.4]) s.at(pose((i-4.5)*3.9,y,8.5),()=>s.mould(0xfff2dc,.65,2.4,.65,.2,.14,8)) })
  })
  ctx.mesh({name:'state-house',geometry:s.geometry(),position:[0,0,0],ink:0,tone:1})
  repeat(ctx,'long-bridge',bridge(470,13,15,13),[pose(-88,tide+13,(shore+far)/2-4,pi/2+.22)],600)

  const xyz:number[]=[],uv:number[]=[],col:number[]=[],ink:number[]=[],c=new Color()
  const zs=[20,0,-20,-40,-60,-80,-100,-120,-140,-160,-180,-200,shore,shore-1,far+1,far,far-60,far-160,far-320,far-600,far-1000,far-1700],xs=[-2400,-1500,-950,-600,-380,-240,-160,-120,-80,-40,0,30,60,90,120,150,200,280,400,620,950,1500,2400]
  for(let i=1;i<xs.length;i++) for(let j=1;j<zs.length;j++) {
    const q:P[]=[[xs[i-1],0,zs[j-1]],[xs[i],0,zs[j-1]],[xs[i],0,zs[j]],[xs[i-1],0,zs[j]]].map(([x,,z])=>[x,hill(x,z)-.05,z])
    const town=zs[j]>=shore,h=noise(xs[i]/200,zs[j]/160)
    c.setHex(town?0xb99a80:h>.1?0x6f7446:0x8f8a56)
    for(const k of [0,1,2,0,2,3]) { xyz.push(...q[k]); uv.push(q[k][0],-q[k][2]); col.push(c.r,c.g,c.b); ink.push(town?1:2,1) }
  }
  const g=new BufferGeometry()
  for(const [name,data,size] of [['position',xyz,3],['strokeUv',uv,2],['color',col,3],['inkTone',ink,2]] as const) g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.computeVertexNormals()
  g.scale(1/wide,1/wide,1/wide)
  whole('ground',g)
  const river:number[]=[]
  for(const [x,z] of [[-2400,20],[2400,20],[2400,-2400],[-2400,20],[2400,-2400],[-2400,-2400]]) river.push(x,tide,z)
  whole('river',new BufferGeometry().setAttribute('position',new Float32BufferAttribute(river,3)).setAttribute('strokeUv',new Float32BufferAttribute(river.flatMap((_,i)=>i%3?[]:[river[i],-river[i+2]]),2)).scale(1/wide,1/wide,1/wide))
  // The other bank: small gables and a few spires in the haze.
  const over=new Stone('across the water')
  for(let i=0;i<210;i++) {
    const x=(rng()-.5)*1500,z=far-12-rng()**2*420,y=hill(x,z)-.5,w=8+rng()*9,h=5+rng()*6
    over.at(pose(x,y,z,rng()*pi),()=>{
      over.inlay(rng()<.5?1:0,()=>over.box([0xb06a50,0xe6d5b4,0xcab68e][i%3],0,0,0,w,h,w*.8))
      over.inlay(1,()=>{ for(const s of sides) { const a:P=[s*w*.55,h,-w*.42],b:P=[s*w*.55,h,w*.42]; if(s>0) over.face(0x8b5a48,b,a,[0,h+w*.45,-w*.42],[0,h+w*.45,w*.42]); else over.face(0x8b5a48,a,b,[0,h+w*.45,w*.42],[0,h+w*.45,-w*.42]) } })
      if(i%23===0) over.inlay(1,()=>over.turn(0xf0e2c6,0,0,[[h,2.4],[h+13,2.2],[h+13.5,2.6],[h+31,.05]],6))
    })
  }
  whole('state-shore',over.geometry().scale(1/wide,1/wide,1/wide))
  for(let i=0;i<34;i++) { const x=52+rng()*78,z=-70-rng()*34; wood.get('elm')!.push(pose(x,hill(x,z)-.3,z,rng()*tau,.75+rng()*.4)) }
  for(let i=0;i<60;i++) { const x=(rng()-.5)*420,row=Math.floor(rng()*8),z=-13-row*21.5-(row%2?-4:13); if(Math.abs(x)>7||row) wood.get(rng()<.5?'maple':'elm')!.push(pose(x,hill(x,z)-.3,z,rng()*tau,.6+rng()*.3)) }
  plant(ctx,wood,new Body(),(_,z)=>z<-75)
  const outline=new Stone('a hill far off')
  outline.box(0xb07a58,0,-40,-100,300,20,200)
  horizon(ctx,outline)
}
