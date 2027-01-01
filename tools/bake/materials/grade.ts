import { execFileSync } from 'node:child_process'
import catalogue from '../../../content/materials.json' with { type:'json' }
import { random } from '../../../src/core/random.ts'
import { materialSide as side, type MaterialName } from '../../../src/render/material-layout.ts'
import { bond } from './bond.ts'
import { inclusions } from './inclusions.ts'

const count = side*side, mask = side-1
const sat = (v:number)=>Math.min(1,Math.max(0,v))
const smooth = (v:number)=>v*v*(3-2*v)
const ramp = (v:number)=>smooth(sat(v))
const mix = (a:number,b:number,t:number)=>a+(b-a)*t
const lum = (r:number,g:number,b:number)=>(r+2*g+b)*.25
const at = (x:number,y:number)=>(y&mask)*side+(x&mask)
const albedo = (v:number)=>Math.round(Math.min(236,Math.max(41,v)))
const field = ()=>new Float32Array(count)
const wrap = (x:number)=>x-Math.floor(x)
const sine = (v:number)=>Math.sin(v*2*Math.PI)

function interpolate(grid:Float32Array,n:number,scale:number) {
  const pixels=field()
  for (let y=0;y<side;y++) {
    const v=y*n/side,j=Math.floor(v), t=smooth(v-j)
    for (let x=0;x<side;x++) {
      const u=x*n/side,i=Math.floor(u),s=smooth(u-i)
      const k=(i+1)%n,r=j*n,h=((j+1)%n)*n
      pixels[y*side+x]=scale*mix(mix(grid[r+i],grid[r+k],s),mix(grid[h+i],grid[h+k],s),t)
    }
  }
  return pixels
}

// Cancel the roll of the scan's illumination without flattening stains.
function illumination(luma:Float32Array) {
  const n=4, grid=new Float32Array(n*n)
  for (let y=0;y<side;y++) for (let x=0;x<side;x++)
    grid[Math.floor(n*y/side)*n+Math.floor(n*x/side)]+=luma[at(x-side/8,y-side/8)]
  return interpolate(grid,n,n*n/count)
}

function centre(values:Uint8Array|Float32Array,stride=1,offset=0) {
  let total=0
  for (let i=offset;i<values.length;i+=stride) total+=values[i]
  const mean=total/count
  let variance=0
  for (let i=offset;i<values.length;i+=stride) variance+=(values[i]-mean)**2
  return { mean, sd:Math.sqrt(variance/count) }
}

function scan(bytes:Buffer,metres:number) {
  const rgb=bytes.subarray(0,3*count), elevation=bytes.subarray(3*count,4*count)
  const normals=bytes.subarray(4*count,7*count), rough=bytes.subarray(7*count,8*count), ao=bytes.subarray(8*count)
  const l=field()
  for (let i=0;i<count;i++) l[i]=lum(rgb[3*i],rgb[3*i+1],rgb[3*i+2])
  const light=illumination(l), L=centre(l), H=centre(elevation), A=centre(ao), R=centre(rough)
  const red=centre(rgb,3).mean-L.mean,blue=centre(rgb,3,2).mean-L.mean
  const dx=centre(normals,3).mean, dy=centre(normals,3,1).mean
  const tone=field(),warm=field(),cool=field(),height=field(),nx=field(),ny=field(),matte=field(),cavity=field()
  // A joint is a stopping edge for both colour and tangent-space filtering.
  const radius=Math.min(4,Math.max(1,Math.round(.004*side/metres)))
  const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-radius,-radius],[radius,-radius],[-radius,radius],[radius,radius]]
  const gain=18/Math.max(10,L.sd), relief=.16/Math.max(12,H.sd)
  for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
    const i=y*side+x
    let f=3*l[i], sx=3*normals[3*i], sy=3*normals[3*i+1], weight=3
    for (let k=0;k<offsets.length;k++) {
      const o=offsets[k], j=at(x+o[0],y+o[1])
      const w=1/(1+((l[i]-l[j])/17)**2+((elevation[i]-elevation[j])/22)**2)
      f+=w*l[j]
      sx+=w*normals[3*j]
      sy+=w*normals[3*j+1]
      weight+=w
    }
    const occluded=A.mean-ao[i]
    tone[i]=gain*(f/weight-mix(L.mean,light[i],.74)+occluded*.1)
    warm[i]=rgb[3*i]-l[i]-red
    cool[i]=rgb[3*i+2]-l[i]-blue
    height[i]=(elevation[i]-H.mean)*relief
    nx[i]=(sx/weight-dx)/127.5
    ny[i]=(sy/weight-dy)/127.5
    matte[i]=(rough[i]-R.mean)/255
    cavity[i]=sat(.96-occluded/205)
  }
  return {tone,warm,cool,height,nx,ny,matte,cavity}
}

