import { ash, dark, shade, shell, sides, slate, type Stone, white } from './stone.ts'

// Face in section, measured forward from the axis of the shaft. The plane
// breaks round the temples, cuts back under the brows and meets the nose.
const skull=[
  [5.44,.49,1.26,1.21,1.1,.89,.4],
  [5.76,.69,1.48,1.44,1.33,1.11,.55],
  [6.02,.81,1.52,1.43,1.25,1.09,.62],
  [6.33,.87,1.47,1.43,1.38,1.23,.64],
  [6.59,.83,1.56,1.27,1.2,1.08,.64],
  [6.85,.89,1.57,1.58,1.51,1.42,.71],
  [7.13,.9,1.51,1.5,1.45,1.31,.63],
  [7.53,.91,1.39,1.38,1.34,1.13,.48],
]

function carving(m:Stone,detail:boolean) {
  m.patch(shade,8,skull.length-1,(u,v)=>{
    const [y,width,...z]=skull[Math.round(v*(skull.length-1))]
    const t=2*u-1
    return [t*width,y,z[Math.round(Math.abs(t)*4)]]
  },shell)
  m.oval(shade,0,6.7,.34,1.01,1.19,.88,14,ash)
  // A sharp nose with a triangular underside, deep unpainted eyes and a shut mouth.
  const bridge=[[5.99,.18,1.5],[6.07,.205,1.97],[6.2,.17,1.93],[6.85,.12,1.61]]
  m.patch(shade,4,3,(u,v)=>{
    const [y,w,z]=bridge[Math.round(v*3)]
    const t=u*2-1
    return [t*w,y,z-(Math.abs(t)===1?z-1.36:.065*Math.abs(t))]
  },white)
  for(const s of sides) {
    m.oval(shade,.17*s,6.08,1.54,.128,.105,.184,8,shell)
    m.at(.43*s,6.79,1.43,-s*.35,()=>{
      m.patch(shade,5,4,(u,v)=>{
        const x=(u-.5)*.78,f=1-.55*(2*u-1)**2
        return [x,x*s*.21+(v-.4)*.29*f,.13*f+.15*Math.sin(v*Math.PI)]
      },white)
    })
    m.oval(shade,.418*s,6.57,1.3,.255,.128,.106,10,slate)
    if(!detail) continue
    m.oval(shade,.411*s,6.562,1.345,.157,.074,.103,10,ash)
    m.oval(shade,.388*s,6.56,1.436,.048,.056,.021,8,slate)
    m.oval(shade,.13*s,6.032,1.67,.064,.048,.095,8,dark)
    m.oval(shade,.92*s,6.22,.65,.123,.264,.138,10,shell)
  }
  m.oval(shade,0,5.714,1.61,.287,.093,.17,12,slate)
  m.oval(shade,0,5.667,1.667,.245,.064,.148,12,shell)
  m.patch(shade,detail?28:10,detail?14:5,(u,v)=>{
    const t=u*2-1,k=1-t*t,a=t*.9+.032*Math.sin(v*12+t*3)
    const r=.93-.12*(1-v)**2
    return [a*r,2.07+1.41*t*t+v*(3.47-.94*t*t),.68+(.61+v*.56)*k+.06*Math.cos(t*25)]
  },ash,.6)
  if(detail) {
    // Each lock grows from a different point of the jaw and curves back into the marble.
    for(let i=-5;i<=5;i++) {
      const t=i/5, base=1.72+1.53*t*t+.42*m.rand(),cap=5.59+.51*t*t
      m.patch(shade,6,20,(u,v)=>{
        const wave=5*t+10*v+1.7*v*v
        const a=t*(.53+.28*v)+.071*Math.cos(wave)+.034*Math.sin(wave*1.72)
        const r=.135*(.11+Math.sin(Math.PI*.77*v)**.69)
        const theta=(u-.5)*3.84
        const z=.99+(.29+.48*v)*(1-t*t)-.28*(1-v)**5+.07*Math.sin(wave)
        return [a+r*Math.sin(theta),base+(cap-base)*v,z+r*1.4*Math.cos(theta)]
      },i%2?white:shell,.75)
    }
    for(const s of sides) for(let j=0;j<3;j++) {
      m.patch(shade,10,5,(u,v)=>{
        const a=s>0?u:1-u
        const x=.027+a*.62
        return [s*x,5.933-.071*j+.16*v-.52*a*a,.99+.79*(1-a*a)+.13*Math.sin(v*Math.PI)]
      },j===0?white:shell,.56)
    }
  }
}

export function father(m:Stone,detail:boolean) {
  m.block(0,0,0,2.82,.31,2.82,ash)
  m.block(0,.31,0,2.59,.34,2.59)
  m.lathe(detail?[[.65,1.36],[.84,1.36],[.96,1.18],[1.16,1.16],[1.24,1.03],
    [1.4,.96],[7.84,.88]]:[[.65,1.3],[1.08,1.3],[1.37,.96],[7.84,.88]],detail?24:12,shell)
  if(detail) {
    m.lathe([[1.3,1.02],[1.34,1.064],[1.43,1.064],[1.47,.97]])
    for(let i=2;i<=12;i++) m.at(0,0,0,i*Math.PI/7,()=>{
      m.patch(shade,5,2,(u,v)=>{
        const a=(u-.5)*.19,r=.97-v*.065-.053*Math.cos(u*2*Math.PI)
        return [r*Math.sin(a),1.42+5.92*v,r*Math.cos(a)]
      },white,.31)
    })
  }
  carving(m,detail)
  m.at(0,0,.17,0,()=>{
    m.lathe([[7.07,.99],[7.16,1.33],[7.27,1.39],[7.37,1.34],[7.61,1.32],
      [7.67,1.49],[7.87,1.49],[7.98,1.57]],detail?32:12)
    m.block(0,7.95,0,3.07,.45,3.07,shell)
    m.block(0,8.4,0,3.28,.16,3.28)
  })
}
