import { Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Shapes, tau } from '../../travel/shapes.ts'

type Section=[number,number,number,number]
// Grey-brown, and cool enough that the low sun cannot turn it red.
const dark=0x282c27, ruff=0x3a4034, hide=0x545a4e, pale=0x6e746a, moss=0x4e6c24, lichen=0x80962e
const nose=0x34302d, ear=0x5b4a45, black=0x14110f
export const legs=[[-.43,.85],[.43,.85],[-.46,-.93],[.46,-.93]]

// The hump above the shoulder and the hanging chin both belong to the same profile.
export function buopoth() {
  const body=new Shapes(), head=new Shapes(), ears=new Shapes(), feet=legs.map(()=>new Shapes())
  function along(mesh:Shapes,steps:number,sections:Section[],ink:(u:number,i:number)=>number) {
    const n=sections.length-1
    mesh.grid(steps,n,(u,v)=>ink(u,Math.round(n*v)),(u,v)=>{
      const [z,y,w,h]=sections[Math.round(n*v)]
      return [w*Math.sin(tau*u),y+h*Math.cos(tau*u),z]
    })
  }
  along(body,36,[
    [-1.68,1.81,.017,.02],[-1.61,1.78,.33,.46],[-1.49,1.75,.51,.61],[-1.32,1.72,.68,.75],
    [-1.09,1.72,.77,.82],[-.89,1.71,.78,.83],[-.66,1.67,.79,.84],[-.43,1.64,.82,.86],
    [-.22,1.65,.86,.89],[.03,1.69,.87,.91],[.23,1.73,.85,.96],[.43,1.81,.83,1.02],
    [.62,1.87,.77,1.04],[.79,1.92,.75,1.01],[.94,1.91,.705,.95],
    [1.08,1.9,.62,.83],[1.27,1.88,.53,.7],[1.43,1.92,.39,.52],[1.48,1.95,.07,.16],
  ],(u,i)=>{
    const h=Math.cos(tau*u)
    if(h<-.56) return pale
    // Moss grows in ragged patches from the spine downwards.
    const patch=Math.sin(i*2.1+u*31)+Math.sin(i*5.3-u*17)
    if(h>.3 && patch>-1.1+2.9*(.92-h)) return patch>.45?lichen:moss
    if(h>.82) return ruff
    return hide
  })
  // Moss hangs in locks along the spine.
  for(let i=0;i<25;i++) {
    const a=i/24,z=-.96+a*2.12
    const y=2.49+.456*Math.exp(-((z-.77)**2)*3.24)
    body.grid(7,4,(_,v)=>v<.65?moss:i%3?lichen:ruff,(u,v)=>{
      const w=.17*(1-v**1.7)+.002
      return [w*Math.cos(tau*u)+.09*Math.sin(i*4.7),y-.07+(.12+.05*Math.cos(i*6.94))*v,z+w*.6*Math.sin(tau*u)-.2*v*v]
    })
  }
  body.grid(10,11,(_,v)=>v>.78?dark:hide,(u,v)=>{
    const r=.083-.046*v+.11*Math.exp(-((v-.92)**2)*130)
    return [r*Math.cos(tau*u),2.12-1.46*v,-1.51-.39*v-.16*Math.sin(4*v)+r*Math.sin(tau*u)]
  })
  // A blunt, heavy muzzle that hangs below the eyes, as of something that browses.
  along(head,32,[
    [.94,2.065,.13,.18],[1.07,2.05,.47,.57],[1.23,2.04,.54,.63],[1.41,2.01,.58,.645],
    [1.56,1.97,.54,.59],[1.74,1.9,.48,.52],[1.9,1.8,.41,.44],[2.06,1.68,.37,.38],
    [2.22,1.56,.35,.34],[2.37,1.45,.37,.32],[2.51,1.36,.39,.3],[2.62,1.31,.35,.25],
    [2.69,1.28,.23,.17],[2.72,1.27,.05,.05],
  ],(u,i)=>{
    const h=Math.cos(u*tau)
    if(i>=9) return i>=12?black:nose
    if(h>.7) return i>2&&i<7&&Math.sin(i*5.1+u*29)>0?moss:ruff
    return h<-.47?pale:hide
  })
  along(head,18,[[1.44,1.68,.07,.12],[1.68,1.59,.32,.27],[1.95,1.43,.31,.22],
    [2.18,1.31,.29,.17],[2.4,1.22,.29,.14],[2.55,1.19,.22,.1],[2.62,1.18,.04,.03]],(u,i)=>i>2&&Math.cos(u*tau)>0?black:dark)
  for(const s of [-1,1]) {
    // Small round ears, laid half back.
    for(const back of [false,true]) ears.grid(10,9,(u,v)=>back?hide:u<.2||u>.8||v>.86?ruff:ear,(u,v)=>{
      const w=.125*Math.sin((.12+.88*v)*Math.PI)**.6+.012
      return [s*(.42+.27*v+.05*(2*u-1)),2.32+.33*v+w*(2*u-1),
        1.4-.2*v+.07*Math.sin(Math.PI*v)*((2*u-1)**2-.9)-(back?.045:0)]
    })
    head.oval(ruff,[s*.478,2.007,1.785],[.075,.14,.15],12)
    head.oval(black,[s*.525,2.0,1.822],[.05,.064,.07],12)
    head.oval(0xb9c0ae,[s*.571,2.025,1.855],[.007,.012,.012],6)
    head.grid(8,10,hide,(u,v)=>{
      const r=.07*Math.sin(Math.PI*v)+.012
      return [s*(.535+r*Math.cos(tau*u)-.046*v),2.03+.15*Math.sin(v*2.81)+r*Math.sin(tau*u),1.6+.4*v]
    })
    head.oval(black,[s*.17,1.36,2.67],[.07,.052,.05],8)
  }
  for(const [i,[x,z]] of legs.entries()) {
    const foot=feet[i],rear=z<0
    const sections:Section[]=[
      [.013,.095,.16,.19],[.067,.096,.198,.23],[.166,.078,.19,.21],[.213,.061,.147,.154],
      [.32,.04,.144,.14],[.44,-.006,.142,.142],[.61,rear?-.135:-.068,.173,.174],
      [.77,rear?-.17:-.09,.186,.192],[.95,rear?-.08:-.082,.174,.207],
      [1.16,rear?.042:-.056,.214,.258],[1.33,rear?.121:-.041,.298,.344],
      [1.52,rear?.082:.004,.339,.36],[1.73,.013,.343,.392],[1.9,.035,.305,.316],[2.2,0,.165,.198],
    ]
    foot.grid(16,sections.length-1,(_,v)=>v<.16?dark:v<.36?ruff:hide,(u,v)=>{
      const [y,b,w,h]=sections[Math.round(v*(sections.length-1))]
      return [x+w*Math.sin(tau*u),y,z+b+h*Math.cos(tau*u)]
    })
    for(let j=-1;j<=1;j++) foot.oval(j?0x45403a:0x565049,[x+j*.108,.097,z+.206-.038*Math.abs(j)],[.086,.096,.125],8)
  }
  const g=mergeGeometries([body,head,ears,...feet].map((piece,i)=>{
    const g=piece.mesh('buopoth').geometry
    return g.setAttribute('part',new Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1))
  }))
  const m=new Mesh(g,new MeshBasicMaterial())
  m.name='road-buopoth'
  return m
}
