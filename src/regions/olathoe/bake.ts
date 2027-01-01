import type { Matrix4 } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint } from '../hatheg-kla/paint.ts'
import { father } from './fathers.ts'
import { citadel, thapnen } from './heights.ts'
import { battlement, dwelling, gatehouse, turret } from './houses.ts'
import { columns, gate, street, tower } from './plan.ts'
import { ash, custom, half, pose, repeat, shade, shell, sides, slate, Stone, surface, tau, white } from './stone.ts'
import { march } from './march.ts'

export const inputs=['src/regions/celephais/kit/model.ts','src/regions/hatheg-kla/{paint,ground}.ts','build/world-patches.json']

function boundaries(ctx:BakeContext,solids:Stone,cast:(x:number,z:number,w:number,d:number,h:number)=>void) {
  const runs:Matrix4[]=[],pylons:Matrix4[]=[]
  const entries=new Stone('high arches')
  function pylon(x:number,z:number,h:number) {
    pylons.push(pose(x,street,z,0,1,h,1))
    solids.block(x,street,z,7.1,18.2*h,7.1)
    solids.at(x,street+18.2*h,z,0,()=>solids.lathe([[0,3.42],[5*h,3.42],[9*h,0]],12))
    cast(x,z,7,7,24*h)
  }
  function wall(x:number,z:number,w:number,yaw=0) {
    const n=Math.round(w/12)
    for(let j=0;j<n;j++) {
      const k=w*((j+.5)/n-.5)
      runs.push(pose(x+k*Math.cos(yaw),street,z-k*Math.sin(yaw),yaw,w/n/12,1,1))
    }
    solids.at(x,street,z,yaw,()=>solids.block(0,0,0,w,12,3.65))
    cast(x,z,Math.abs(yaw)===half?4:w,Math.abs(yaw)===half?w:4,12)
  }
  function entry(x:number,z:number,yaw=0) {
    entries.at(x,street,z,yaw,()=>gatehouse(entries,20))
    solids.at(x,street,z,yaw,()=>{
      for(const s of sides) solids.block(8.25*s,0,0,3.5,9.1,6.6)
      solids.arch(20,9.1,6.5,20.57,6.6,14)
    })
    for(const s of sides) pylon(x+Math.cos(yaw)*s*12.7,z-Math.sin(yaw)*s*12.7,z===gate?1.24:.91)
  }
  entry(0,gate)
  for(const s of sides) {
    entry(s*87,0,s*half)
    entry(s*33,-gate,Math.PI)
    wall(s*50.5,gate,70)
    wall(s*68,-gate,39)
    pylon(s*49,gate,.81)
    for(const k of sides) {
      pylon(s*87,k*gate,1.08)
      pylon(s*87,k*51,.78)
      wall(s*87,k*58,85,s*half)
    }
  }
  wall(0,-gate,33,Math.PI)
  ctx.mesh(surface('gatehouses',entries.geometry()))
  repeat(ctx,'flanking-towers',pylons,116,turret)
  repeat(ctx,'ramparts',runs,94,battlement)
}

function viaduct(ctx:BakeContext,solids:Stone) {
  const spans:Matrix4[]=[],rail:Matrix4[]=[]
  for(let j=0;j<6;j++) {
    const z=126+24*j
    spans.push(pose(0,street,z,half))
    solids.at(0,street,z,half,()=>{
      solids.arch(24,-13,10.1,-.48,15,14)
      for(const s of sides) solids.block(11.05*s,-42,0,1.9,29,15)
    })
  }
  for(const s of sides) {
    solids.block(s*7.78,street,186,.56,.97,144)
    for(let j=0;j<24;j++) rail.push(pose(s*7.78,street,117+j*6,half))
  }
  repeat(ctx,'causeway',spans,84,(m,detail)=>{
    m.arch(24,-13,10.1,-.48,15,detail?24:10)
    for(const s of sides) {
      m.block(11.05*s,-42,0,1.9,29,15,ash)
      m.block(11.05*s,-14.4,0,1.9,1.48,16.16)
      m.block(11.05*s,-16.1,0,1.9,1.74,15.64,shell)
      if(detail) m.at(0,0,s*7.46,s===1?0:Math.PI,()=>m.archivolt(10.12,-13,1.42,24,.43))
    }
  })
  repeat(ctx,'parapet',rail,82,(m,detail)=>{
    m.block(0,0,0,6,.24,.52,ash)
    m.block(0,.88,0,6,.17,.59)
    m.block(2.64,0,0,.72,1.28,.81)
    m.block(2.64,1.21,0,.87,.17,.99,ash)
    if(detail) for(let i=0;i<5;i++) m.at(-2.472+1.056*i,0,0,0,()=>{
      m.block(-.411,.24,0,.234,.31,.43)
      m.arch(1.056,.54,.41,.88,.43,7,.26)
    })
    else m.block(-.36,.24,0,5.28,.64,.39,slate)
  })
}

