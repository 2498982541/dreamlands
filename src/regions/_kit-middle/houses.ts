import { Matrix4 } from 'three'
import { Shape, body, pose, type Works, type P } from './model.ts'
import { half, pi, sides } from './plan.ts'
import { part } from '../_kit-ulthar/parts.ts'

export type Style='lime'|'warehouse'|'carver'|'brick'|'reed'|'wave'|'arcade'|'orchard'
type Lot=readonly [x:number,z:number,angle:number,floors:number,width?:number,depth?:number]
const town:Record<Style,[string,number,string,number,number,number]>={
  lime:['wall-limestone',0xffedcc,'roof-lime',0xeed7ad,0x467487,2.2],
  warehouse:['wall-granite',0xb59a7d,'roof-slate',0x45505e,0x763f2d,3.1],
  carver:['wall-timber',0xb36d47,'roof-thatch',0x907240,0x553431,4.7],
  brick:['wall-brick',0xb45c3f,'roof-slate',0x484258,0x554043,5.3],
  reed:['wall-reed',0xc49e5d,'roof-thatch',0x997136,0x6a4027,3.9],
  wave:['wall-plaster',0xf8c993,'roof-tile',0x376f72,0x654136,3.4],
  arcade:['wall-cream',0xedd5a8,'roof-tile',0x943931,0x332839,2.1],
  orchard:['wall-adobe',0xefae76,'roof-tile',0x9a4a38,0x714937,2.6],
}

function roof(f:Shape,wall:Shape,timber:Shape,style:Style,h:number,rise:number,c:number,plaster:number) {
  const vault=style==='lime'||style==='reed', horn=style==='carver'||style==='wave'
  const r=horn?5.32:4.66, span=horn?5.08:4.54
  const y=(u:number)=>h+rise*(vault?Math.sin(u*half):horn?u**1.62:u)
  for(const k of sides) {
    const point=(u:number,v:number,down:number):P=>[k*span*(1-v),y(v)-down+(horn?.72*v*(u*2-1)**6:0),k*r*(1-2*u)]
    const n=horn?10:1,m=vault?10:horn?6:1
    f.patch(c,n,m,(u,v)=>point(u,v,0))
    f.patch(c,n,m,(u,v)=>point(1-u,v,.31))
    f.patch(c,n,1,(u,v)=>point(u,0,.31*(1-v)))
    for(const end of [0,1]) f.patch(c,m,1,(u,v)=>point(end,end?1-u:u,.31*v))
    wall.patch(plaster,2*m,1,(u,v)=>[4*(2*u-1)*k,h-.15+v*(y(1-Math.abs(u*2-1))-h+.12),k*3.98])
    if(style==='brick') for(let i=-4;i<=4;i++) {
      const t=h+rise*(1-Math.abs(i)/5)
      wall.box(plaster,.97*i,t-.95,4.14*k,.97,1.28,.47)
      f.box(c,.97*i,t+.32,4.14*k,.99,.17,.63)
    }
    if(horn) timber.rod(0x75432c,[0,h+rise-.3,k*3.96],[0,h+rise+1.44,k*5.91],.26,.107,7)
  }
  if(style==='reed') for(let i=-4;i<=4;i++)
    timber.tube(0x795032,Array.from({length:21},(_,j):P=>{
      const t=(j-10)/10
      return [t*span,h+rise*Math.cos(t*half)+.043,i]
    }),()=>.097,5)
  if(style==='lime'||style==='orchard') {
    wall.turn(plaster,2.64,-1.78,[[h,.76],[h+rise+.82,.49],[h+rise+1,.67],[h+rise+1.25,.67],[h+rise+1.25,.37],[h+rise+.63,.35]])
  } else {
    wall.box(plaster,-1.85,h,-2.23,1,rise+.45,1.03)
    f.box(c,-1.85,h+rise+.43,-2.23,1.25,.34,1.27)
  }
}

