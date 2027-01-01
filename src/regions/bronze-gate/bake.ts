import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { mending, patches } from '../sunset-city/mend.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { horizon, tau } from '../_kit-coast/form.ts'
import { Body, Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { plant, type Tree } from '../sunset-city/trees.ts'
import { floor, gate, middle, spots, wide } from './plan.ts'

export const inputs=['src/regions/_kit-oukranos/stone.ts','src/regions/_kit-coast/form.ts','src/regions/sunset-city/{plan,mend,trees}.ts','src/flora/*.ts','src/terrain/decks.ts']
const tilted=(x:number,y:number,z:number,yaw:number,a:number,b:number,k=1)=>new Matrix4().compose(new Vector3(x,y,z),new Quaternion().setFromEuler(new Euler(a,yaw,b,'YXZ')),new Vector3(k,k,k))
const high=25, reach=74
// The wall bends round the end of the valley like an arm.
const back=(x:number)=>-.0024*x*x

function antique() {
  const m=new Stone('antique wall'),r=m.rand,course=1.72
  for(let j=0;j<Math.ceil(high/course)+1;j++) {
    const y=-3+j*course
    for(let x=-reach+(j%2)*1.7;x<reach;) {
      const w=2.6+r()*2.1,c=x+w/2
      x+=w
      const top=high-2.5+2.6*Math.sin(c/9)+1.8*Math.sin(c/3.7+1)
      if(y>top||y>8&&r()<.012) continue
      if(Math.abs(c)<w/2+gate.half+.42&&y<gate.spring+gate.half+.5) continue
      const out=.05+.26*r()**2-.018*y, z=back(c)+gate.deep/2-out
      m.at(pose(c,y,z,.0048*c+(r()-.5)*.02),()=>m.slab([0xd8d2bd,0xc9c6b4,0xe2d9c2,0xbfc0ac][Math.floor(r()*4)],0,0,0,w-.03,course-.02,gate.deep+out*2-.2*(y>top-2?r():0),.11))
    }
  }
  // Worn jambs, a lintel in one piece and an arch no taller than a door need be.
  m.inlay(1,()=>{
    m.at(pose(0,-.02,gate.deep/2-.24),()=>{
      m.arch(0xe4dcc6,2.6,gate.half,gate.spring,gate.half,5.4,gate.deep+.2,18)
      m.mould(0xf0e7d0,gate.half,gate.spring,gate.half,.34,gate.deep/2+.36,18)
    })
    m.slab(0xe4dcc6,0,-.32,-.5,3.2,.32,1.7,.05)
    m.slab(0xd8d0ba,0,-.5,-1.6,4,.3,1.6,.05)
  })
  return m
}
function leaf() {
  const m=new Stone('gate'),w=gate.half*2-.05,h=gate.spring
  // Hinged on the left edge, two hands thick, with a vine worked into it by the founder.
  m.patch(0xb98d52,14,1,(u,v)=>[w*u,v?h+Math.sqrt(Math.max(0,gate.half**2-(w*u-w/2)**2))*.98:0,-.05])
  m.patch(0x8a6a40,14,1,(u,v)=>[w*(1-u),v?h+Math.sqrt(Math.max(0,gate.half**2-(w*(1-u)-w/2)**2))*.98:0,.05])
  m.face(0xb98d52,[0,0,.05],[0,0,-.05],[0,h,-.05],[0,h,.05]); m.face(0xb98d52,[w,0,-.05],[w,0,.05],[w,h,.05],[w,h,-.05])
  for(const y of [.12,.86,1.6]) m.slab(0xd0a565,w/2,y,-.075,w-.06,.12,.06,.02)
  for(const x of [.08,w/2,w-.08]) m.slab(0xd0a565,x,.12,-.07,.1,h-.1,.055,.02)
  for(const x of [.44,1.21]) for(const y of [.55,1.24]) for(let i=0;i<6;i++) { const a=i*tau/6; m.oval(0xe0b775,x+.13*Math.cos(a),y+.13*Math.sin(a),-.08,.06,.06,.03,6) }
  m.tube(0xe0b775,Array.from({length:15},(_,i)=>[w/2+(w/2-.1)*Math.cos(pi*i/14),h+.0+(gate.half-.12)*Math.sin(pi*i/14),-.075]),()=>.035,6)
  m.at(pose(w-.2,1.05,-.1),()=>{ m.tube(0xe8c284,Array.from({length:13},(_,i)=>[.08*Math.sin(i*tau/12),.08*Math.cos(i*tau/12)-.08,-.02]),()=>.014,6); m.oval(0xe8c284,0,0,0,.04,.04,.03,8) })
  return m
}
function vines(kind:number,few=1) {
  const m=new Stone('vines '+kind),r=m.rand,hang=kind===2
  const n=Math.round((hang?300:430)/few),grown=Math.sqrt(few)
  for(let s=0;s<(hang?6:5);s++) {
    let x=(r()-.5)*(hang?1.7:2.8),y=hang?1.2:1.7
    m.tube(0x5b4a34,Array.from({length:9},()=>{ x+=(r()-.5)*(hang?.1:.42); y-=(hang?.3:.42); return [x,y,-.05-.05*r()] as P }),t=>.035-.02*t,5)
  }
  for(let i=0;i<n;i++) {
    const x=(r()-.5)*(hang?2.1:3.3),y=hang?1.3-2.5*r()*(.55+.45*Math.sin(x*5+1)**2):1.6-3.3*r(),k=(.10+.09*r())*grown,z=-.09-.19*r()
    const c=r()<(kind===1?.5:.16)?[0xb8622c,0xc98a33,0x9a4427,0xd2a63f][i%4]:[0x4c6a35,0x64803c,0x3d5a30,0x788a45,0x56733a][i%5]
    m.at(tilted(x,y,z,(r()-.5)*1.3+pi,.5*(r()-.4),(r()-.5)*1.4),()=>{
      // A lobed leaf, folded along its rib.
      m.face(c,[0,k*.6,0],[-k,k*.35,.03],[-k*.55,-k*.5,.02],[0,-k*1.1,-.02])
      m.face(c,[0,k*.6,0],[0,-k*1.1,-.02],[k*.55,-k*.5,.02],[k,k*.35,.03])
    })
  }
  return m
}
function litter(few=1) {
  const m=new Stone('litter'),r=m.rand
  for(let i=0;i<150/few;i++) {
    const a=r()*tau,q=1.9*Math.sqrt(r()),k=(.05+.05*r())*Math.sqrt(few)
    m.at(tilted(q*Math.sin(a),.02+.03*r(),q*Math.cos(a),r()*tau,(r()-.5)*.6,(r()-.5)*.6),()=>m.face([0xd9a23a,0xe9bd4f,0xb9772c,0xf0cf6a,0x9c5a2a][i%5],[0,0,-k*1.2],[-k*.75,.015,0],[0,0,k],[k*.75,.015,0]))
  }
  return m
}
export const bake:Bake=async raw=>{
  const ctx=mending(raw)
  const rng=random('ex oblivione'),plants=garden(patches(ctx)),body=new Body()
  const wood=new Map<Tree,Matrix4[]>()
  const tree=(kind:Tree,x:number,y:number,z:number,yaw:number,k:number)=>{ if(!wood.has(kind)) wood.set(kind,[]); wood.get(kind)!.push(pose(x,y,z,yaw,k)) }
  const wall=antique()
  ctx.mesh({name:'wall-antique',geometry:wall.geometry(),position:[0,0,0],ink:0,tone:1})
  for(const s of sides) for(let i=0;i<10;i++) {
    const x=gate.half+.02+i*7.4,w=7.4,c=s*(x+w/2)
    body.box(c,-4,back(c)+gate.deep/2,w+.05,high+4,gate.deep)
  }
  body.box(0,gate.spring+gate.half+.05,gate.deep/2-.2,3,high-4,gate.deep)
  body.box(0,-.5,gate.deep/2,2*gate.half+1,.5,gate.deep+3)
  body.box(0,0,gate.deep+.4,2.4,4,.8)
  body.box(-.75,0,-.1,.3,2.4,.3)
  const door=leaf()
  ctx.mesh({name:'gate-leaf',geometry:door.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('gate-leaf',[new Matrix4()])
  // What stands behind the leaf is no place at all.
  const beyond=new Stone('beyond'),g=gate.half-.01,t=gate.spring+gate.half
  beyond.face(0xffffff,[-g,0,5.4],[g,0,5.4],[g,t,5.4],[-g,t,5.4])
  beyond.patch(0xffffff,16,1,(u,v)=>{ const a=pi*u; return [-g*Math.cos(a),gate.spring+g*Math.sin(a),.35+5*(1-v)] })
  beyond.face(0xffffff,[-g,0,5.4],[-g,0,.35],[-g,gate.spring,.35],[-g,gate.spring,5.4]); beyond.face(0xffffff,[g,0,.35],[g,0,5.4],[g,gate.spring,5.4],[g,gate.spring,.35])
  beyond.face(0xffffff,[-g,.005,.35],[-g,.005,5.4],[g,.005,5.4],[g,.005,.35])
  ctx.mesh({name:'beyond',geometry:beyond.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('beyond',[new Matrix4()])

  const green:Matrix4[]=[],red:Matrix4[]=[],hang:Matrix4[]=[]
  for(let x=-64;x<=64;x+=2.35) for(let y=1.1;y<high-1;y+=2.45) {
    const u=x+(rng()-.5)*1.3,v=y+(rng()-.5)*1.1,ground=floor(u,-1),top=high-2.5+2.6*Math.sin(u/9)+1.8*Math.sin(u/3.7+1)
    if(v<ground-.6||v>top||rng()<.13+.2*(Math.sin(u/7)*Math.cos(v/5+u/11)>.45?1:0)) continue
    if(Math.abs(u)<2.6&&v<4.1) continue
    ;(rng()<.24?red:green).push(tilted(u,v,back(u)-.13+.018*v,.0048*u,0,(rng()-.5)*.8,1+.3*rng()))
  }
  for(let i=0;i<7;i++) hang.push(tilted((i-3)*.62+(rng()-.5)*.2,3.4+.5*rng()+(Math.abs(i-3)>1?-.5:.25),-.42-.16*rng(),(rng()-.5)*.3,.06,0,.95))
  for(const s of sides) for(let i=0;i<4;i++) hang.push(tilted(s*(1.75+.5*i),2.2+rng()*1.6,-.4,0,.03,0,1.1))
  const thinned=(name:string,make:(few:number)=>Stone,poses:Matrix4[])=>{
    const [geometry,...coarse]=[1.3,3.5,9,24].map(few=>make(few).geometry())
    ctx.mesh({name,geometry,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:name==='leaves-fallen'?32:18}); ctx.place(name,poses)
  }
  thinned('vine-green',few=>vines(0,few),green)
  thinned('vine-red',few=>vines(1,few),red)
  thinned('vine-curtain',few=>vines(2,few),hang)

  // Temples that sank before anyone counted years. Only shoulders and brows are left.
  const ruin=new Stone('buried temples'),r=ruin.rand,mould=[0xe6e0cd,0xd5d3bf,0xf0e6d2]
  const drum=(x:number,z:number,h:number,lean:number,k=1)=>{
    const y=floor(x,z)
    ruin.at(tilted(x,y-9*k+h,z,r()*tau,lean,lean*.4,k),()=>ruin.column(mould[Math.floor(r()*3)],.72,9,16))
    body.post(x,y-1,z,.8*k,Math.max(.3,h+1))
  }
  const brow=(x:number,z:number,yaw:number,lift:number,lean:number,w:number)=>{
    const y=floor(x,z)+lift, m=tilted(x,y,z,yaw,.05,lean)
    ruin.at(m,()=>{
      ruin.slab(mould[0],0,0,0,w,.8,3,.08); ruin.slab(mould[1],0,.8,0,w+.5,.3,3.5,.06); ruin.slab(mould[2],0,1.1,0,w+.9,.28,3.9,.06)
      for(let i=0;i<Math.floor(w/1.1);i++) ruin.slab(mould[1],(i+.5)*1.1-w/2,.1,1.5,.5,.62,.12,.03)
      for(const s of sides) { const a:P=[s*(w/2+.45),1.38,1.7],b:P=[0,1.38+w*.24,1.7],c:P=[0,1.38,1.7]; if(s>0) ruin.face(mould[0],c,a,b); else ruin.face(mould[0],a,c,b)
        const p:P=[s*(w/2+.6),1.38,2],q:P=[0,1.46+w*.24,2],e:P=[0,1.46+w*.24,-1.9],f:P=[s*(w/2+.6),1.38,-1.9]; if(s>0) ruin.face(mould[2],p,f,e,q); else ruin.face(mould[2],f,p,q,e) }
    })
    body.box(0,0,0,w+.8,1.4,3.8,m)
  }
  const near=(z:number,s:number,k:number)=>middle(z)+s*wide(z)*k
  for(const [z,s,yaw] of [[-62,1,-.5],[-88,-1,.7],[-124,1,-1.1],[-38,-1,.9]] as const) {
    const x=near(z,s,.62)
    brow(x,z,yaw+(s>0?-pi/2:pi/2),.15,(s>0?-1:1)*.1,7.4)
    for(let i=0;i<5;i++) { const u=x+(i-2)*2.9*Math.cos(yaw)-2.4*s,v=z+(i-2)*2.9*Math.sin(yaw)+(i%2)*1.6; if(Math.abs(u-middle(v))>3.4) drum(u,v,.35+2.9*r()**1.6,(r()-.5)*.42,.9) }
  }
  { // One dome looks out like the back of an animal.
    const z=-104,x=near(z,1,.8),y=floor(x,z)
    ruin.at(tilted(x,y-3.1,z,0,.1,-.08),()=>ruin.turn(mould[1],0,0,Array.from({length:12},(_,i)=>[5.4*Math.sin(i/11*pi/2),6.1*Math.cos(i/11*pi/2)+.01]),36))
    body.post(x,y-3,z,4.2,5)
  }
  for(let i=0;i<70;i++) {
    const z=-18-r()*150,x=middle(z)+(r()-.5)*2*wide(z)*1.1
    if(Math.abs(x-middle(z))<2.6) continue
    const w=.6+1.5*r()
    ruin.at(tilted(x,floor(x,z)-.24*w,z,r()*tau,(r()-.5)*.6,(r()-.5)*.6),()=>ruin.slab(mould[i%3],0,0,0,w*1.5,.5*w,w,.07))
  }
  ctx.mesh({name:'stone-temples',geometry:ruin.geometry(),position:[0,0,0],ink:0,tone:1})

  const fallen:Matrix4[]=[]
  for(const [i,[x,z,k]] of spots.entries()) {
    const y=floor(x,z),grove=z>-112
    tree(grove?i%4===0?'bare':i%3===0?'gilded':'twisted':i%6===0?'twisted':'gilded',x,y-.35,z,i*2.4,(grove?.86:1.05)*k)
    for(let j=0;j<5;j++) { const a=j*1.7+i,q=1.2+2.7*rng(),u=x+q*Math.cos(a),v=z+q*Math.sin(a); fallen.push(pose(u,floor(u,v)+.03,v,rng()*tau,1.05)) }
  }
  for(let i=0;i<46;i++) {
    const z=-40-rng()*205,s=i%2?1:-1,x=middle(z)+s*(wide(z)+6+rng()*34)
    tree(rng()<.75?'gilded':'maple',x,floor(x,z)-.3,z,rng()*tau,.7+rng()*.5)
  }
  for(let i=0;i<2300;i++) {
    const z=-6-rng()*235,x=middle(z)+(rng()-.5)*2.4*wide(z),d=Math.abs(x-middle(z))
    if(d<1.5&&z<-14||Math.abs(x)<1.4&&z>-14) continue
    if(rng()<.62) fallen.push(pose(x,floor(x,z)+.03,z,rng()*tau,1+rng()*.3))
    else plants.add(rng()<.78?'grass':rng()<.6?'meadow':'iris',x,floor(x,z)+.0,z,rng()*tau,.6+rng()*.6)
  }
  thinned('leaves-fallen',litter,fallen)
  plants.bake()
  plant(ctx,wood,body)
  body.bake(ctx)
  const outline=new Stone('a wall in a valley')
  outline.box(0xa9a486,0,-4,3,120,26,6)
  horizon(ctx,outline)
}
