import { random } from '../../../src/core/random.ts'
import { materialSide as side, type MaterialName } from '../../../src/render/material-layout.ts'

const smooth=(x:number)=>{
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

// Stamp in local radii, including across both edges of the tile.
export function inclusions(name:MaterialName) {
  const rng=random(name+' inclusions')
  const relief=new Float32Array(side*side), pigment=new Float32Array(side*side)
  function stamp(cx:number,cy:number,r:number,draw:(i:number,x:number,y:number)=>void) {
    const angle=rng()*Math.PI*2,s=Math.sin(angle)/r,c=Math.cos(angle)/r
    for (let y=Math.ceil(cy-r);y<=cy+r;y++) for (let x=Math.ceil(cx-r);x<=cx+r;x++) {
      const u=(x-cx)*c-(y-cy)*s,v=(x-cx)*s+(y-cy)*c
      if (u*u+v*v<1) draw((y&(side-1))*side+(x&(side-1)),u,v)
    }
  }
  function scatter(n:number,min:number,max:number,draw:(i:number,x:number,y:number)=>void) {
    for (let k=0;k<n;k++) stamp(rng()*side,rng()*side,min+(max-min)*rng()**3,draw)
  }
  if (name==='daub') {
    scatter(1700,5,27,(i,x,y)=>{
      const fibre=smooth(1.5-13*Math.abs(y+.13*x*x))*smooth(3-3*Math.abs(x))
      pigment[i]=Math.max(pigment[i],fibre)
    })
  } else if (name==='fungus') {
    scatter(1600,2,19,(i,x,y)=>{
      const d=Math.sqrt(.94*x*x+1.58*y*y)+.05*Math.sin(x*13)
      const cap=smooth(1.38-1.5*d)
      relief[i]=Math.max(relief[i],cap)
      pigment[i]+=smooth(1.9-3*d)-.4*smooth(4-4*d)
    })
  } else if (name==='terracotta' || name==='lava') {
    const clay=name==='terracotta'
    scatter(clay ? 12300 : 4900,1.2,clay ? 3.7 : 10,(i,x,y)=>{
      const d=Math.sqrt(.92*x*x+1.42*y*y)+.054*Math.sin(11*x+4*y)
      pigment[i]=Math.max(pigment[i],smooth(1.45-2*d))
      relief[i]+=smooth(4-4*d)-2*smooth(2.7-3.7*d)
    })
  } else if (name==='coralStone') {
    for (let k=0;k<115;k++) {
      const x=rng()*side,y=rng()*side
      for (let j=0;j<17;j++) {
        const a=rng()*Math.PI*2,r=38*rng()
        stamp(x+Math.cos(a)*r,y+Math.sin(a)*r,3+9*rng(),(i,u,v)=>{
          const d=Math.sqrt(u*u+v*v)+.045*Math.cos(7*Math.atan2(v,u))
          const shell=smooth((1-d)*2.8)*smooth((d-.16)*5)
          relief[i]=Math.max(relief[i],shell)
          pigment[i]=Math.max(pigment[i],shell)-smooth(1.2-d*4)
        })
      }
    }
  } else if (name==='lunarCrust') {
    for (let k=0;k<195;k++) {
      const radius=7+103*rng()**4, age=.4+.6*rng()
      stamp(rng()*side,rng()*side,radius,(i,x,y)=>{
        const d=Math.sqrt(x*x+1.09*y*y)+.027*Math.sin(x*18+y*5)+.016*Math.sin(28*y)
        const rim=Math.exp(-((d-.63)**2)*84)
        const bowl=smooth(1.56-2.54*d)
        relief[i]+=radius/103*age*(.32*rim-bowl)
        pigment[i]+=age*(rim-.8*bowl)
      })
    }
  } else if (name==='skullGravel') {
    scatter(245,9,46,(i,x,y)=>{
      const knob=Math.exp(-((Math.abs(x)-.68)**2)*135)
      const fragment=smooth(4-4.8*Math.abs(x))*smooth(1.9+1.4*knob-12*Math.abs(y-.05*x*x))
      relief[i]=Math.max(relief[i],fragment*.33)
      pigment[i]=Math.max(pigment[i],fragment*.8)
    })
    for (let k=0;k<17;k++) {
      const turn=rng()-.5, buried=rng()
      stamp(rng()*side,rng()*side,48+23*rng(),(i,x,y)=>{
        const z=x+turn*(.52-y)*.62
        const dome=1-2.45*x*x-2.1*(y-.17)**2
        const jaw=1-7*z*z-13*(y+.45)**2
        const mask=smooth(6*Math.max(dome,jaw))*smooth(2.8+y*3.5-buried*2+x)
        const orbit=smooth(1.9-51*(Math.abs(z)-.247)**2-76*(y+.11+.05*z)**2)
        const nose=smooth(2-17*Math.abs(z)-120*(y+.34)**2)
        const teeth=smooth(1.6-16*Math.abs(y+.57))*(.55+.45*Math.cos(68*z))
        const holes=orbit+nose+.28*teeth
        relief[i]=relief[i]*(1-mask)+mask*(Math.sqrt(Math.max(0,dome,jaw*.39))-.62*holes)
        pigment[i]=pigment[i]*(1-mask)+mask*(1-1.89*holes)
      })
    }
  }
  return {relief,pigment}
}
