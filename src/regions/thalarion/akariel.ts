import { Form, pose, sides, tau, type P } from '../_kit-coast/form.ts'

const lead=0x555361, bronze=0xccbc9f, bone=0xe1d7c6, obsidian=0x292a38

// Two circular shoulders converge at an acute apex.
export function jamb(t:number,r:number,s:number,z:number):P {
  const a=t*1.24
  return [s*(r*Math.cos(a)-6.5),34+r*Math.sin(a),z]
}

function wing(m:Form,s:number) {
  const x=22.4*s
  const feather=(i:number,t:number):P=>{
    const u=i/10
    return [x+s*(2+6*t+4*Math.sin(2.74*t)-4*u),26-10*u+22*t-8*u*t,3.4+t*.85-u*1.8]
  }
  for(let i=0;i<=10;i++) {
    const rib=Array.from({length:12},(_,k)=>feather(i,k/11))
    m.tube(i%2?0xa79c95:0xc1b4a7,rib,t=>.16+1.52*(1-t)**.68,7)
    m.tube(bronze,rib.map(([a,b,c],j)=>[a,b,c+.08+1.44*(1-j/11)**.68]),t=>.13-.09*t,5)
  }
  m.tube(lead,[[x+s,10,2],[x+2*s,15,2.6],[x,23,2.74],[x-s,27,4],[x-2*s,31,3.5]],t=>1.2+1.58*Math.sin(t*3.14),12)
  for(let j=0;j<9;j++) {
    const a=j/8
    const b=x+s*(a-.5)*4
    m.tube(0x8a8079,[[b,23,4],[b+.63*s,15,4.45],[b+1.6*s,11,4],[b-1.1*s,6,3]],t=>.68-.58*t,6)
  }
  m.oval(bone,x-s*2.2,31.25,3.8,2.3,2.4,2.4,12)
  m.tube(bronze,[[x-2*s,31,4.4],[x-s*4,30.7,5.6],[x-s*5,29.5,5.95]],t=>1.05-.98*t)
  m.oval(obsidian,x-2.7*s,31.65,6,.68,.39,.36,8)
  m.rod(bronze,[x-s*4,31.93,6.12],[x+s*.27,32.5,5.46],.28,.44,8)
  for(let j=0;j<6;j++) m.rod(lead,[x-s,32,3+j*.31],[x+(3+j*.32)*s,36-j*.45,3.81],.86,.14)
}

function scroll(m:Form,x:number,y:number,r:number,s:number,z:number) {
  const points=Array.from({length:37},(_,i):P=>{
    const t=i/36, a=9.34*t
    return [s*(x+r*(1-t*.85)*Math.cos(a)),y+r*(1-t*.85)*Math.sin(a),z+.56*Math.cos(t*3.14)]
  })
  m.tube(bronze,points,t=>r*(.114-.08*t),7)
  for(let i=0;i<12;i+=2) {
    const [a,b,c]=points[i], [d,e]=points[i+2]
    m.tube(bone,[[a,b,c],[d,e,c+.65],[d-s*r*.22,e+r*.37,c+.1]],t=>.052+.32*Math.sin(t*3.14))
  }
}

