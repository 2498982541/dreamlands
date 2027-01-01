import { IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import { bed, tau } from './plan.ts'
import { basalt, box, chalk, drum, gold, hoop, patina, place, sheet, sides, slate, stone, turn,
  vault, weed, Work } from './stone.ts'

export function squarePaving() {
  const w=new Work()
  for(const r of [3.2,4,6.8,7.6,11,13.7]) w.add(hoop(r,.105,r===11?.74:.28,.057,72),r===11?slate:chalk)
  for(let i=0;i<24;i++) {
    const yaw=i*tau/24
    w.add(box(0,.119,5.28,i%3?.19:.53,.034,1.96).rotateY(yaw),i%3?patina:gold)
  }
  w.add(drum(2.87,-.2,.27,24),slate,true)
  w.add(drum(2.49,.26,.46,24),gold,true)
  w.add(drum(2.14,.46,.66,24),stone,true)
  w.add(turn([[.66,1.07],[.92,1.1],[1.06,.81],[2.13,.68],[2.65,1.69],[2.83,1.87],[2.94,1.7],
    [2.29,.57],[2.11,.12]],24),patina)
  w.add(hoop(1.93,2.79,.19,.12,24),gold)
  w.solids.push(drum(.91,.6,2.24,12),drum(1.79,2.24,2.95,16))
  return w
}

export function arcade(near:boolean) {
  const w=new Work()
  for(const s of sides) {
    const x=s*3.38
    w.add(box(x,-1,0,1.66,1.8,1.8),stone,true)
    w.add(box(x,.8,0,1.28,4.42,1.31),slate,true)
    w.add(box(x,5.21,0,1.65,.4,1.74),chalk)
    if(near) for(const j of sides)
      w.add(drum(.24,.81,5.23,8,.2).translate(x,0,.66*j),stone)
  }
  w.add(vault(2.83,3.62,.73,1.36).translate(0,5.6,0),stone,true)
  w.add(box(0,9.72,0,6.64,.52,1.4),slate,true)
  for(const s of sides) {
    w.add(box(s*2.98,7.64,0,1.28,2.09,1.31),slate)
    w.add(box(s*3.39,5.55,0,.83,2.12,1.29),stone)
    w.add(box(s*2.13,8.86,0,1.01,.98,1.31),slate)
  }
  if(near) {
    w.add(vault(2.99,3.75,.23,1.47).translate(0,5.6,0),chalk)
    for(const i of [-2,-1,0,1,2]) w.add(box(i*1.54,10.21,0,1.51,.18+.24*Math.cos(i)**4,1.56),stone)
  }
  return w
}

export function ruin(k:number,near:boolean) {
  const w=new Work()
  const rng=random('walls/'+k),chip=random('coping/'+k)
  for(let j=0;j<4;j++) {
    const a=j*Math.PI/2
    const front=j===0, long=j===2||k===2&&j===1, height=long?5.1+.68*k:3.5+.24*k
    const r=front?1.77:1.08
    const col=j%2?stone:k===3?slate:0x8b9489
    const course=(x:number,y:number,width:number,h:number,d:number,c:number,solid=false)=>
      w.add(box(x,y,4.51,width,h,d).rotateY(a),c,solid)
    for(const s of sides) {
      const tall=long || front&&(s===-1 || k!==3)
      const h=tall ? height : 1.46+1.9*rng()
      const d=4.49-r
      course(s*(r+d/2),-3.4,d,h+3.4,.87,col,true)
      if(near) {
        for(let i=0;i<3;i++) course(s*(r+(i+.5)*d/3),h,d/3-.019,.04+.47*chip(),.87,col)
        course(s*(r+.16),-1,.32,h+1,.99,slate)
        if(tall) course(s*(r+d/2),h-.49,d,.29,1.03,stone)
      }
    }
    if(!front) course(0,-3.19,r*2,4.5,1.01,stone,true)
    if(front&&k!==3||long) {
      const y=front?2.86:height-1.83
      w.add(vault(r,y===2.86?1.24:1.13,.49,.93,near?9:5).translate(0,y,4.51).rotateY(a),stone,true)
      if(long) {
        course(0,height-.27,2*r,.51,.94,slate,true)
        course(0,height+.21,9.85,.39,1.1,stone)
      }
    }
    const x=4.47,h=long?height+.9:2.65
    w.add(box(x,-2.61,4.49,1.09,h+2.61,1.12).rotateY(a),basalt,true)
  }
  if(k===2||k===1) {
    const ridge=k===1?5.9:6.74
    for(let j=0;j<7;j++) {
      const x=(j-3)*1.39
      const reach=k===1?5.4-.6*Math.cos(j*4):6.45+1.56*Math.sin(j*1.44)
      const roof=box(x,-.32,4.87-reach/2,1.39,.42,reach)
      w.add(roof.rotateX(.23).translate(0,ridge,0),k===1?patina:0x7d9290,true)
      if(near) {
        const rib=box(x-.64,.09,4.87-reach/2,.16,.14,reach)
        w.add(rib.rotateX(.23).translate(0,ridge,0),slate)
      }
    }
    for(const s of sides) {
      w.add(drum(.44,-2,ridge-.58,8).translate(s*3.67,0,1.53),stone,true)
      w.add(box(s*3.67,ridge-.68,1.53,1.22,.32,1.12),chalk)
      w.add(box(s*3.76,2.36,4.49,1.29,ridge-3.61,1.02),slate,true)
    }
  }
  return w
}

export function stump(near:boolean) {
  const w=new Work()
  w.add(box(0,-1.2,0,2.39,1.61,2.36),slate,true)
  w.add(drum(1.02,.39,.81,10,.88),stone)
  w.add(drum(.79,.78,4.2,near?14:8,.72),stone,true)
  if(near) {
    w.add(drum(.88,.78,.96,12),chalk)
    w.add(drum(.81,3.04,3.11,14),slate)
    for(const s of sides) w.add(box(s*.29,4.17,0,.54,.2+.11*s,.81),stone)
  }
  return w
}

export function wrack(near:boolean) {
  const w=new Work(),rng=random('sunken garden')
  for(let i=0;i<(near?14:5);i++) {
    const h=.47+1.3*rng(),a=rng()*tau,b=.2+rng(),n=near?6:3
    const g=sheet(2,n,(k,j)=>{
      const t=j/n,r=(.019+.093*Math.sin(Math.PI*t))*(k-1)
      return [r+.19*t*Math.sin(6*t+a),t*h-.18,b*(.22+t*t*.66)+.074*Math.cos(8*t)+.35*Math.abs(r)]
    })
    w.add(g.rotateY(a),i%3?weed:patina)
  }
  return w
}

export function shoal(near:boolean) {
  const w=new Work(),rng=random('fallen ashlar')
  for(let i=0;i<(near?13:4);i++) {
    const g=new IcosahedronGeometry(1,0),r=.82/(i+2)
    const x=rng()*3-1.5, z=rng()*2-1
    w.add(g.scale(1.62*r,.61*r,r).rotateY(rng()*tau).translate(x,.06,z),[slate,stone,basalt][i%3])
  }
  return w
}

export const roads=[
  [-24,-28,-24,86],[0,-48,0,34],[46,-72,46,90],[-56,-72,-56,90],
  [13,-72,13,56],[13,56,4,75],[4,75,4,92],[4,92,13,104],[13,104,13,110],
  [-75,34,69,34],[0,0,76,0],[-75,74,69,74],
] as const

export function way(x:number,z:number) {
  const d=Math.hypot(x+24,z-34)
  if(d<17 || Math.hypot(x+24,z+48)<19 || Math.hypot(x,z+48)<6) return 1
  if(Math.max(Math.abs(x-13),Math.abs(z-126))<20.7) return 1
  let v=0
  for(const [a,b,c,f] of roads) {
    const width=a===-24&&z<17?6:3.4
    const dx=c-a,dz=f-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    v=Math.max(v,width-Math.hypot(x-a-dx*t,z-b-dz*t))
  }
  return Math.min(1,v)
}

export function seabed() {
  const w=new Work()
  const g=sheet(128,152,(i,j)=>{
    const x=2*i-128,z=184-2*j
    return [x,bed(x,z)+.094,z]
  })
  w.add(g,slate)
  return w
}

// A cluster spreads over some metres: tilted with the hill, none of it hangs in the water.
function lying(x:number,z:number,yaw:number,s:number) {
  const slope=new Vector3(bed(x-1,z)-bed(x+1,z),2,bed(x,z-1)-bed(x,z+1)).normalize()
  return new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),slope))
    .multiply(place(0,0,0,yaw,s)).setPosition(x,bed(x,z),z)
}

