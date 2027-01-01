import { Float32BufferAttribute, InstancedBufferGeometry, Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Shapes, tau } from '../../travel/shapes.ts'

const wine=0x882454, scarlet=0xe44324, orange=0xff8d25, gold=0xffdc56, emerald=0x009376, blue=0x1675c3, iris=0x453889
const velvet=0x16213c, ebony=0x141525

export function magah(detail:boolean) {
  const body=new Shapes(), wings=new Shapes(), tail=new Shapes(), feet=new Shapes(), face=new Shapes()
  // One continuous line from the rump to the forehead, the white throat under the bill.
  const sections=[
    [-.355,.185,.014,.01],[-.251,.173,.073,.056],[-.12,.181,.132,.091],
    [.013,.192,.155,.144],[.109,.215,.154,.153],[.17,.276,.13,.126],
    [.2,.382,.114,.11],[.27,.409,.128,.122],[.339,.405,.104,.096],[.38,.39,.045,.061],
  ]
  body.grid(detail?18:9,9,(u,v)=>{
    const breast=Math.cos(tau*u)
    if(v>.75) return breast<-.44?gold:breast<.39?velvet:emerald
    if(breast<-.23) return v<.33?iris:v<.54?scarlet:orange
    return breast<.22?blue:emerald
  },(u,v)=>{
    const [z,y,w,h]=sections[Math.round(9*v)]
    return [w*Math.sin(tau*u),y+h*Math.cos(tau*u),z]
  })
  face.grid(detail?10:6,4,(_,v)=>v<.6?gold:velvet,(u,v)=>{
    const r=(1-v**1.6)*.069+.002
    return [r*Math.sin(tau*u),.404+r*Math.cos(tau*u)-.08*v**3,.335+.19*v]
  })
  for(const s of [-1,1]) {
    if(detail) {
      face.oval(gold,[s*.119,.425,.288],[.018,.032,.033],8)
      face.oval(ebony,[s*.127,.425,.29],[.018,.023,.023],8)
      face.oval(0xfffedd,[s*.144,.434,.3],[.004,.006,.006],4)
      feet.rod(0x764332,[s*.054,.111,.026],[s*.056,.018,-.009],.017,.012,5)
      for(const x of [-.036,0,.036]) feet.rod(velvet,[s*.056,.02,-.009],[s*.056+x,0,.068],.009,.004,4)
    }
    // A fan swept backwards from the eye.
    for(let j=0;j<(detail?4:2);j++) face.grid(2,3,(_,v)=>v===1?orange:j%2?wine:scarlet,(u,v)=>{
      const w=(u-.5)*.078*(1-.94*v**3)
      return [s*(.022+j*.019+.032*v+w),.49+v*(.179-j*.039)+.05*Math.sin(v*3),.301-.251*v-.032*j]
    })
    wings.grid(6,4,(_,v)=>v<.24?gold:v<.6?emerald:blue,(u,v)=>
      [s*(.092+.41*u),.242+.092*Math.sin(v*3.14)+.045*Math.sin(3*u),-.217+.401*v-.047*u])
    const count=detail?12:6
    for(let j=0;j<count;j++) {
      const f=j/(count-1)
      wings.grid(2,detail?5:3,(_,v)=>v>.92?gold:v>.72?iris:f<.32?wine:f<.64?blue:emerald,(u,v)=>{
        const w=(u-.5)*1.62/count*(1-.92*v**4)
        return [s*(.183+.272*f+(.11+.388*f)*v+w*(1-.66*f)),
          .278-.095*v*v+.046*Math.sin(Math.PI*f)-.021*Math.abs(2*u-1),
          -.097+.215*f-v*(.423-.356*f)+w*(.19+.81*f)]
      })
    }
  }
  for(let j=-3;j<=3;j++) tail.grid(2,detail?6:3,(_,v)=>v>.91?gold:v>.66?blue:Math.abs(j)<2?emerald:iris,(u,v)=>{
    const len=.91-.154*Math.abs(j), w=(u-.5)*.099*(1-.94*v**6)
    return [w+j*(.023+.07*v),.23-.078*v-.173*v*v-.013*Math.abs(j)-.015*(u-.5)**2,-.17-v*len]
  })
  const parts=[body,wings,tail,feet,face].flatMap((s,i)=>{
    if(!detail && i===3) return []
    const g=s.mesh('magah').geometry
    g.setAttribute('part',new Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1))
    return g
  })
  const g=mergeGeometries(parts), geometry=new InstancedBufferGeometry()
  geometry.index=g.index
  geometry.attributes=g.attributes
  geometry.instanceCount=0
  const mesh=new Mesh(geometry)
  mesh.frustumCulled=false
  mesh.name=detail?'road-magah':'road-magah-far'
  return mesh
}
