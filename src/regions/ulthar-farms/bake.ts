import { BufferGeometry, Color, Float32BufferAttribute, Matrix4 } from 'three'
import { localToFrame } from '../../core/coordinates.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { readBinary } from '../../../tools/bake/binary.ts'
import { garden } from '../../flora/index.ts'
import { sheaf } from '../../flora/props.ts'
import { sampler } from '../../terrain/field.ts'
import { cottage } from '../_kit-ulthar/cottage.ts'
import { mill, sails } from '../_kit-ulthar/mill.ts'
import { Shell, stuff } from '../_kit-ulthar/shell.ts'
import { mason } from '../_kit-ulthar/yard.ts'
import { town } from '../ulthar/plan.ts'
import { cottages, fields, jetty, middle, mills, type Crop } from './land.ts'

export const inputs=['src/regions/_kit-ulthar/*.ts','src/regions/ulthar/plan.ts','src/flora/*.ts','build/world-base.json']
const pose=(x:number,y:number,z:number,yaw=0)=>new Matrix4().makeRotationY(yaw).setPosition(x,y,z)
const tints:Record<Crop,number>={wheat:0xc9a044,cabbage:0x5c4a34,plough:0x6b4e36,flax:0x6f7f5a}

export const bake:Bake=async ctx=>{
  const none=new Uint8Array(0), read=(n:string)=>readBinary('build/world-raw/'+n+'.bin')
  const field=sampler({surface:read('surface'),moon:none,underworld:none,sunset:none},read('nightfall'))
  const [ox,oy,oz]=middle
  // From town metres to ours, standing on the field.
  const high=(x:number,z:number)=>{ const [a,,b]=localToFrame(town,[x,0,z]); return field.height('surface',a,b)-town.origin[1]-oy }
  const put=(x:number,z:number,yaw=0,up=0)=>pose(x-ox,high(x,z)+up,z-oz,yaw)
  const plants=garden(ctx), m=mason(ctx,plants), rng=random('farms')
  const seats:number[]=[], work:number[]=[], sheaves:Matrix4[]=[]

  for(const [x,z,yaw,w,d,tint] of cottages) {
    const c=Math.cos(yaw),s=Math.sin(yaw), at=(a:number,b:number)=>[x+a*c+b*s,z-a*s+b*c] as const
    const levels=[[-w/2,0],[w/2,0],[-w/2,-d],[w/2,-d],[0,1]].map(([a,b])=>high(...at(a,b)))
    const y=Math.max(...levels)*.7+Math.min(...levels)*.3+.12, drop=y-Math.min(...levels)+1
    cottage(m.shell(x-ox,z-oz,300),{x:x-ox,y,z:z-oz,yaw,w,d,tint,roof:[0xc39a50,0xb58f4e,0xcaa765][Math.floor(rng()*3)],drop},m.out)
    if(z>123) continue
    // A kitchen garden behind pales, with an open gate.
    const W=w/2+2, D=6.4
    for(let i=0;i<Math.round(W);i++) {
      const u=-W+1+i*2
      if(Math.abs(u)>1.1) m.out.put('picket',put(...at(u,D),yaw))
    }
    for(const k of [-1,1]) for(let i=0;i<3;i++) m.out.put('picket',put(...at(k*W,1+i*2.13),yaw+k*Math.PI/2))
    for(let i=0;i<46;i++) {
      const u=(rng()-.5)*2*(W-.6), v=1+rng()*(D-1.7)
      if(Math.abs(u)<1) continue
      const [a,b]=at(u,v)
      plants.add((['lavender','rose','poppy','rosebush','iris'] as const)[Math.floor(rng()*5)],a-ox,high(a,b)-.03,b-oz,rng()*6,.8+.4*rng())
    }
    for(const u of [-W+1.4,W-1.4]) m.out.put('cabbages',put(...at(u,3),yaw+1.57))
    const [a,b]=at(-w/2-3.5,-d-1)
    plants.add('apple',a-ox,high(a,b)-.1,b-oz,rng()*6,.9)
  }

  for(const [i,[x,z,yaw]] of mills.entries()) {
    const s=m.shell(x-ox,z-oz,300)
    s.within(put(x,z,yaw),()=>mill(s))
    m.solid(put(x,z,yaw),0,-2,0,6.6,12,6.6)
    m.solid(put(x,z,yaw+Math.PI/4),0,-2,0,6.6,12,6.6)
    m.shade(put(x,z,yaw),0,10.4,0,2.7,2.6,5.4,true,-11)
    const wings=new Shell('sails'+i)
    sails(wings)
    ctx.mesh({name:'sails-'+i,geometry:wings.geometry(),position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place('sails-'+i,[put(x,z,yaw)])
    m.out.put('door-oak',put(x,z,yaw).multiply(pose(0,.7,3.95)))
    for(const [y,r] of [[5,3.4],[7.6,2.9]]) for(let k=0;k<4;k++) m.out.put('window-1',put(x,z,yaw+k*Math.PI/2+(y>6?0:.785)).multiply(pose(0,y,r-.02)))
    m.out.put('sacks',put(x+4.6,z+2,1))
    m.out.put('cart',put(x+5.4,z-2.6,1.9))
    seats.push(x-ox,high(x,z),z-oz,yaw)
  }

  const position:number[]=[],normal:number[]=[],colour:number[]=[],uv:number[]=[],flow:number[]=[],chart:number[]=[],tone:number[]=[],index:number[]=[]
  for(const [x0,z0,x1,z1,crop] of fields) {
    const nx=Math.round((x1-x0)/2),nz=Math.round((z1-z0)/2), first=position.length/3, tint=new Color(tints[crop])
    for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++) {
      const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz, rim=i===0||j===0||i===nx||j===nz
      position.push(x-ox,high(x,z)+(rim?-.12:.13),z-oz)
      const dx=(high(x-1,z)-high(x+1,z))/2,dz=(high(x,z-1)-high(x,z+1))/2,l=Math.hypot(dx,1,dz)
      normal.push(dx/l,1/l,dz/l)
      const g=.82+.36*rng()
      colour.push(tint.r*g,tint.g*g,tint.b*g)
      uv.push(stuff.field,0)
      const f=Math.hypot(1,dx)
      flow.push(1/f,-dx/f,0,0)
      chart.push(x,-z)
      tone.push(0,.95)
      if(i<nx&&j<nz) { const a=first+j*(nx+1)+i; index.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2) }
    }
    if(crop==='wheat') {
      // Half of it stands, the rest is cut and bound.
      const cut=x0+(x1-x0)*.62
      for(let z=z0+.8;z<z1-.6;z+=.8) for(let x=x0+.8;x<cut;x+=.62) {
        const u=x+rng()*.25,v=z+(rng()-.5)*.2
        plants.add('corn',u-ox,high(u,v)+.08,v-oz,rng()*6,.92+.2*rng())
      }
      for(let z=z0+3;z<z1-2;z+=5) for(let x=cut+2.5;x<x1-2;x+=4) sheaves.push(put(x+rng(),z+rng(),rng()*6,.1))
    }
    if(crop==='cabbage') for(let z=z0+1.2;z<z1-1;z+=1.5) for(let x=x0+2;x<x1-1.5;x+=2.6) m.out.put('row',put(x,z,0,.1))
    // Hedges all round, open in the middle of two sides.
    const sides:[number,number,number,number][]=[[x0-1,z0-1,x1+1,z0-1],[x1+1,z0-1,x1+1,z1+1],[x1+1,z1+1,x0-1,z1+1],[x0-1,z1+1,x0-1,z0-1]]
    for(const [k,[a,b,c,d]] of sides.entries()) {
      const l=Math.hypot(c-a,d-b),n=Math.round(l/2.2)
      for(let i=0;i<n;i++) {
        const t=(i+.5)/n
        if(k%2===0&&Math.abs(t-.5)*l<2.4) continue
        const x=a+(c-a)*t,z=b+(d-b)*t
        plants.add('hawthorn',x-ox,high(x,z)-.1,z-oz,rng()*6,.78+.2*rng())
        if(rng()<.055) plants.add(rng()<.5?'ash':'elm',x-ox,high(x,z)-.1,z-oz,rng()*6,.7+.4*rng())
      }
    }
  }
  const g=new BufferGeometry().setIndex(index)
  for(const [name,data,size] of [['position',position,3],['normal',normal,3],['color',colour,3],['uv',uv,2],['flow',flow,4],['strokeUv',chart,2],['inkTone',tone,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(data,size))
  ctx.mesh({name:'fields',geometry:g,position:[0,0,0],ink:0,tone:1})
  for(const [x,z] of [[183,30],[186,34],[251,28],[252.5,86],[245,92]]) m.out.put('rick',put(x,z,x))

  // A few fishers live where the road comes nearest to the river.
  const [ax,,az]=localToFrame(town,[jetty.x,0,jetty.z]), level=field.height('surface',ax,az)-town.origin[1]-oy, s=m.shell(jetty.x-ox,jetty.z-oz,300)
  const deck=high(jetty.x,133)+.35
  s.at(jetty.x-ox,deck,133-oz,0,()=>{
    for(let i=0;i<26;i++) s.box(0,-.08,.3+i*.42,1.9,.08,.4,0x8d7658,'timber','tflr')
    for(let i=0;i<5;i++) for(const k of [-1,1]) s.rod([k*.95,level-deck-2,.6+i*2.5],[k*.95,i%2?.5:.15,.6+i*2.5],.11,0x6b5744,'timber',.09,6)
    for(const k of [-1,1]) s.box(k*.8,-.24,5.6,.12,.16,11,0x6b5744,'timber','fblru')
  })
  m.solid(pose(jetty.x-ox,deck,133-oz),0,-.4,5.6,1.9,.4,11.2)
  for(const [x,z] of [[224,132.4],[240,133.2]]) m.out.put('nets',put(x,z,.3))
  for(const [x,z,yaw] of [[219,134,.4],[222.6,134.6,.1]]) m.out.put('punt',put(x,z,yaw))
  for(let i=0;i<30;i++) {
    const x=120+190*rng(),z=0+136*rng(), lane=115.7+(x-64)*-.0921
    if(Math.abs(z-lane)<5||fields.some(([a,b,c,d])=>x>a-3&&x<c+3&&z>b-3&&z<d+3)||cottages.some(([a,b])=>Math.hypot(a-x,b-z)<11)||mills.some(([a,b])=>Math.hypot(a-x,b-z)<12)||high(x,z)<-3.4) continue
    plants.add((['oak','birch','elm','apple'] as const)[i%4],x-ox,high(x,z)-.15,z-oz,rng()*6,.8+.4*rng())
  }
  for(const [x,z] of [[150,65],[163,58],[268,25],[229,30],[224,131.6],[197,62]]) work.push(x-ox,high(x,z)+.1,z-oz)
  ctx.mesh({name:'sheaves',...sheaf(),position:[0,0,0],ink:1,tone:1},{repeated:true,cellSize:60})
  ctx.place('sheaves',sheaves)
  m.floats('seats',seats)
  m.floats('work',work)
  plants.bake()
  m.finish()
}
