import type { BakeContext } from '../../core/site.ts'
import type { P } from '../_kit-baharna/stone.ts'
import type { Town } from './blocks.ts'

export function lights(ctx:BakeContext,t:Town) {
  const lamps=new Uint8Array(500*500*4)
  const front=new Uint8Array(500*200*4)
  const glow:P[]=[]
  for(const m of t.lamps) {
    const [x,y,z]=m.elements.slice(12,15)
    const h=y+m.elements[5]*2.86, u=(x+167)*1.45,v=(z+158)*1.06
    glow.push([x,h,z])
    for(let a=Math.floor(u)-13;a<=u+13;a++) for(let b=Math.floor(v)-10;b<=v+10;b++) {
      const k=(a+b*500)*4
      const value=255*Math.exp(-.26*Math.hypot((u-a)/1.45,(v-b)/1.06))
      if(value>lamps[k]) {
        lamps[k]=value
        lamps[k+1]=Math.round(h/80*255)
      }
    }
    t.lights.push([x,h,z])
  }
  for(const [x,y,z] of t.lights) {
    const i=z>58?0:z>-29?1:2
    const u=(x+150)*500/300,v=(y+3)*200/118, power=58+197*t.rng()
    for(let a=Math.round(u)-2;a<=u+2;a++) for(let b=Math.round(v)-3;b<=v+3;b++) {
      const k=(a+b*500)*4+i
      front[k]=Math.max(front[k],power*Math.exp(-.39*(a-u)**2-.21*(b-v)**2))
    }
  }
  ctx.texture('lamps',500,500,lamps)
  ctx.texture('elevation',500,200,front)
  const data=new Uint8Array(glow.length*8)
  const buffer=new Uint16Array(data.buffer)
  glow.forEach(([x,y,z],i)=>buffer.set([(x+180)*128,y*128,(z+180)*128],i*4))
  ctx.texture('haloes',2,glow.length,data)
}
