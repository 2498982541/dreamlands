import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Onyx, copies, emit, pose, gold, sides, type P } from '../_kit-onyx/carving.ts'
import { crown } from './plan.ts'

// A staggered set of fitted flags. The bright lip disappears before the joint
// is smaller than a pixel, leaving the same dark stone underneath.
export function pavement(ctx:BakeContext) {
  const tiles=[]
  for(let i=-5;i<5;i++) for(let j=-1;j<6;j++) tiles.push(pose((i+.5)*6,0,3+j*6))
  for(const side of sides) for(let i=0;i<3;i++) for(let j=0;j<4;j++)
    tiles.push(pose(side*(20+6*i)-2,0,-15-6*j))
  tiles.push(pose(0,crown,69,0,1.56,1,1.66))
  copies(ctx,'onyx-flags',tiles,m=>{
    const rng=random('Veined flags')
    const n=7,d=6/n
    const widths=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>
      !j||j===n?j*d:d*(j+.27*(i%2?1:-1)+(rng()-.5)*.23)))
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
      const a=widths[i][j]-3,b=widths[i][j+1]-3,z=3-d*i
      const y=.009+.004*rng(),r=.007+.013*rng(),k=a+r,l=b-r
      const ink=[0xa2a4b0,0xa8aab6,0xb8bac6,0xc0c1c7][Math.floor(4*rng())]
      if(m.level>1) {
        m.face(ink,[k,y,z-r],[l,y,z-r],[l,y,z-d+r],[k,y,z-d+r])
        continue
      }
      const bottom:P[]=[[k,0,z],[b,0,z-r],[b-r,0,z-d],[a,0,z-d+r]]
      const top:P[]=bottom.map(([x,,v])=>[x+.029*((a+b)*.5-x),y,v+.031*(z-d/2-v)])
      m.face(ink,top[0],top[1],top[2],top[3])
      for(let c=0;c<4;c++) m.face(ink,bottom[c],bottom[(c+1)%4],top[(c+1)%4],top[c])
    }
  },18)

  const m=new Onyx(1)
  const flat=(x:number,y:number,z:number):P=>[x,z,-y]
  m.at(pose(0,.025,34.81),()=>{
    for(let j=-4;j<=4;j++) {
      const a=j*.337
      m.at(pose(0,0,0,a),()=>{
        m.leaf(0,.576,0,4.17,.018,.41,flat)
        m.scroll(0,4.471,.021,1.249,flat)
        m.lotus(0,6.2,.022,1.329,flat)
        for(const s of sides) m.bow([0,1.3],[s*.214,3.27],[s*1.44,4.91],[s*1.133,6.77],.015,.092,flat)
      })
    }
    m.flower(0,.2,.055,.891,10,flat)
  })
  for(const radius of [16.81,17.34,20.87]) m.patch(gold,72,2,(u,v)=>{
    const angle=(u-.5)*3.27,r=radius+(.5-v)*.182
    return [-2+r*Math.sin(angle),.024+.037*Math.sin(Math.PI*v),-22.5+r*Math.cos(angle)]
  })
  emit(ctx,'fan-inlay',m)
}