export function grade(name:MaterialName) {
  const {metres,grading:g,sources}=catalogue.materials[name]
  const stride=9*count
  const input=execFileSync('/usr/bin/python3',['-I','tools/bake/materials/decode.py',String(side),
    ...sources.map(id=>'content/masters/materials/'+id)],{maxBuffer:sources.length*stride})
  const [a,b]=sources.map((_,i)=>scan(input.subarray(i*stride,(i+1)*stride),metres))
  const rng=random(name)
  const noise=(n:number)=>interpolate(Float32Array.from({length:n*n},()=>2*rng()-1),n,1)
  const wash=noise(6), vein=noise(21), pits=noise(91), grit=noise(278)
  const colour=new Uint8Array(count*4), relief=new Uint8Array(count*4), sculpt=field()
  const base=g.tint.match(/../g)!.map(c=>parseInt(c,16))
  const glaze=name==='turquoise', marble=name==='marble' || name==='lichenMarble'
  const polish=glaze || marble, paving=name==='flagstones'
  const polishedOnyx=name==='polishedOnyx' || name==='inlaidOnyx'
  const gain=sat((lum(base[0],base[1],base[2])-42)/75)*.44+.59
  const beds=bond(name,rng), inclusionsMap=inclusions(name)
  const scale=side/metres
  const board=name==='oak' || name==='timber'
  const planks=name==='oak' ? 7 : 9
  const nails=Float32Array.from({length:planks*2},()=>rng()-.5)
  for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
    const i=y*side+x, u=x/side, v=y/side
    const stain=wash[i]+.57*vein[i]+.25*pits[i]
    let share=0
    if (b) {
      if (name==='turf') share=ramp(.47+stain*1.12-.003*a.tone[i])
      else if (name==='path') share=.75*ramp(stain*1.23+.26)
      else if (name==='frozenEarth') share=.75*ramp(2*(stain-.63-a.height[i]))
      else if (name==='plasterWarm' || name==='plasterPale') share=.65*ramp(.86*stain+.38)
      else if (name==='trim' || name==='onyx' || name==='terracotta') share=.31
      else if (name==='limewash') share=.42+.52*ramp(stain-.07)
      else if (name==='mudBrick') share=.24+.48*ramp(stain+.12)
      else if (name==='leather') share=.26
      else if (name==='forestFloor') share=ramp(.24+stain+.018*b.tone[i]+b.height[i])
      else if (name==='blackSand') share=ramp(1.8*stain+2*b.height[i]-.84)
      else if (name==='moss') share=ramp(.27+stain-.024*a.cool[i])
      else if (name==='lichenMarble') share=ramp(.013*b.tone[i]+stain*.67+.31)
      else if (name==='ice' || name==='soot') share=ramp(.26+.76*stain)
      else share=sat(.44+.22*stain)
    }
    let l=a.tone[i],h=a.height[i],nx=a.nx[i],ny=a.ny[i],warm=a.warm[i],cool=a.cool[i]
    let rough=a.matte[i], cavity=a.cavity[i]
    if (b) {
      l=mix(l,b.tone[i],share)
      h=mix(h,b.height[i],share)
      nx=mix(nx,b.nx[i],share)
      ny=mix(ny,b.ny[i],share)
      warm=mix(warm,b.warm[i],share)
      cool=mix(cool,b.cool[i],share)
      rough=mix(rough,b.matte[i],share)
      cavity=mix(cavity,b.cavity[i],share)
    }
    l=l*g.contrast+stain*8
    h=.54+h
    rough=g.rough+rough*.77+.036*stain
    const mark=inclusionsMap.pigment[i], raised=inclusionsMap.relief[i]
    let rust=0,gold=0
    if (marble || polishedOnyx || name==='alabaster') {
      const band=sine(2*u-v+.43*wash[i]+.13*vein[i]+.023*pits[i])
      const seam=ramp(1-4*Math.abs(band))
      l=.57*l+(name==='alabaster' ? 9*band : 4*band)+(polishedOnyx ? 13 : -12)*seam
      // Veins in a polished face have no open cavity.
      cavity=mix(.98,cavity,name==='lichenMarble' ? share : .22)
      rough=mix(g.rough,rough,.44)
      h=.55+.23*(h-.54)
    }
    if (beds) {
      const {stone,edge,ex,ey,lap}=beds(u,v,vein[i],pits[i],grit[i],l)
      const joint=1-ramp((edge-.35)*.68), bevel=1-ramp(edge*.26)
      const broken=bevel*(.5+.5*grit[i])
      const depth=glaze ? .004 : polish ? .005 : paving ? .017 : name==='cyclopean' ? .057 : .024
      sculpt[i]=-depth*(.64*joint+.32*bevel+.2*broken)
      h=.66+.4*(h-.54)+.04*stone-.32*joint-.21*bevel
      l+=stone*(polish ? 8 : 15)-joint*(glaze ? -42 : 25)+bevel*(1-joint)*10
      warm+=stone*5
      cool-=stone*6
      rough+=bevel*.16
      cavity*=1-.53*joint-.14*bevel
      rust=polish ? 0 : bevel*ramp(stain+.2)
      if (name==='shingles') {
        const lip=1-ramp(ey*64)
        sculpt[i]+=.025*(.5-lap)*(1-lip)-.009*lip
        l+=12*lap-17*lip
        h+=.18*(.5-lap)
      } else if (name==='copper') {
        const fold=1-ramp(ex*41)
        const bare=ramp(.033*a.warm[i]-stain-.27)
        sculpt[i]=.021*fold+.004*bevel
        h=.52+.32*fold+.08*bevel
        warm+=256*bare
        cool-=198*bare
        rough-=.18*bare
        cavity=.98-.18*joint
      } else if (name==='coralStone') {
        sculpt[i]+=.013*raised
        l+=45*mark
        h+=.24*raised
        warm+=11*mark
        cool-=13*mark
        cavity*=1+.44*Math.min(0,mark)
      } else if (name==='lichenMarble') {
        l+=19-88*share
        warm-=14*share
        cool-=32*share
        rough+=.27*share
        sculpt[i]+=.012*share
        h+=.14*share
      } else if (paving) {
        const moss=(1-ramp(edge*.16))*ramp(.8+vein[i]+pits[i])
        l-=moss*27
        warm-=moss*11
        cool-=moss*24
        rough+=moss*.18
      }
    } else if (board) {
      const s=wrap(u-(name==='oak' ? .015 : .054))*planks
      const peg=nails[2*Math.floor(s)+Math.floor(2*v)]
      const dx=(wrap(s)-.47-.42*peg)*metres/planks
      const dy=(wrap(2*v)-.5-.022*peg)*metres/2
      const d=Math.sqrt(dx*dx+dy*dy)
      const head=1-ramp((d-.005)*420), ring=1-ramp((d-.006)*160)
      sculpt[i]=.005*head-.002*ring
      l-=29*head+16*ring
      h+=.18*head-.1*ring
      cavity*=1-.58*(ring-head)
      rough-=head*.29
      rust=.45*(1-ramp(d*43))
    } else if (name==='plasterWarm' || name==='plasterPale') {
      const crack=ramp((-b.tone[i]-9)/31)*share
      sculpt[i]=-.0048*crack+.002*stain
      h-=.38*crack
      l-=21*crack
      cavity*=1-.6*crack
      rust=ramp(-stain-.28)*.8
    } else if (name==='frozenEarth') {
      l+=116*share
      cool+=22*share
      rough+=.28*share
      h+=.15*share
      sculpt[i]=.012*share
    } else if (name==='turf') {
      warm-=16*share
      cool-=21*share
      l+=6-15*share
      h+=.22*(share-.5)
      sculpt[i]=.009*share
    } else if (name==='iron' || name==='bronze') {
      if (name==='iron') {
        rust=ramp((warm-cool-4)/29)
        rough+=rust*.17
      } else {
        rough=mix(g.rough,rough,.48)
      }
      sculpt[i]=.0017*(h-.54)+.0004*grit[i]
    } else if (name==='onyx') {
      const stroke=2*Math.PI*(73*u+49*v+.19*vein[i]+.28*wash[i])
      const groove=ramp(Math.sin(stroke)*1.5-.46)*ramp(.3-stain)
      sculpt[i]=-.0029*groove
      h-=.11*groove
      l-=groove*10
      rough+=.08*groove
    } else if (name==='trim') {
      const chisel=sine(141*u+39*v+.32*vein[i]+.14*pits[i]+.08*grit[i])
      const tooth=ramp(-chisel*1.6)*ramp(.79+stain+.37*grit[i])
      sculpt[i]=.002*h-.00135*tooth+.00037*grit[i]
      l+=4*grit[i]-14*tooth
      h-=.075*tooth
      cavity*=1-.14*tooth
    } else if (name==='snow') {
      l=Math.max(-37,l)
    } else if (name==='terracotta') {
      const grog=ramp((grit[i]-.55)*3)
      sculpt[i]=.00085*vein[i]+.00051*grit[i]+.00105*raised
      l+=6*grit[i]+14*grog-42*mark
      warm+=8*vein[i]-6*grog
      h+=.09*raised
      cavity*=1-.45*mark
      rough+=.06*grog
    } else if (name==='daub') {
      sculpt[i]=.002*mark+.003*wash[i]
      l+=23*mark
      cool-=25*mark
      h+=.12*mark
    } else if (name==='limewash') {
      l-=24*share
      cool-=11*share
      sculpt[i]=-.008*share
      h-=.14*share
    } else if (name==='thatch') {
      const edge=wrap(4*v+.13*vein[i]+.052*pits[i])
      const bundle=ramp(14*edge)*(1-ramp(edge))
      sculpt[i]=.016*bundle
      h+=.19*bundle
      l+=15*bundle
    } else if (name==='silk') {
      const x=sine(5*u),y=sine(5*v)
      const petal=ramp((.18-Math.abs(x*x+y*y-.75))*9)
      l+=petal*32
      warm+=14*petal
      cool-=42*petal
      h+=.16*petal
      rough-=.13*petal
      sculpt[i]=.00049*petal
    } else if (name==='basalt') {
      const flute=wrap(6*u+.07*wash[i]+.018*vein[i])
      const edge=1-ramp(Math.min(flute,1-flute)*12)
      const plane=Math.min(flute,1-flute)-.25
      sculpt[i]=.053*plane-.031*edge
      h+=.34*plane-.19*edge
      l-=12*edge
      cavity*=1-.44*edge
    } else if (name==='glassCliff') {
      const fracture=ramp(-b.tone[i]*.027-1)
      const facet=Math.abs(sine(2*u+v+.047*wash[i]))-.6
      sculpt[i]=.067*facet-.011*fracture
      l+=32*fracture+10*facet
      cool+=21*fracture
      warm-=54*fracture
      rough+=.19*fracture
    } else if (name==='inlaidOnyx') {
      const x=Math.abs(wrap(3*u)-.5), y=Math.abs(wrap(3*v)-.5)
      const line=Math.min(Math.abs(Math.max(x,y)-.457),Math.abs(x+y-.52)*.707)
      gold=1-ramp((line-.0035)*206)
      sculpt[i]=.0018*gold
      rough=mix(rough,.29,gold)
      h+=.06*gold
    } else if (name==='bone') {
      const pores=ramp(-2.7*grit[i]-1.4)
      sculpt[i]=-.00086*pores
      l-=pores*27
      cavity*=1-.33*pores
    } else if (name==='skullGravel') {
      const exposed=.74+.26*ramp(stain+.51)
      sculpt[i]=.047*raised*exposed
      l+=53*mark*exposed
      h+=.46*raised*exposed
      cavity*=1+.67*Math.min(0,mark)
    } else if (name==='blackMud' || name==='wetSand') {
      const water=ramp(3*(.53-h)-.38*stain)
      h=mix(h,.36,water)
      nx*=1-water
      ny*=1-water
      l-=20*water
      rough=mix(rough+.12,.16,water)
      cavity=mix(cavity,.97,water)
    } else if (name==='furrows' || name==='dune') {
      const field=name==='furrows'
      const phase=field ? 8*u+.14*wash[i]+.031*vein[i] : 13*v+.29*wash[i]+.035*vein[i]
      const wave=sine(phase)+.26*sine(2*phase+.21)
      sculpt[i]=(field ? .036 : .011)*wave*(1+.24*wash[i])
      h+=.18*wave
      l+=(field ? 11 : 5)*wave
      cavity*=1-(field ? .4 : .15)*ramp(-wave)
    } else if (name==='forestFloor') {
      l-=15*share
      h+=.16*share
      sculpt[i]=.019*share
    } else if (name==='moss') {
      l-=8*share
      warm-=9*share
      cool-=22*share
      h+=.23*share
      sculpt[i]=.019*share
    } else if (name==='fungus') {
      const bloom=ramp(2.1*(stain+.29*pits[i]))
      l+=46*mark-27*bloom
      h+=.21*raised+.26*bloom
      sculpt[i]=.005*raised+.014*bloom
      warm+=17*bloom
      rough+=.15*raised
    } else if (name==='lava') {
      l-=32*mark
      sculpt[i]=.005*raised*ramp(.85+stain)
      h+=.15*raised
      cavity*=1-.69*mark
      rust=ramp(1.2*stain)
    } else if (name==='ash') {
      const cinder=ramp(a.tone[i]*.034-.33)
      l-=61*cinder
      h+=.14*cinder
      sculpt[i]=.01*cinder
    } else if (name==='blackSand') {
      l+=27*share
      h+=.23*share
      rough-=.23*share
      sculpt[i]=.014*share
    } else if (name==='ice') {
      const frost=ramp(-a.tone[i]*.036-.59)
      l+=55*share+61*frost
      h+=.17*share-.11*frost
      rough+=.26*share
      sculpt[i]=.013*share-.005*frost
    } else if (name==='lunarCrust') {
      l+=21*mark
      sculpt[i]=.056*raised*(1+.28*vein[i]+.13*pits[i])
      h+=.36*raised
      cavity*=1+.31*Math.min(0,mark)
    }
    l+=2*grit[i]-rust*17
    const r=warm*g.chroma+rust*12, bTone=cool*g.chroma-rust*19
    colour[4*i]=albedo(mix(base[0]+(l+r)*gain,223,gold))
    colour[4*i+1]=albedo(mix(base[1]+(l-.5*(r+bTone))*gain,169,gold))
    colour[4*i+2]=albedo(mix(base[2]+(l+bTone)*gain,75,gold))
    colour[4*i+3]=Math.round(sat(h)*255)
    a.nx[i]=nx*g.relief
    a.ny[i]=ny*g.relief
    relief[4*i+2]=Math.round(Math.max(.15,sat(rough))*255)
    relief[4*i+3]=Math.round(sat(cavity)*255)
  }
  for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
    const i=y*side+x
    const nx=a.nx[i]+.5*scale*(sculpt[at(x-1,y)]-sculpt[at(x+1,y)])
    const ny=a.ny[i]+.5*scale*(sculpt[at(x,y-1)]-sculpt[at(x,y+1)])
    const f=127.5/Math.sqrt(1+nx*nx+ny*ny)
    relief[4*i]=Math.round(127.5+f*nx)
    relief[4*i+1]=Math.round(127.5+f*ny)
  }
  return {colour,relief}
}
