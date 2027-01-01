import { CylinderGeometry, Euler, PlaneGeometry, Quaternion, Vector3, BoxGeometry, Matrix4, type BufferGeometry } from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { gate, height, last, point, width } from './track.ts'
import { black, boulder, gold, scatter, Stone } from './stone.ts'
import { ground, weathered } from '../giant-quarry/pit.ts'
import { rock } from '../giant-quarry/rock.ts'
import { road } from './road.ts'

export const inputs=['build/world-patches.json','src/regions/giant-quarry/{pit,rock,contour}.ts']
// Bodies with upright sides. Whoever pushes against a leaning one is lifted off his feet.
// Two centimetres of batter, or rounding tips a face towards the head and the camera starts inside it.
const batter=.02
function upright(block:BufferGeometry,m:Matrix4) {
  const p=block.attributes.position, centre=new Vector3().setFromMatrixPosition(m), v=new Vector3(), foot:Vector3[]=[]
  let top=-Infinity
  for(let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i).applyMatrix4(m)
    top=Math.max(top,v.y)
    foot.push(new Vector3(centre.x+.93*(v.x-centre.x),0,centre.z+.93*(v.z-centre.z)))
  }
  top-=.2*(top-centre.y)
  return new ConvexGeometry(foot.flatMap(q=>{
    const inner=1-batter/Math.hypot(q.x-centre.x,q.z-centre.z)
    return [q.clone().setY(centre.y-3),new Vector3(centre.x+inner*(q.x-centre.x),top,centre.z+inner*(q.z-centre.z))]
  }))
}
// The foot of the carved rock as it is met from Urg, from one side of the road to the far slopes.
function hem(from:number,to:number) {
  const strip=new PlaneGeometry(1,1,to-from,1), p=strip.attributes.position
  for(let i=0;i<=to-from;i++) {
    const x=from+i
    let z=gate+20
    while(weathered(x,ground(x,z)+.9,z)>0) z-=.2
    p.setXYZ(i,x,ground(x,z)+8,z-batter)
    p.setXYZ(i+to-from+1,x,ground(x,z)-3,z)
  }
  return strip
}