export function houses(w:Works,style:Style,lots:readonly Lot[]) {
  const [wallName,brick,capName,tiles,wood,rise]=town[style]
  const shutters:Matrix4[][]=[[],[]]
  for(const count of new Set(lots.map(l=>l[3]))) {
    const suffix='-'+count
    const wall=new Shape(wallName),cap=new Shape(capName),timber=new Shape('joinery'),stone=new Shape('course')
    const paint=new Shape('waves')
    const h=3.66*count+.55, big=style==='warehouse',hut=style==='carver'||style==='reed'
    const tint=style==='lime'?0xe6cc9e:hut?0x836750:style==='arcade'?0x29202d:0x95846d
    const door=big?1.65:1,glass=0x312733
    // Back the openings well inside the reveals. Leave space for the hinged leaves outside.
    for(let i=0;i<4;i++) {
      const m=pose(0,0,0,i*half)
      const jamb=i?1.15:door
      wall.at(m,()=>{
        for(const k of sides) wall.block(brick,k*(2+jamb/2),-.34,3.76,4-jamb,h+.34,.46)
        if(i) wall.box(brick,0,0,3.76,2*jamb,1.18,.46)
        wall.box(brick,0,2.79,3.76,2*jamb,.91,.46)
        for(let j=1;j<count;j++) {
          wall.box(brick,0,3.7+3.66*(j-1),3.76,2*jamb,1.1,.46)
          wall.box(brick,0,2.79+3.66*j,3.76,2*jamb,.91,.46)
        }
        wall.box(brick,0,h-.51,3.76,2*jamb,.51,.46)
      })
      stone.at(m,()=>{
        if(i) stone.block(tint,0,-.52,3.84,8.25,1.08,.53)
        else for(const k of sides) stone.block(tint,k*(2+door/2),-.52,3.84,4.19-door,1.08,.53)
        if(!hut) stone.block(tint,3.92,.47,3.92,.41,h-.49,.41)
      })
      timber.at(m,()=>{
        timber.box(wood,0,h-.36,3.93,8.51,.36,.43)
        for(let j=0;j<count;j++) {
          const y=3.66*j,entry=!i&&!j,bottom=entry?-.1:y+1.09
          timber.ink(entry?0:1,()=>timber.box(entry?wood:glass,0,bottom,3.53,2*jamb+.07,y+2.81-bottom,.15))
          for(const k of sides) timber.block(wood,k*(jamb+.06),bottom,4,.19,y+2.92-bottom,.25)
          timber.block(wood,0,y+2.77,4,2*jamb+.48,.19,.32)
          if(!entry) {
            timber.block(wood,0,bottom-.09,4,2*jamb+.57,.2,.56)
            timber.box(wood,0,bottom,3.85,.14,1.72,.19)
          } else timber.ink(2,()=>{
            for(const k of sides) timber.box(0xce9852,k*.19,1.1,3.64,.094,.42,.119)
            for(const t of [.41,2.18]) timber.box(0x513831,0,t,3.65,door*1.98,.15,.138)
          })
          if(j>0) timber.box(wood,0,y,3.91,8.32,.21,.4)
          if(hut) for(const k of sides) {
            timber.rod(wood,[3.8*k,-.45,4.16],[3.8*k,h+.08,4.16],.19,.135)
            timber.rod(wood,[3.8*k,2.1,4.22],[2.18*k,h-.21,4.22],.1)
          }
        }
      })
      if(style==='wave') {
        paint.at(m,()=>paint.patch(0x246782,64,1,(u,v)=>[7.5*(u-.5),h-.84+.16*Math.sin(10*pi*u)+v*.17,4.01]))
      }
    }
    roof(cap,wall,timber,style,h,rise,tiles,brick)
    const matrices:Matrix4[]=[]
    for(const [x,z,a,j,width=1,depth=1] of lots) if(j===count) {
      const height=.93+.16*w.rand()
      const m=pose(x,0,z,a,width,height,depth)
      matrices.push(m)
      w.solids.push(body(0,-.57,0,7.96,h+.6,7.96).applyMatrix4(m))
      w.distant.at(m,()=>{
        w.distant.box(brick,0,-.55,0,8,h+.55,8)
        for(const k of sides) {
          w.distant.face(tiles,[k*4.4,h,4.57*k],[k*4.4,h,-4.57*k],[0,h+rise,-4.57*k],[0,h+rise,4.57*k])
          w.distant.face(brick,[-4*k,h,4*k],[4*k,h,4*k],[0,h+rise,4*k])
        }
      })
      if(style==='arcade') for(let i=0;i<4;i++) for(let floor=i?0:1;floor<count;floor++) {
        const frame=m.clone().multiply(pose(0,0,0,i*half))
        for(const k of sides) {
          const span=i?1.15:door
          shutters[k<0?0:1].push(frame.clone().multiply(pose(k*span,floor*3.66+1.19,4.21,k<0?0:pi,span,1,1)))
        }
      }
    }
    for(const [name,f] of [[wallName,wall],[capName,cap],['frames-oak',timber],['base-stone',stone]] as const)
      w.repeat(name+suffix,f,matrices)
    if(style==='wave') w.repeat('waves-pigment'+suffix,paint,matrices)
  }
  return shutters
}

export function goods(w:Works,name:'crate'|'barrel'|'bench',matrices:Matrix4[]) {
  const sizes={crate:[.8,.56,.63],barrel:[.64,.86,.64],bench:[1.7,.49,.42]} as const
  for(const m of matrices) {
    const [x,y,z]=sizes[name]
    w.solids.push(body(0,-.06,0,x,y+.06,z).applyMatrix4(m))
  }
  w.ctx.mesh({name:name+'-oak',geometry:part(name),position:[0,0,0],ink:0,tone:1},{repeated:true})
  w.ctx.place(name+'-oak',matrices)
}
