import { Pearl, milk, rose, lilac, snow, pearl, gilt, sun, rim, jade, glass, lamp, oak, wood, pose, sides } from './stone.ts'

const pi=Math.PI
export const face=7.1
const bay=2*face*Math.tan(pi/8)

// The first gallery looks into the street, under the projecting second floor.
export function frontage(m:Pearl,kind:number) {
  const stone=[snow,lilac,milk][kind],l=m.level
  const h=kind===2?9:6,depth=kind===1?.98:.55
  // Keep the feet of even the farthest towers in a sightline through a gate.
  if(l===3) {
    m.at(pose(0,0,0,pi/8),()=>{
      m.turn(stone,0,0,[[-.5,7.68],[h+1.7,7.68],[h+2.29,9.12],[h+2.39,7.68],[16.1,7.68],[17.2,8.68],[18.2,0]],8)
    })
    m.around(8,face+.04,0,()=>{
      m.light(glass,1.54,h-1.75,1.9,3)
      m.at(pose(0,h+2.54,0),()=>m.light(glass,.98,2.31,1,2))
    })
    return
  }
  m.around(8,face,0,i=>{
    const n=l<2?10:4
    for(const s of sides) {
      const x=1.54*s,a=s>0?x:-bay/2,b=s>0?bay/2:x
      m.face(stone,[a,-.5,0],[b,-.5,0],[b,18,0],[a,18,0])
      m.patch(pearl,1,1,(u,v)=>[x,(h-1.75)*(s>0?u:1-u),-depth*v])
    }
    const edge=(u:number)=>h-1.75+1.94*Math.sin(pi*u)
    m.patch(stone,n,1,(u,v)=>[-1.54*Math.cos(pi*u),v?18:edge(u),0])
    m.patch(rose,n,1,(u,v)=>[1.54*Math.cos(pi*u),edge(u),-depth*v])
    m.at(pose(0,0,-depth),()=>m.light(glass,1.54,h-1.75,1.94,n))
    for(const s of sides) m.at(pose(s*1.04,h+2.34,.052),()=>m.light((i+s+kind)%3?lamp:glass,.71,2.41,1.03,n))
    m.box(milk,0,h+1.94,.29,4.68,.4,kind===1?.91:2.08)
    m.rod(snow,[bay/2,-.1,0],[bay/2,16.7,0],.52,.37,l?6:12)
    m.box(wood,0,.08,-depth+.11,2.68,3.29,.18)
  })
  m.at(pose(0,0,0,pi/8),()=>{
    m.turn(stone,0,0,[[15.34,7.58],[16.24,8.63],[16.72,8.75],[17.72,8.21],[18.18,7.4],[18.2,0]],8)
    m.band(gilt,16.56,8.82,.23,8)
  })
}

