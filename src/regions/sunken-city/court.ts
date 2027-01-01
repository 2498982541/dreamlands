import { tau } from './plan.ts'
import { basalt, black, box, chalk, drum, gold, hoop, oval, patina, rod, sheet, sides, slate, stone,
  turn, vault, Work } from './stone.ts'

export function porthole(near:boolean) {
  const w=new Work(),n=near?24:16
  for(const side of sides) {
    const panel=sheet(n,3,(i,j)=>{
      const a=tau*i/n,c=Math.cos(a),s=Math.sin(a)
      const q=Math.max(Math.abs(c),Math.abs(s))
      const x=1.625*c/q,y=2.2*s/q
      if(j===0) return [x,y+2.2,side*1.5]
      const r=j===1?.75:.64
      return [r*c,2.2+s*r,side*[0,1.5,1.36,.91][j]]
    })
    w.add(panel,basalt)
    w.add(hoop(.94,1.49,.19,.08,n).rotateX(side*Math.PI/2).translate(0,2.2,0),stone)
    if(near) w.add(hoop(.81,1.55,.07,.11,n).rotateX(side*Math.PI/2).translate(0,2.2,0),gold)
  }
  w.add(turn([[-.91,.64],[.91,.64]],n).rotateX(Math.PI/2).translate(0,2.2,0),basalt)
  for(const y of [-.55,4.02]) w.add(box(0,y,0,3.25,.39+(y<0?.49:0),3.21),slate)
  w.add(box(0,4.41,0,3.25,.19,3.32),stone)
  w.solids.push(box(0,-.33,0,3.25,4.93,3))
  return w
}

export function enclosure() {
  const w=new Work()
  w.add(box(0,4.12,-18,6,.47,3.1),slate,true)
  for(const s of sides) {
    w.add(box(s*3.04,-.29,-18,.36,4.62,3.26),stone,true)
    for(const z of [-16.4,-19.6]) w.add(box(s*3.05,3,z,.63,.33,.55),gold)
  }
  w.add(vault(2.84,1.37,.34,3.23).translate(0,3.14,-18),stone)
  w.add(vault(2.87,1.4,.14,3.39).translate(0,3.14,-18),gold)
  for(const yaw of [0,Math.PI/2,-Math.PI/2]) {
    w.add(box(0,-.54,18,6,4.89,3).rotateY(yaw),basalt,true)
    w.add(box(0,4.26,18,6,.34,3.32).rotateY(yaw),stone)
    for(const s of sides) w.add(box(s*2.73,-.05,18,.41,4.34,3.3).rotateY(yaw),slate)
  }
  return w
}

export function turret(near:boolean) {
  const w=new Work(),n=near?24:12
  w.add(drum(2.64,-1,.74,n,2.39),slate,true)
  w.add(drum(2.34,.67,5.9,n,2.16),basalt,true)
  w.add(turn([[5.43,2.16],[5.8,2.4],[6,2.42],[6.3,2.07],[6.38,2.07]],n),stone)
  w.add(drum(2.17,6.29,6.54,n),patina)
  for(let i=0;i<8;i++) {
    const a=i*tau/8
    w.add(drum(.28,6.5,9.42,8,.2).translate(0,0,1.72).rotateY(a),chalk)
    if(near) w.add(drum(.27,9.11,9.44,8,.4).translate(0,0,1.72).rotateY(a),gold)
  }
  w.add(drum(2.21,9.4,9.8,n),stone)
  w.add(drum(2.28,9.77,9.93,n),gold)
  w.add(turn([[9.92,2.09],[10.37,2.04],[10.92,1.7],[11.4,1.17],[11.67,.54],[11.78,.16]],n),patina)
  w.add(oval(0,11.87,0,.31,.43,.31),gold)
  if(near) for(let i=0;i<8;i++) {
    const a=i*tau/8
    w.add(rod([0,10.03,2.1],[0,11.48,1.15],.09,.064,6).rotateY(a),gold)
    w.add(rod([0,11.48,1.15],[0,11.8,.22],.064,.05,6).rotateY(a),gold)
  }
  return w
}

export function monolith() {
  const w=new Work()
  w.add(box(0,-.5,0,6.1,.75,4.8),slate,true)
  w.add(box(0,.24,0,5.6,.2,4.3),stone,true)
  w.add(box(0,.43,0,4.98,.37,3.84),basalt,true)
  const g=sheet(8,3,(i,j)=>{
    const [x,z]=[[-.8,-1],[.8,-1],[1,-.71],[1,.71],[.8,1],[-.8,1],[-1,.71],[-1,-.71]][i%8]
    const k=[1,.89,.68,.58][j]
    return [2.24*k*x,[.75,2.3,12.35,12.66][j],1.66*k*z]
  }).toNonIndexed()
  g.computeVertexNormals()
  w.add(g,0x8c9183)
  w.add(box(0,12.45,0,2.61,.22,1.91),slate)
  w.solids.push(box(0,.72,0,4.28,11.93,3.14))
  return w
}

// Local zero is the knot at the ankles. The hem has drifted up clear
// of the legs and both loose sleeves trail in the same current.
export function sailor() {
  const w=new Work()
  for(const s of sides) {
    w.add(oval(.06*s,.093,0,.08,.148,.119,8),black)
    w.add(rod([.06*s,0,0],[.116*s,-.54,-.07],.056,.095),black)
    w.add(rod([.116*s,-.54,-.07],[.097*s,-.9,0],.096,.116),black)
    w.add(rod([.15*s,-1.26,-.033],[.315*s+.051,-1.56,-.07],.116,.135),black)
    w.add(rod([.315*s+.051,-1.56,-.07],[s*.353+.15,-1.93,-.115],.122,.075),black)
    w.add(oval(s*.353+.15,-1.96,-.115,.059,.119,.061,8),black)
    w.add(rod([0,0,0],[s*1.62,.12,.23],.032,.026,6),black)
  }
  w.add(turn([[-1.46,.23,.131],[-1.32,.27,.15],[-1.06,.165,.13],[-.82,.28,.196],
    [-.58,.364,.23,-.016,.14],[-.43,.18,.13,0,.38]],12),black)
  w.add(rod([0,-1.41,0],[.09,-1.62,-.1],.082),black)
  w.add(oval(.1,-1.65,-.1,.153,.19,.166),black)
  for(let i=0;i<5;i++) w.add(rod([.018+i*.046,-1.68,-.07],[.18+i*.061,-1.93+Math.sin(i)*.072,-.1],.046,.01,6),black)
  return w
}
