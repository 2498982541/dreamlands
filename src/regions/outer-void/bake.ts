import { CatmullRomCurve3, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { names, shoals } from './shoals.ts'

function larva(k:number,fine:boolean) {
  const roll=random('something blindly feeling '+k)
  const pieces:BufferGeometry[]=[]
  function lobe(points:Vec3[],radii:number[],sides:number) {
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    const n=(points.length-1)*(fine?8:3), m=fine?sides:5
    const body=new TubeGeometry(curve,n,1,m)
    const p=body.attributes.position, centre=new Vector3(), v=new Vector3()
    const phase=roll()*6
    for(let j=0;j<=n;j++) {
      const t=j/n, f=t*(radii.length-1), a=Math.min(Math.floor(f),radii.length-2)
      curve.getPointAt(t,centre)
      const r=radii[a]+(radii[a+1]-radii[a])*(f-a)
      for(let i=0;i<=m;i++) {
        const s=i*2*Math.PI/m
        const ripple=1+.16*Math.sin(s*3+t*7+phase)+.085*Math.sin(s*5-t*11)
        v.fromBufferAttribute(p,j*(m+1)+i).sub(centre).multiplyScalar(r*ripple).add(centre)
        p.setXYZ(j*(m+1)+i,v.x,v.y,v.z)
      }
    }
    body.computeVertexNormals()
    const skin=body.toNonIndexed(), flat=skin.clone()
    flat.computeVertexNormals()
    // Round everywhere but at the sharpest folds, where a round normal would look inwards.
    const round=skin.attributes.normal, f=flat.attributes.normal, face=new Vector3()
    for(let i=0;i<round.count;i++) if(v.fromBufferAttribute(round,i).dot(face.fromBufferAttribute(f,i))<.15) round.setXYZ(i,...face.toArray())
    pieces.push(skin)
  }
  lobe([[-8,4,2],[-3,2,2],[2,-1,-1],[6,-2,-1],[9,1,-4]],[.04,4.3,6,2.1,.03],23)
  for(let i=0;i<9;i++) {
    const a=(i+roll())*Math.PI*2/9
    const r=6+roll()*9, s=roll()*2-1, bend=roll()*6-3
    const reach=(d:number,b:number,y:number):Vec3=>[
      d*Math.cos(a+b)+s*2,y+d*.31*s,d*Math.sin(a+b)]
    const turn=(i%2?1:-1)*(.2+roll()*.51)
    lobe([[0,0,0],reach(3,0,s),reach(.63*r,-turn*.45,bend),reach(r,0,bend+1),
      reach(1.26*r,turn*.53,s*5),reach(r*(.74+roll()*.5),turn,-s*5)],
      [1.4,2+roll()*2.5,.92+roll()*2.8,.64+roll(),.54,.025],12)
  }
  if(k===2) {
    lobe([[-1,1,0],[1,-1,-9],[-2,1,-17],[0,1,-25],[0,.4,-27]],[2,3.6,1.18,2,.12],16)
    for(let i=-2;i<=2;i++)
      lobe([[.5*i,1,-24],[i,1.6,-26],[1.4*i,.6,-27.6],[1.65*i,-.35,-28.7],[1.6*i,-1.5,-28.36]],
        [.5,.66,.29,.39,.08],10)
  }
  return mergeGeometries(pieces)
}

export const bake:Bake=async ctx=>{
  shoals().forEach((transforms,i)=>{
    for(const fine of [true,false]) {
      const name=names[i]+(fine?'':'-distant')
      const geometry=larva(i,fine)
      ctx.mesh({name,geometry,ink:0,tone:0,position:[0,0,0]},{repeated:true,authored:true})
      ctx.place(name,transforms)
    }
  })
  ctx.silhouette({name:'absence',geometry:larva(0,false),ink:0,tone:0,position:[-187,14,-120]})
}