export function loggia(m:Pearl,kind:number) {
  const h=kind===2?9:6,l=m.level,depth=kind===1?.98:.55
  m.reveal(1.54,h-1.75,1.94,l>1?6:12,l>1?[[0,0],[.12,.41,milk],[.36,0,snow]]:
    [[0,-.03],[.06,.31,rose],[.19,.42,snow],[.26,.39,gilt],[.41,.16,milk],[.44,-.04,pearl]])
  if(l===3) return
  m.box(milk,0,-.24,-.1,3.13,.42,1.84)
  m.box(gilt,0,h+2.12,kind===1?.76:1.35,4.64,.095,.056)
  for(const s of sides) {
    const x=1.04*s
    m.at(pose(x,h+2.34,0),()=>m.reveal(.71,2.41,1.03,l<2?8:4,[[0,0],[.02,.28,milk],[.22,.19,snow],[.25,0,milk]]))
    if(l<2) {
      m.slab(snow,2.21*s,-.4,.04,1.39,.98,.93)
      m.slab(rose,2.21*s,.58,.04,1.37,.21,.76)
      m.box(oak,s*.65,.42,-depth+.226,1.17,2.65,.095)
      m.slab(wood,s*.65,.52,-depth+.286,.91,2.4,.085)
      m.oval(gilt,s*.22,1.43,-depth+.37,.1,.11,.09)
      m.petal(gilt,s*.65,.79,-depth+.34,.36,1.82,.076)
      for(const v of [-.24,.24]) m.rod(gilt,[x+v,h+2.34,.15],[x+v,h+5.59,.15],.065,.065,5)
      if(kind!==1) {
        m.rod(milk,[1.83*s,h+.79,.07],[1.83*s,h+1.96,1.07],.21,.32,6)
        m.box(milk,2.14*s,h+2.27,.65,.26,.94,1.44)
      } else m.at(pose(2.05*s,.58,.42),()=>m.column(rose,.26,7.58,8))
    }
  }
  if(kind!==1) {
    m.box(milk,0,h+3.19,1.33,4.67,.17,.31)
    for(let i=-4;i<=4;i++) m.rod(snow,[.49*i,h+2.28,1.32],[.49*i,h+3.23,1.32],.105,.078,5)
  }
  if(l>1) return
  m.at(pose(bay/2,0,0,pi/8),()=>{
    m.band(gilt,1.21,.59,.17,10)
    m.turn(milk,0,0,[[.1,.69],[.95,.74],[1.19,.57],[1.52,.53],[1.67,.46]],10)
    m.turn(milk,0,0,[[14.84,.36],[15.34,.64],[15.73,.69],[16.36,.93]],10)
  })
  m.rod(sun,[0,3.34,-depth+.18],[0,h+.03,-depth+.18],.065,.05,5)
  m.box(gilt,0,3.3,-depth+.19,2.94,.105,.12)
  m.oval(jade,0,h+.57,.33,.41,.56,.19,8)
  if(l) return
  for(let i=-2;i<=2;i++) m.petal(i%2?gilt:snow,i*.37,h+.99-Math.abs(i)*.15,.048,.32,.87,.15)
  for(const s of sides) for(let i=0;i<3;i++) {
    m.rod(gilt,[s*(.39+.42*i),3.36,-depth+.09],[s*(.39+.42*i),h-.12-.16*i*i,-depth+.09],.042,.042,5)
    m.box(rim,s*.92,.73+i*.95,-depth+.35,1.07,.069,.069)
  }
}

// Each gallery is a storey. The core steps back behind the row of lights.
export function drum(m:Pearl) {
  const l=m.level,n=l===3?8:12
  m.turn(rose,0,0,[[0,0],[0,7]],n)
  m.turn(milk,0,0,l>=2?[[0,7],[19,7],[20,7.52],[21,6.88],[28,6.88],[29.9,8.19],[31,8.19],[32,6.9]]:
    [[0,7],[2,7],[19,6.96],[20,7.5],[20.6,7.51],[21.2,6.81],[28.4,6.81],[29.8,8.07],[30.71,8.07],[31.2,7.54],[32,7]],n)
  m.around(l>=2?8:12,l>=2?7.02:6.85,21.18,i=>{
    m.light(i%4?glass:lamp,.91,5.35,1.42,l===3?1:l===2?2:5)
    if(l<2) {
      m.rod(snow,[1.71,-.72,-.06],[1.71,8.97,-.06],.32,.24,5)
      if(!l) m.reveal(.91,5.35,1.42,6,[[0,-.1],[0,.26,milk],[.22,.3,snow],[.36,-.17,milk]])
    }
  })
  if(l>=2) {
    m.turn(gilt,0,0,[[30.22,8.27],[30.78,8.27]],n)
    m.around(6,7.03,5.86,()=>m.light(glass,.69,8.76,1.28,2))
    return
  }
  m.band(gilt,30.31,8.17,.42,n)
  m.around(6,7.06,4.1,i=>{
    m.light(i%3?glass:lamp,.74,9.64,1.68,5)
    m.reveal(.75,9.64,1.68,5,[[0,-.09],[.06,.33,snow],[.35,-.02,rose]])
    if(!l) m.petal(rose,0,11.4,-.08,1.93,4.69,.55)
  })
}

export function bridge(m:Pearl) {
  const l=m.level,w=15.5
  m.arch(milk,w,10,0,7.52,9.1,3.8,l<2?14:8)
  m.box(snow,0,8.97,0,31.1,.61,4.56)
  for(const s of sides) m.at(pose(0,0,1.91*s,s>0?0:pi),()=>{
    m.reveal(10,0,7.52,12,[[0,-.05],[0,.43,lilac],[.51,.64,snow],[.83,.03,milk]])
    m.box(gilt,0,9.32,.4,31,.15,.11)
    m.box(milk,0,10.78,0,31,.34,.51)
    if(l>1) m.box(rose,0,9.57,0,31,1.22,.23)
    else for(let i=-14;i<=14;i++) m.rod(snow,[i,9.57,0],[i,10.86,0],.17,.12,6)
  })
}