export function portal() {
  const m=new Form('Akariel'), body=new Form('vault')
  m.box(lead,0,59,-8,66,10,17)
  body.box(0,0,54,-8,66,15,17)
  for(const s of sides) {
    for(const o of [m,body]) {
      o.box(lead,s*23,-6,-8,19,40,17)
      o.box(lead,s*29,33,-8,7.9,26.5,16.92)
      o.patch(0x635e65,24,1,(u,v)=>jamb(u,20,s,-16.54+17.18*(s===1?1-v:v)))
      o.box(lead,s*19.72,34,-8,12.49,25.4,16.94)
      for(const side of sides) {
        const z=side>0?.59:-16.5
        o.patch(lead,24,1,(u,v)=>{
          const t=s===side?1-u:u
          const [x,y]=jamb(t,20,s,z)
          return v?[s*(26-26*t),59.4,z]:[x,y,z]
        })
      }
    }
    for(let i=0;i<5;i++) {
      const r=20.26+1.12*i,x=(r-6.5)*s,c=i%2?0x857979:bronze
      const curve=Array.from({length:25},(_,j)=>jamb(j/24,r,s,1.13))
      m.tube(c,[[x,0,1.13],...curve],()=>.74,9)
      m.tube(0xb2a49a,curve.map(([a,b])=>[a,b,-16.54]),()=>.68,8)
      m.rod(0xb2a49a,[x,0,-16.54],[x,34,-16.54],.7)
      m.box(0x7d746f,x,.73,1.4,1.2,2.4,2.2)
      m.box(bone,x,32,1.22,1.18,.7,2.6)
    }
    for(let i=0;i<6;i++) {
      const z=-2-i*2.56
      m.tube(0x423d48,Array.from({length:25},(_,j)=>jamb(j/24,20,s,z)),()=>.29)
      m.rod(0x57525a,[s*13.5,1,z],[s*13.5,34,z],.29)
    }
    for(const [x,y,r] of [[23,8,5.84],[26,51,6.5],[16,58,5.3],[6,63,3.89],[29,16,3]]) scroll(m,x,y,r,s,1.57)
    for(const [x,y,r,tilt] of [[29,4,6,.2],[28,36,5.4,-.49],[20,38,4,.5]]) {
      const p=Array.from({length:19},(_,k):P=>{
        const u=k/18
        return [s*(x-r*Math.sin(3.14*u)+tilt*r*u),y+2*r*u,1.87+1.26*Math.sin(5.2*u)]
      })
      m.tube(bone,p,t=>.24+.44*Math.sin(t*3.14),8)
    }
    m.tube(0xd0bda4,[[s*33,2,1],[s*32,26,1],[s*32,58,1],[s*29,66,1],[s*21,68,1],
      [s*7,66,1],[0,70,1]],t=>.61+.71*Math.sin(3.14*t),10)
    for(let i=0;i<8;i++) {
      const x=s*(6+i*3.6)
      m.rod(i%2?bronze:bone,[x,62,0],[x,70+3*Math.sin(i*1.4),0],.99,.041,7)
    }
    wing(m,s)
    m.at(pose(s*7,59,1),()=>{
      for(let k=0;k<9;k++) m.rod(0x847778,[0,1,0],[s*(k+2),5+Math.cos(k*.47)*3,1],.83,.14)
    })
  }
  for(let j=0;j<6;j++) m.oval(j%2?0x8e8071:0x696068,0,61,j*.67,5-j*.5,6-j*.57,2,12)
  m.oval(obsidian,0,61,5.35,2.24,1.27,.57,12)
  m.oval(bronze,0,61,5.86,.48,1.18,.21,9)
  for(let i=-3;i<=3;i++) {
    const x=i*.74
    m.rod(bone,[x,59,4.57],[x*.32,50+Math.abs(x)*1.5,3],.65,.06,8)
  }
  return {m,body}
}

export function battlement() {
  const m=new Form('thousand wonders')
  m.box(0x434755,0,-35,-10,32,99,20)
  for(let i=-2;i<=2;i++) {
    const x=i*6.4
    m.box(i%2?0x565961:0x505462,x,-12,.38,6.36,72,.96)
    m.box(0x686675,x,-8,1,.79,71,1.19)
    m.box(0x867b78,x,54.5,1.5,1.23,6,1.23)
    m.rod(0x978575,[x,63,1.22],[x,68,1.22],.86,.04,7)
  }
  for(const [h,d,w] of [[0,3.3,7],[55,2.2,1.5],[61,2.7,2],[64,2.9,.7]])
    m.box(0x746f72,0,h,d/2,32,w,d)
  for(let i=0;i<8;i++) {
    const x=i*4-14
    for(const s of sides) m.tube(0xb4a99a,Array.from({length:8},(_,k)=>{
      const t=k/7
      return [x+2*s*t,58.74+1.68*Math.cos(t*tau*.5),1.46]
    }),()=>.32)
    m.oval(bronze,x,58.27,1.44,.55,.82,.63)
  }
  return m
}
