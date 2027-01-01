import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell } from './shell.ts'

export interface Bridge {
  length:number; spans:readonly number[]; pier:number
  half:number // clear half width of the roadway
  wall:number // thickness of the parapets
  deck(s:number):number
  spring:number // height where the arches rise
  foot:(s:number)=>number // riverbed
  victim?:number // the pier with the stone of another colour
}

// Runs along +X from the foot of the first ramp. Every course is stone, nothing hangs.
export function bridge(s:Shell,b:Bridge,solid:(p:Vec3[])=>void) {
  const {length,spans,pier,half,wall,deck,spring,foot}=b
  const outer=half+wall, total=spans.reduce((a,c)=>a+c,0)+pier*(spans.length-1)
  const start=(length-total)/2, step=1.05
  const arches=spans.map((w,i)=>{
    const a=start+spans.slice(0,i).reduce((q,c)=>q+c+pier,0)
    const crown=Math.min(deck(a+w/2)-1.25,spring+w/2)
    return {a,b:a+w,mid:a+w/2,r:w/2,rise:crown-spring}
  })
  const under=(x:number)=>{
    const o=arches.find(o=>x>o.a&&x<o.b)
    return o ? spring+o.rise*Math.sqrt(Math.max(0,1-((x-o.mid)/o.r)**2)) : undefined
  }
  function both(p:Vec3[],tint:number,kind:'ashlar'|'rubble'|'plaster',seed?:number) {
    s.poly(p,tint,kind,seed)
    s.poly([p[1],p[0],...p.slice(2).reverse()].map(([x,y,z])=>[x,y,-z] as Vec3),tint,kind,seed)
  }
  s.run=[1,0,0]
  const cuts=new Set<number>()
  // Accumulating metres can overshoot the last pier, where the fractional arch power is undefined.
  for(let i=0,n=Math.round(length/2);i<=n;i++) cuts.add(length*(i/n))
  for(const o of arches) for(let i=0;i<=18;i++) cuts.add(o.mid-o.r*Math.cos(Math.PI*i/18))
  const xs=[...cuts].sort((p,q)=>p-q).filter((x,i,all)=>!i||x-all[i-1]>.02)
  for(let i=1;i<xs.length;i++) {
    const a=xs[i-1],c=xs[i],m=(a+c)/2, open=under(m)!==undefined
    const lo=(x:number)=>open?under(Math.min(Math.max(x,arches.find(o=>m>o.a&&m<o.b)!.a+1e-4),arches.find(o=>m>o.a&&m<o.b)!.b-1e-4))!:foot(m)
    const ya=deck(a),yc=deck(c)
    both([[a,lo(a),outer],[c,lo(c),outer],[c,yc-.05,outer],[a,ya-.05,outer]],ink.stone,'ashlar')
    // The string course under the parapet, its coping, and the road between.
    both([[a,ya-.05,outer+.14],[c,yc-.05,outer+.14],[c,yc+.2,outer+.14],[a,ya+.2,outer+.14]],ink.pale,'ashlar')
    both([[a,ya+.2,outer+.14],[c,yc+.2,outer+.14],[c,yc+.24,outer],[a,ya+.24,outer]],ink.pale,'plaster')
    both([[c,yc-.05,outer+.14],[a,ya-.05,outer+.14],[a,ya-.1,outer],[c,yc-.1,outer]],ink.dark,'plaster')
    both([[a,ya+.24,outer],[c,yc+.24,outer],[c,yc+step-.12,outer],[a,ya+step-.12,outer]],ink.stone,'ashlar')
    both([[c,yc,half],[a,ya,half],[a,ya+step-.12,half],[c,yc+step-.12,half]],ink.stone,'ashlar')
    both([[a,ya+step-.12,outer+.07],[c,yc+step-.12,outer+.07],[c,yc+step+.04,outer+.02],[a,ya+step+.04,outer+.02]],ink.pale,'ashlar')
    both([[c,yc+step-.12,half-.07],[a,ya+step-.12,half-.07],[a,ya+step+.04,half-.02],[c,yc+step+.04,half-.02]],ink.pale,'ashlar')
    both([[a,ya+step+.04,outer+.02],[c,yc+step+.04,outer+.02],[c,yc+step+.04,half-.02],[a,ya+step+.04,half-.02]],ink.pale,'ashlar')
    s.quad([a,ya,half],[c,yc,half],[c,yc,-half],[a,ya,-half],0x97907f,'paving',-3)
    for(const k of [-1,1]) {
      solid([[a,ya+step,k*half],[c,yc+step,k*half],[c,yc-.5,k*half],[a,ya-.5,k*half]])
      solid([[a,ya+step,k*outer],[c,yc+step,k*outer],[c,lo(c),k*outer],[a,lo(a),k*outer]])
      solid([[a,ya+step,k*half],[c,yc+step,k*half],[c,yc+step,k*outer],[a,ya+step,k*outer]])
    }
    solid([[a,ya,-half],[c,yc,-half],[c,yc,half],[a,ya,half]])
    if(open) {
      s.quad([a,lo(a),-outer],[c,lo(c),-outer],[c,lo(c),outer],[a,lo(a),outer],ink.dark,'ashlar')
      solid([[a,lo(a),-outer],[c,lo(c),-outer],[c,lo(c),outer],[a,lo(a),outer]])
    }
  }
  // Without ends one looks into the hollow parapet and sees its coping as a loose slab.
  for(const x of [0,length]) {
    const y=deck(x)
    const cap=(tint:number,...section:[z:number,y:number][])=>both((x ? section.toReversed() : section).map(([z,h])=>[x,y+h,z]),tint,'ashlar')
    cap(ink.stone,[half,0],[outer,0],[outer,step-.12],[half,step-.12])
    cap(ink.pale,[half-.07,step-.12],[outer+.07,step-.12],[outer+.02,step+.04],[half-.02,step+.04])
    cap(ink.pale,[outer,-.1],[outer+.14,-.05],[outer+.14,.2],[outer,.24])
    for(const k of [-1,1]) solid([[x,y,k*half],[x,y,k*outer],[x,y+step,k*outer],[x,y+step,k*half]])
  }
  s.run=undefined
  // Voussoirs stand proud of the wall.
  for(const o of arches) for(let i=0,n=Math.round(o.r*2.3);i<n;i++) {
    const at=(t:number,grow:number,z:number):Vec3=>{
      const a=Math.PI*t/n
      return [o.mid-(o.r+grow)*Math.cos(a),spring+(o.rise+grow)*Math.sin(a),z]
    }
    const g=i%2?ink.pale:0xb3a68f, t=i+.94
    both([at(i,-.02,outer+.1),at(t,-.02,outer+.1),at(t,.72,outer+.1),at(i,.72,outer+.1)],g,'ashlar',i/n)
    both([at(i,.72,outer+.1),at(t,.72,outer+.1),at(t,.72,outer),at(i,.72,outer)],g,'ashlar',i/n)
    both([at(t,-.02,outer+.1),at(i,-.02,outer+.1),at(i,-.02,outer-.1),at(t,-.02,outer-.1)],g,'ashlar',i/n)
  }
  for(let i=1;i<arches.length;i++) {
    const x=arches[i-1].b+pier/2, w=pier/2, y0=foot(x)-1.5, y1=spring+arches[0].rise*.62, nose=outer+w*1.05, shaft=w+.25
    const plan:[number,number][]=[[-shaft,outer],[-shaft*.55,nose-.6],[0,nose],[shaft*.55,nose-.6],[shaft,outer]]
    const courses=[y0,spring-.4,spring+1.4,spring+2.7,y1]
    for(let j=0;j<4;j++) for(let e=0;e<4;e++) {
      const [a,c]=plan[e],[d,f]=plan[e+1], grow=j?0:.25
      const red=b.victim===i&&j===2&&(e===1||e===2)
      both([[x+a,courses[j],c+grow],[x+d,courses[j],f+grow],[x+d,courses[j+1],f+grow],[x+a,courses[j+1],c+grow]],red?0x9c4033:ink.stone,'ashlar',red?.5:undefined)
      if(!j) both([[x+a,courses[1],c+grow],[x+d,courses[1],f+grow],[x+d,courses[1]+.2,f],[x+a,courses[1]+.2,c]],ink.pale,'plaster')
      if(j) for(const k of [-1,1]) solid([[x+a,courses[j],k*c],[x+d,courses[j],k*f],[x+d,courses[j+1],k*f],[x+a,courses[j+1],k*c]])
    }
    for(let e=0;e<4;e++) {
      const [a,c]=plan[e],[d,f]=plan[e+1]
      both([[x+a*1.12,y1,c+.12],[x+d*1.12,y1,f+.12],[x,y1+2.7,outer]],ink.pale,'ashlar')
      both([[x+d*1.12,y1,f+.12],[x+a*1.12,y1,c+.12],[x+a,y1-.2,c],[x+d,y1-.2,f]],ink.pale,'plaster')
      for(const k of [-1,1]) solid([[x+a,y1,k*c],[x+d,y1,k*f],[x,y1+2.7,k*outer]])
    }
    for(const k of [-1,1]) s.quad([x+k*w,y0,k*outer],[x+k*w,y0,-k*outer],[x+k*w,spring,-k*outer],[x+k*w,spring,k*outer],ink.stone,'ashlar')
  }
  for(const o of [arches[0],arches.at(-1)!]) {
    const left=o===arches[0], x=left?o.a:o.b, y=foot(x)-1.5
    s.quad(...(left?[[x,y,outer],[x,y,-outer],[x,spring,-outer],[x,spring,outer]]:[[x,y,-outer],[x,y,outer],[x,spring,outer],[x,spring,-outer]]) as [Vec3,Vec3,Vec3,Vec3],ink.stone,'ashlar')
  }
}
