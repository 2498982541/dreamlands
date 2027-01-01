import { build, Parts,pose,ramp } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import { grove } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

const salt=0xe2decf, wood=0x664d3b, seat=0x9e7350
export const bake=build(b=>{
  const stand=new Parts(),platforms=[]
  stand.box(wood,0,-.34,0,4.38,.34,4.38)
  for(let j=0;j<8;j++) stand.box(0xaa9370,j*.54-1.89,0,0,.51,.1,4.29)
  for(const k of sides) {
    stand.rod(wood,[k*.42,-2.64,-.63],[k*1.98,-.32,1.73],.143)
    for(const s of sides) stand.post(wood,k*.36,.1,1.04+s*.36,.084,s<0?1.91:.52,.072,6)
    stand.box(seat,0,1.18+k*.3,.69,.73,.24,.09)
  }
  stand.box(seat,0,.6,1.04,.94,.139,.91)
  stand.box(wood,0,1.87,.69,.94,.145,.14)
  const ladder=new Parts(),rungs=[]
  ladder.rod(seat,[-.68,0,0],[.68,0,0],.066)
  for(const [x,z,h] of grove) {
    const a=Math.atan2(-x,-z)
    platforms.push(pose(x,h,z,a))
    b.solid.box(wood,x,h-.34,z,4.38,.44,4.38,a)
    const tree=new Parts()
    const peak=h+5+b.rng()*5
    tree.rod(salt,[0,-1,-.84],[0,h+1,-.84],1.13,.48,9)
    tree.rod(salt,[0,h,-.84],[1,peak,-1.1],.54,.12)
    for(let j=0;j<7;j++) {
      const t=j*2.4
      const u=2.7*Math.sin(t),v=h+1+j*.77,w=2.65*Math.cos(t)-1
      tree.rod(salt,[0,.78,-.84],[u,-.23,w],.45,.12)
      tree.rod(salt,[(v-h)/7,v,-1],[u,v+2,w],.27,.14)
      for(const k of sides) tree.rod(salt,[u,v+1.88,w],[u+1.2*k,v+2.13+2*b.rng(),w+k*.57],.14,.044,5)
    }
    for(const k of sides) tree.rod(wood,[k*.64,0,2.95],[k*.64,h+.91,2.1],.094)
    for(let j=.34;j<h;j+=.41) rungs.push(pose(x,0,z,a).multiply(pose(0,j,2.95-.85*j/(h+.91))))
    b.join(tree,pose(x,0,z,a))
    b.solid.post(salt,x-.84*Math.sin(a),0,z-.84*Math.cos(a),.93,h,.47)
    b.horizon.post(salt,x,-1,z,1,peak,.28,5)
    b.horizon.box(wood,x,h-.3,z,4.4,.52,4.4,a)
  }
  b.floor(wood,28,-1.25,6.2,5,1.65,2.8)
  ramp(b,wood,[25.5,.4,6.2],[12.15,5.1,6.2],2.66)
  for(const x of [15,19,23,27]) for(const k of sides) b.post(wood,x,-.28,6.2+1.12*k,.115,5.1*(28-x)/15.85)
  b.repeat('chairs',stand,platforms)
  b.repeat('rungs',ladder,rungs)
  const water=new Parts()
  water.post(0x669795,0,-.31,0,61,.57,61,64)
  b.effect('brine',water)
  const saltBeds=new Parts(), islets=[]
  saltBeds.oval(salt,0,0,0,2.44,.43,1.84,7)
  for(let j=0;j<89;j++) {
    const t=j*tau/89, r=46+b.rng()*11
    islets.push(pose(r*Math.sin(t),.1,r*Math.cos(t),b.rng()*tau,.65+b.rng()*1.46))
  }
  b.repeat('salt',saltBeds,islets)
})