export const bake:Bake=async ctx=>{
  ground(ctx,1440,361)
  const rng=random('slumber')
  const wind=random('wind scour')
  const solids=new Stone('the waking city'),stumps=new Stone('the dead city')
  const deck=new Stone('marble pavements'),arches=new Stone('the square'),ruins=new Stone('weathering')
  const far=new Paint(),fathers:Matrix4[]=[]
  const shadow=new Uint8Array(480*480*4).fill(255)
  function cast(x:number,z:number,w:number,d:number,h:number) {
    const l=Math.floor((x-w/2)*2)+240,r=Math.ceil((x+w/2)*2)+240
    const b=Math.floor((z-d/2)*2)+224,f=Math.ceil((z+d/2)*2)+224
    for(let j=b-8;j<=f+h*2+10;j++) for(let i=l-h*2-8;i<=r+9;i++) {
      const k=4*(480*j+i)
      const t=Math.max(0,Math.min(h*2,(j-2*z-224-i+2*x+240)*.5))
      const dist=Math.hypot(Math.max(0,l-i-t,i+t-r),Math.max(0,b-j+t,j-t-f))
      const wall=Math.max(0,l-i,i-r,b-j,j-f)
      shadow[k]=Math.min(shadow[k],78+Math.min(177,dist*41+t*1.9),48+wall*25)
    }
  }
  function floor(x:number,z:number,w:number,d:number) {
    deck.block(x,street-.62,z,w,.62,d,ash)
    solids.block(x,street-.62,z,w,.62,d)
  }
  floor(0,0,182,214)
  floor(0,185,16.1,156)
  custom(ctx,'forum',deck.geometry())
  boundaries(ctx,solids,cast)
  viaduct(ctx,solids)
  citadel(ctx,solids)
  thapnen(ctx,solids)
  cast(0,-76,49,41,32)
  cast(tower[0],tower[2],23,23,46)
  const lots:Matrix4[][]=Array.from({length:5},()=>[])
  function house(x:number,z:number,yaw:number,k:number) {
    const sy=.87+rng()*.22, w=.91+rng()*.12,d=.92+rng()*.19
    const h=sy*[11.7,17.9,15.3,11.56,21.24][k]
    lots[k].push(pose(x,street,z,yaw,w,sy,d))
    solids.at(x,street,z,yaw,()=>{
      solids.block(0,0,0,16*w,5.9*sy,18*d)
      solids.block(0,5.9*sy,0,14.8*w,h-5.9*sy,16.4*d)
      if(k>=2) solids.lathe([[h,5.5],[h+2.7,3.9],[h+4.5,0]],12)
    })
    cast(x,z,16*w,18*d,h)
    far.box(x,0,z,16*w,h,18*d,shell)
  }
  for(const s of sides) {
    for(const x of [46,70]) for(const z of [-84,-58,-21,21,58,84]) {
      if(s<0&&x===46&&z>25) continue
      house(x*s,z,(Math.abs(z)===21?(z>0?Math.PI:0):-s*half),Math.floor(rng()*5))
    }
    for(const z of [58,84]) house(17*s,z,-s*half,z===58?2:0)
  }
  for(const [i,placements] of lots.entries()) repeat(ctx,'homes-'+i,placements,106,(m,detail)=>dwelling(m,i,detail))
  function statue(x:number,z:number,s:number,size:number) {
    fathers.push(pose(x,street,z,-s*half,size))
    solids.block(x,street,z,2.7*size,.65*size,2.7*size)
    solids.at(x,street,z,0,()=>solids.lathe([[0,1.14*size],[8.5*size,1.03*size],[8.5*size,0]],12))
    if(z>112) return
    cast(x,z,2.64,2.64,8)
    const h=.68+rng()**2*2.15
    stumps.at(x,0,z,0,()=>stumps.lathe([[0,1.21],[h,1.13],[h,0]],12))
    ruins.at(x,0,z,0,()=>{
      const tail=1+wind()*3.6
      ruins.patch(shade,4,19,(u,v)=>{
        const a=tau*v,r=1.12+u*(.9+tail*(.5+.5*Math.cos(a))**3+.24*Math.sin(a*5))
        return [r*Math.cos(a),.42-.54*u+.087*Math.sin(3*a+u*4),-r*Math.sin(a)]
      },shell,.2)
      for(let i=0;i<6;i++) {
        const a=tau*wind(),r=1.59+wind()*2.4,l=.13+wind()*.23
        ruins.at(r*Math.cos(a),0,r*Math.sin(a),a,()=>{
          ruins.lathe([[-.18,l*1.7],[l*.68,l],[l*.91,l*.61],[l,0]],5,i%2?ash:white)
        })
      }
      ruins.block(0,-.16,0,2.86,.55,2.86,ash)
      ruins.lathe([[.38,1.43],[.51,1.4],[.55,1.24]],14)
      const lattice=Array.from({length:23},()=>rng())
      const top=(v:number)=>h+.22*Math.sin(tau*v*3)+.18*lattice[Math.round(v*23)%23]
      ruins.patch(shade,3,23,(u,v)=>{
        const r=1.21-.12*u+.04*Math.cos(tau*12*v)
        return [r*Math.sin(tau*v),.51+(top(v)-.51)*u,-r*Math.cos(tau*v)]
      },slate)
      ruins.patch(shade,1,23,(u,v)=>{
        const r=(1-u)*(1.09+.04*Math.cos(tau*12*v))
        return [r*Math.sin(tau*v),u?h+.21:top(v),-r*Math.cos(tau*v)]
      },white)
    })
  }
  for(const s of sides) {
    for(const z of columns) statue(13*s,z,s,1)
    for(const z of [110,152,230,250,261]) statue(5.69*s,z,s,1.23)
    for(const z of [42,91]) statue(s*6,z,s,.94)
    for(let j=0;j<columns.length-1;j++) {
      const length=columns[j+1]-columns[j]
      arches.at(13*s,street,columns[j]+length/2,half,()=>{
        arches.arch(length,8.56,length/2-1.23,12.7,2.72,12,2.95)
        arches.block(0,12.69,0,length,.34,3.24)
        arches.block(0,13.03,0,length,.67,3,shell)
        arches.block(0,13.7,0,length,.23,3.27)
      })
    }
    solids.block(s*13,street+11.6,0,2.9,2.32,58)
  }
  ctx.texture('shadow',480,480,shadow)
  repeat(ctx,'fathers',fathers,45,father)
  ctx.mesh(surface('arcades',arches.geometry()))
  ctx.mesh(surface('stumps',ruins.geometry()))
  ctx.collider('stumps',stumps.geometry())
  ctx.collider('city',solids.geometry())
  march(ctx)
  for(const s of sides) {
    far.box(87*s,0,0,4,12,207,white)
    far.box(0,0,102*s,174,12,4,white)
  }
  far.box(0,-1,185,16,1,156,ash)
  far.box(-44,0,72,19,40,19,white)
  far.rod([-44,40,72],[-44,55,72],9,6,shell,8)
  far.rod([0,0,-76],[0,34,-76],24,16,white,14)
  far.oval(0,34,-76,15,10,15,shell,14,6)
  ctx.silhouette(far.surface('marble'))
}