export const bake: Bake = async ctx => {
  const profile=road(ctx,false)
  rock(ctx,false)
  ctx.collider('hem-west',hem(-140,40))
  ctx.collider('hem-east',hem(57,230))
  const gatehouse=new Stone()
  const y=height(gate)
  for (const x of [41,55]) {
    gatehouse.box(x-1.4,y-.6,gate-1.5,2.8,1.2,3,.63)
    gatehouse.box(x-1,y+.6,gate-1,2,5,2,.72)
    gatehouse.box(x-1.2,y+5.55,gate-1.2,2.4,.23,2.4,.56,gold)
    gatehouse.box(x-.72,y+5.78,gate-.72,1.44,.78,1.44,.85)
    gatehouse.box(x-.38,y+6.55,gate-.38,.76,1.44,.76,.43)
    ctx.collider('post-'+x,new BoxGeometry(2.8,8.6,3).translate(x,y+3.7,gate))
  }
  gatehouse.emit(ctx,'gateposts',point(gate))
  const rand=random('the last camp')
  const tools=[], prints: Matrix4[][]=[[],[]]
  for (const [z,side] of [[530,-1],[428,1],[last,-1]]) {
    const cut=new Stone()
    const slope=(point(z+1)[0]-point(z-1)[0])*.5, stretch=Math.hypot(1,slope)
    const base = new Vector3(...point(z,side*width(z,side)*.62))
    const along = new Vector3(slope,-.324,1).normalize()
    const out = new Vector3(side,side*slope*.324,-side*slope).normalize()
    for (let i=0;i<11;i++) {
      const p=base.clone().addScaledVector(out,rand()*1.8).addScaledVector(along,rand()*15-7)
      cut.box(p.x,height(p.z)-.6,p.z,1.26,1.4+1.58*rand(),1.35,.29+.48*rand())
    }
    ctx.collider('stacks-'+z,cut.geometry())
    cut.emit(ctx,'cut-'+z)
    for (let i=0;i<3;i++) {
      const a=base.clone().addScaledVector(out,-2.19-1.25*rand()).addScaledVector(along,3*i-3)
      const b=a.clone().addScaledVector(along,1.12).addScaledVector(out,rand()*1.64)
      const pick = new CylinderGeometry(.039,.03,1.26,8).rotateX(Math.PI/2).translate(0,0,.63)
      const head = new CylinderGeometry(.056,.018,.53,6).rotateZ(Math.PI/2).translate(.06,0,1.15)
      const m = new Matrix4().lookAt(b,a,new Vector3(0,1,.324)).setPosition(a.x,height(a.z)+.065,a.z)
      tools.push(pick.applyMatrix4(m),head.applyMatrix4(m))
    }
    for(let i=0;i<7;i++) {
      const t=z+i/stretch
      profile.tri(point(t,0,-1),point(t+1,0,-1),point(t,side*4,6),.41)
    }
  }
  const geometry=strokes(mergeGeometries(tools),'curvature')
  const uv=geometry.attributes.uv
  for (let i=0;i<uv.count;i++) uv.setY(i,gold)
  ctx.mesh({name:'picks',position:[0,0,0],geometry,ink:2,tone:.96})
  for(let z=last+.7,i=0;z<gate;i++) {
    const d=point(z+.5)[0]-point(z-.5)[0], k=Math.hypot(d,1)
    const p=point(z)
    const places = [i%2 ? -.49 : -.73, i%2 ? .72 : .29]
    for(const [j,dx] of places.entries()) {
      const t=z-d*dx/k
      const m=new Matrix4().makeRotationX(Math.atan(.324))
        .multiply(new Matrix4().makeRotationY(Math.atan(d)+.16*(rand()-.5)))
      m.setPosition(p[0]+dx/k,height(t)+.014,t)
      prints[j].push(m)
    }
    z+=.78/k
  }
  for(const [i,name] of ['tracks','hooves'].entries()) {
    const trace=new Stone()
    for(const side of [-1,1]) {
      const centre:Vec3=i?[side*.044,0,0]:[0,0,side*.071]
      for(let j=0;j<8;j++) {
        const toe=(k:number):Vec3=>{
          const a=k*Math.PI/4
          return [centre[0]+(i?.036:.054)*Math.sin(a),0,
            centre[2]+(i?.088:side>0?.046:.077)*Math.cos(a)]
        }
        trace.tri(centre,toe(j),toe(j+1),.07,black)
      }
    }
    ctx.mesh({name,position:[0,0,0],geometry:trace.geometry(),ink:0,tone:1},{repeated:true})
    ctx.place(name,prints[i])
  }
  // Seen from Urg the carved rock ends in a hem above the snow. What fell from it lies there.
  const fallen=random('fallen before the gate'), heap:Matrix4[]=[]
  for(const side of [-1,1]) {
    for(let n=0;n<150;n++) {
      const large=n<64, off=7.6+(n<20 ? 22 : 74)*fallen(), size=large ? 3.6+4.4*fallen()**1.6 : .5+2.2*fallen()**2
      const x=point(gate)[0]+side*(off+size*.4), z=gate+(large ? 1.5+4.5*fallen() : 5+7*fallen()**1.5)
      const turn=new Quaternion().setFromEuler(new Euler(.5*fallen()-.25,6.283*fallen(),.5*fallen()-.25))
      heap.push(new Matrix4().compose(new Vector3(x,ground(x,z)+size*.2,z),turn,new Vector3(size*(.8+.5*fallen()),size*(.6+.35*fallen()),size*.9)))
    }
  }
  const block=boulder(fallen,14,.42)
  ctx.collider('fallen',mergeGeometries(heap.map(m=>upright(block,m))))
  scatter(ctx,'fallen',block,heap,64)
  ctx.silhouette({name:'pass',geometry:profile.geometry(),ink:1,tone:.5,position:[0,0,0]})
}
