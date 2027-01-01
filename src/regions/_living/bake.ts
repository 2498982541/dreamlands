import { BoxGeometry, Color, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden, type Part } from '../../flora/index.ts'
import { Brush, tau, v } from '../../flora/brush.ts'
import { colour } from '../_lab-carved/kit.ts'
import { lane } from './land.ts'

export const inputs=['src/flora/*.ts','src/regions/_lab-carved/kit.ts']
export const bake:Bake=async ctx=>{
  const r=random('orchards'), plants=garden(ctx)
  const put=(kind:Part,x:number,z:number,s=1,a=tau*r())=>plants.add(kind,x,0,z,a,s)
  function ground(name:string,x:number,z:number,w:number,d:number,ink:number) {
    const g=new PlaneGeometry(w,d,56,50).rotateX(-Math.PI/2)
    const paint=new Color(ink)
    colour(g,p=>paint.clone().multiplyScalar(.57+.23*Math.sin(p.x)*Math.cos(p.z)+r()*.45))
    ctx.mesh({name,position:[x,0,z],geometry:g,ink:0,tone:1})
    ctx.collider(name,new BoxGeometry(w,.4,d).translate(x,-.2,z))
  }
  ground('garden',3,-27,118,96,0xafa45b)
  ground('wood',100,-28,76,96,0x332c37)
  const road=new Brush('stone dust')
  for(let i=0;i<68;i++) {
    const z=12-i*.68
    const edge=(z:number,s:number)=>v(lane(z)+s,.018,z)
    const a=edge(z,-1), b=edge(z,1), c=edge(z-.68,1), d=edge(z-.68,-1)
    const ink=i%6 ? 0xffe3c1 : 0xf6b99b
    road.cut(a,b,d,ink)
    road.cut(d,b,c,ink,1.07)
  }
  ctx.mesh({name:'walk',position:[0,0,0],geometry:road.geometry(),ink:0,tone:1})
  for (const [x,z,w,d] of [[35,-17,28,40],[-31,-10,12,40]]) {
    const g=new PlaneGeometry(w,d,w*2,d*2).rotateX(-Math.PI/2)
    colour(g,p=>new Color(Math.sin(p.x*2-p.z*1.5)>.46 ? 0x91a7cf : 0xffdfb7).multiplyScalar(.6+r()*.39))
    ctx.mesh({name:'onyx'+x,position:[x,.005,z],geometry:g,ink:0,tone:1})
  }
  put('magnolia-tree',-3.64,4.06,.92,1.17)
  put('magnolia-tree',5.3,-4,1.03)
  for (let i=0;i<14;i++) {
    const z=-2.8-i*2.7
    put('cypress',lane(z)+(i%2 ? 1 : -1)*(2+r()*1.45),z,.53+r()*.56)
    if (i%2) put('boulder-marble',lane(z)-1.9,z+.74,.48+r()*.31)
  }
  for(let j=0;j<3;j++) for (let i=0;i<8;i++) {
    put((['gold-ginkgo','ginkgo','olive','orange','pine','birch'] as const)[j===0 ? i%6 : i%3 ? 0 : 1],
      -16+i*4.6,-14-j*8-r()*3,.74+r()*.66)
  }
  for (const s of [-1,1]) for(let i=0;i<13;i++) {
    const z=6.7-i*.93
    put((['poppy','meadow','iris','lavender','rose','reeds','grass','magnolia'] as const)[i%8],
      lane(z)+s*(1.33+r()*.88),z,.7+r()*.58)
    put('poppy',lane(z)+s*(1.31+r()*1.87),z-r(),.78+r()*.5)
  }
  put('slab-marble',-3,5.3,.52)
  put('scree-sandstone',.41,3.1)
  for(let j=0;j<11;j++) {
    for (const s of [-1,1]) {
      put(j%3===2 ? 'oak' : 'ancient-oak',95+s*(4.6+r()*1.8),-j*6.1,.87+r()*.3)
      put('boulder-basalt',95+s*(2.7+r()*2.2),-j*4,.32+r()*.47)
      put('scree-onyx',95+s*2.6,-j*4,1)
      put('dead',95+s*9,-j*5,.82)
      put('cypress',35+s*14,-j*3.6,.72+r()*.58)
    }
  }
  for(let i=0;i<6;i++) {
    put('orange',-40+3*i,-6-r()*2)
    put('rose',-37+i*2,-4)
    put('vine',-37,-i)
  }
  for (let j=0;j<14;j++) {
    put(j%2 ? 'olive' : 'pine',21+j*2.4,-39-r()*7,.9+r()*.4)
    put('lavender',.84+r()*2,-.6*j,.63+r()*.45)
  }
  plants.bake()
  const grove=[-12,-4,4,12].map(x=>new BoxGeometry(5,6,4).translate(x,4,-15))
  ctx.silhouette({name:'orchard',geometry:mergeGeometries(grove),position:[0,0,0],ink:1,tone:.7})
}