export function outskirts() {
  const rng=random('the streets that climb')
  const homes=[[],[],[],[]] as ReturnType<typeof place>[][]
  for(const x of [-98,-82,-67,-45,-35,-13,-7,23,36,57,71,85,99]) {
    for(const z of [-78,-63,-49,-34,-19,-9,10,22,45,59,84,97,112,129,145]) {
      if(rng()<.18 || x> -59&&x<52&&z>89 || (x===-35||x===-13)&&z<50 ||
        (x===-7||x===-45)&&z<54 || Math.hypot(x+24,z+48)<29) continue
      if(x===-13&&z>49 || z===-19) continue
      const u=x+rng()-.5,v=z+rng()-.5
      const scale=.74+.24*rng(),rise=.9+.39*rng()
      let yaw=Math.floor(rng()*4)*Math.PI/2+.21*(rng()-.5)
      const h=bed(u,v)
      if(bed(u+4*Math.sin(yaw),v+4*Math.cos(yaw))>h+.16) yaw+=Math.PI
      if(bed(u+6*scale*Math.sin(yaw),v+6*scale*Math.cos(yaw))<h-3) yaw-=Math.PI/2
      homes[Math.floor(4*rng())].push(place(u,h,v,yaw,scale,rise,scale))
    }
  }
  const plants:Matrix4[]=[],chips:Matrix4[]=[],shafts=[]
  for(let i=0;i<3800;i++) {
    const x=rng()*202-102,z=rng()*236-79
    if(way(x,z)>.1) continue
    const list=i%2?plants:chips, s=.41+1.14*rng()
    list.push(lying(x,z,rng()*tau,s))
  }
  for(let i=0;i<76;i++) {
    const x=rng()*172-88,z=rng()*150-72
    if(way(x,z) || Math.abs(x+24)<14 && z<20 || x>0&&x<19&&z>48) continue
    const m=place(x,bed(x,z),z,rng()*tau,.56+rng()*.49,.29+1.88*rng(),.76)
    if(homes.some(list=>list.some(h=>Math.hypot(x-h.elements[12],z-h.elements[14])<7.7))) continue
    m.multiply(place(0,0,0).makeRotationX(.22*(rng()-.5)))
    shafts.push(m)
  }
  for(const x of [-45,-3]) for(const z of [-66,-57,-34,-25,-14,-4,6,16,52])
    shafts.push(place(x,0,z,0,1,.54+2.16*rng(),1))
  for(const a of shafts) {
    const [x,y,z]=a.elements.slice(12)
    for(let i=0;i<5;i++) plants.push(place(x+rng()*3-1.5,y,z+rng()*3-1.5,rng()*tau,.68+.8*rng()))
  }
  return {homes,plants,chips,shafts}
}

export function rocks() {
  const w=new Work()
  const rng=random('outcrops')
  for(let i=0;i<14;i++) {
    const m=place(rng()*9-4,0,rng()*6-3,rng()*.5)
    const g=new IcosahedronGeometry(1,0).scale(2.7,1+rng()*3.5,1.63)
    g.applyMatrix4(m).translate(0,-.72,0)
    w.add(g,i%3?slate:stone)
  }
  return w
}

export function banks() {
  const list=[]
  for(const s of sides) for(let i=0;i<23;i++) {
    const x=116*s+6*Math.cos(i)
    const z=i*10-62
    list.push(place(x,bed(x,z),z,i,.96,2.2,.81))
  }
  for(let i=-10;i<=10;i++) {
    const x=i*10,z=-89+2*Math.sin(i)
    list.push(place(x,bed(x,z)-1,z,i,.98,4.38,.85))
  }
  for(const s of sides) for(let i=0;i<9;i++) {
    const x=13+s*(24+i*1.52),z=100+i*6.1
    list.push(place(x,bed(x,z),z,s*1.4,1.32,1,.81))
  }
  return list
}
