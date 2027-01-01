import { Pearl, gilt, sun, rim, milk, glass, snow, lamp, tau, pose, polar } from './stone.ts'

// The ribs turn into a ring of gold leaves below the slender lantern.
export function roof(m:Pearl,r:number,h:number) {
  const l=m.level,n=[20,12,8,6][l]
  const profile=l<2?[[0,.76],[.025,1],[.063,1],[.087,.91],[.125,.81],[.218,.63],
    [.33,.41],[.51,.21],[.70,.094],[.76,.087],[.80,.132],[.84,.09],[.86,.05],[1,0]]:
    l===2?[[0,.82],[.046,1],[.14,.79],[.39,.3],[.72,.09],[.8,.135],[1,0]]:
      [[0,.8],[.042,1],[.16,.77],[.42,.27],[.76,.091],[.819,.151],[1,0]]
  m.turn(gilt,0,0,profile.map(([y,w])=>[h*y,r*w]),n)
  if(l>=2) {
    if(r>4) m.band(rim,.033*h,1.032*r,.029*h,n)
    return
  }
  m.band(rim,.046*h,1.015*r,h*.027,n)
  m.band(sun,.68*h,.141*r,h*.042,n)
  m.around(n/2,0,0,()=>{
    m.patch(sun,2,6,(u,v)=>{
      const [y,w]=profile[2+Math.round(v*6)]
      return [(u-.5)*r*(.092-v*.07),h*y,r*(w+(u===.5?.047-.03*v:-.008))]
    },.84)
    if(!l) m.oval(sun,0,.041*h,r,.04*r,.026*h,.04*r,6)
  })
}

export function turret(m:Pearl) {
  const l=m.level,n=[20,12,10,8][l]
  m.turn(milk,0,0,l>=2?[[-.26,1.67],[2,1.46],[16.5,1.25],[18.8,2],[19.5,2],[19.8,1.27],
    [24.4,1.27],[25,1.7],[25,0]]:[[-.32,1.7],[.72,1.7],[1.4,1.53],[2.2,1.42],[16.5,1.25],
    [17.3,1.39],[18.69,1.74],[19.1,2.05],[19.51,2.05],[19.63,1.86],[19.65,1.16],
    [24.21,1.16],[24.58,1.49],[24.75,1.72],[25,1.72],[25,0]],n)
  const count=l>=2?5:6
  m.around(count,l>=2?1.29:1.18,20.09,i=>{
    m.light(i%3?glass:lamp,.34,2.6,.69,l===3?1:l===2?3:6)
    if(l<2) {
      m.reveal(.35,2.6,.69,6,[[0,-.08],[0,.15,snow],[.12,.16,milk],[.15,-.11,milk]])
      m.rod(snow,[.67,-.35,-.06],[.67,4.16,-.06],.14,.12,6)
    }
  })
  if(l===3) return
  if(l===2) {
    m.turn(gilt,0,0,[[19.09,2.08],[19.43,2.07]],n)
    m.around(7,1.3,16.55,()=>m.rod(snow,[0,0,-.13],[0,2.62,.66],.151,.265,4))
    for(const y of [5.4,12]) m.around(4,y<10?1.43:1.36,y,()=>m.light(glass,.24,2.36,.64,2))
    return
  }
  m.around(10,1.33,16.65,()=>{
    m.rod(snow,[0,0,-.08],[0,2.36,.53],.14,.26,5)
  })
  for(const y of [2.02,10.4,16.42,19.39,24.72]) m.band(y===19.39||y===24.72?gilt:snow,y,
    y>24?1.77:y>19?2.09:y>16?1.44:1.54,.18,n)
  for(const y of [5.4,12]) m.around(4,y<10?1.43:1.36,y,()=>{
    m.light(glass,.22,2.46,.55,4)
    m.reveal(.23,2.46,.55,6,[[0,-.09],[0,.14,snow],[.13,.12,milk],[.19,-.13,milk]])
  })
  if(!l) m.balusters(1.86,19.62,21,.75)
}

// The pinnacles of each house grow out of the shoulders at different levels.
export function pinnacle(m:Pearl) {
  const l=m.level,n=[12,9,7,5][l]
  if(l===3) {
    m.turn(milk,0,0,[[0,.66],[5,1.62],[26,1.39],[29,1.98]],n)
    m.turn(gilt,0,0,[[28.97,2.13],[33,1.19],[40.3,0]],n)
    return
  }
  m.turn(milk,0,0,l>=2?[[0,.4],[4.7,1.6],[21,1.39],[22,1.92],[28,1.44],[29,1.9]]:
    [[0,.38],[4.7,1.65],[5.6,1.74],[6,1.53],[20,1.33],[21.7,1.98],[22.2,1.99],
      [22.5,1.47],[27.81,1.47],[28.6,1.87],[29,1.96]],n)
  if(l<2) {
    m.around(6,1.49,22.8,()=>m.light(glass,.43,3.42,.72,4))
    m.band(gilt,21.93,2.01,.37,n)
  }
  if(l===0) for(let i=0;i<6;i++) {
    const a=i*tau/6
    m.at(pose(...polar(1.48,a,22.8),a),()=>m.reveal(.43,3.42,.72,6,[[0,0],[0,.16,snow],[.18,-.02,snow]]))
  }
  m.at(pose(0,28.9,0),()=>roof(m,2.19,11.4))
}
