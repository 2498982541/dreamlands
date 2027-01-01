import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { peaks } from '../pnath/plan.ts'
import { crag } from '../pnath/crag.ts'

const { sin,cos,PI }=Math, tau=2*PI
export const unit={r:528,h:5900}
// Three mountains, each a needle with lesser ones leaning on it.
export const needles=[0,1,2].map(i=>{
  const rng=random('needle '+i)
  const parts=[crag({seed:'thok '+i,r:unit.r,low:0,high:unit.h,top:.012,sheer:.92,beds:15,sides:5+i,lean:[.022*(i-1),.014]})]
  for(let k=0;k<3;k++) {
    const a=k*1.7+i+rng(),d=unit.r*(.40+.22*rng())
    parts.push(crag({seed:`thok ${i} ${k}`,x:d*sin(a),z:d*cos(a),r:unit.r*(.34+.2*rng()),low:0,high:unit.h*(.58+.11*k+.06*rng()),top:.015,sheer:1.0,beds:11,sides:5,lean:[-.018*sin(a),-.018*cos(a)]}))
  }
  return parts
})

const rnd=random('the colour of distant death')
export const mountains:Matrix4[][]=[[],[],[]]
export const summits:{at:Vec3;r:number;form:number;m:Matrix4}[]=[]
const pose=(x:number,y:number,z:number,yaw:number,w:number,h:number,d:number)=>new Matrix4().makeRotationY(yaw).setPosition(x,y,z).scale(new Vector3(w,h,d))
function group(x:number,y:number,z:number,r:number,form:number,teeth:number) {
  const [a,b,c]=peaks
  for(let i=0;i<=teeth;i++){
    const wind=tau*rnd(), shift=i?r*(.39+.81*rnd()):0
    const dx=x+shift*sin(wind)-a,dz=z+shift*cos(wind)-c
    const summit=y-shift*(.95+1.6*rnd())
    const span=r*(i?.40+.42*rnd():1)
    const h=summit+2740, bearing=rnd()*tau, kind=i?(i+form)%3:form
    const m=pose(dx,-2740-b,dz,bearing,span/unit.r,h/unit.h,span/540)
    mountains[kind].push(m)
    if(i<5 && summit>-400) summits.push({at:[dx,summit-b,dz],r:span,form:kind,m})
  }
}
for(let i=0;i<17;i++){
  const x=peaks[0]+(i-9)*463, y=i===9?3340:1550+rnd()*1370
  const z=peaks[2]+(i===9?0:330*sin(i*2.23)+(9-i)*56)
  group(x,y,z,321+130*rnd(),i%3,6)
}
// A second watershed crosses the flight path obliquely, behind the
// isolated foreground peaks. Its low saw edge is the first light.
for(let i=0;i<26;i++){
  const z=2190-i*166
  group(-3070+201*sin(i*1.36),2040+636*rnd()+195*cos(i*.38),z,203+224*rnd(),i%3,2)
}
for(const [x,y,z,r] of [[-1290,1370,380,235],[963,1880,573,250],[-2150,2020,1300,277],
  [-1330,-136,1480,146],[-180,-340,1510,180],[-395,-750,740,109]])
  group(x,y,z,r,2,5)
// As the gaunts bank south the first ridge is behind the traveller.
// Leave a cleft between two lower buttresses, down to the last grey light.
for(const [x,y,z,r] of [[-1720,924,1570,389],[-1181,463,2010,217],[-892,-162,2470,314],
  [-76,123,2110,257],[296,781,1820,356],[915,1155,1337,441],[1164,568,396,312]])
  group(x,y,z,r,1,4)

// Where the death-fire clings: bearing and height on the walls of each form.
export const crusts=needles.map((parts,i)=>{
  const rng=random('death-fire '+i)
  return parts.flatMap((p,k)=>Array.from({length:k?2:5},()=>({part:k,a:rng()*tau,j:Math.floor(p.rows*(.62+.30*rng()))})))
})
const v=new Vector3()
// One light and a few tongues on the summit of every greater mountain.
export const fires=summits.map(({r,form,m},i)=>{
  const {part,a,j}=crusts[form][i%5], p=needles[form][part]
  return {at:v.set(...p.at(a,j/p.rows)).applyMatrix4(m).toArray() as Vec3,r}
})
