import { Float32BufferAttribute, Matrix4 } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { Form, horizon, pose, repeat, sides, tau, type P } from '../_kit-coast/form.ts'
import { flower, grove } from '../_kit-coast/grove.ts'
import { arbours, margin, level } from './site.ts'

export const inputs=['src/regions/_kit-coast/*.ts']
const pink=[0xf77176,0xeb7874,0xffac96,0xfca0b9,0xffe0a8,0xed454d]
const ivory=0xf6dfca
function bower() {
  const m=new Form('alabaster ribs'), body=new Form('piers')
  for(let i=0;i<8;i++) {
    const a=(i+.5)*tau/8,x=7*Math.sin(a),z=7*Math.cos(a)
    m.turn(ivory,x,z,[[-1,.56],[.7,.53],[1,.39],[4.6,.31],[5,.58],[5.3,.55]],9)
    body.rod(0,[x,-.8,z],[x,5.3,z],.44,.4)
    const rib=Array.from({length:13},(_,j):P=>{
      const t=j/12,r=7*Math.cos(t*1.52)
      return [r*Math.sin(a),5+4.4*Math.sin(t*1.52),r*Math.cos(a)]
    })
    m.tube(ivory,rib,t=>.31-.16*t)
    for(const k of sides) m.tube(k>0?0x5f7a3c:0x6d5a3c,Array.from({length:34},(_,j)=>[x+.41*Math.cos(k*j*.5+a),j*.165,z+.41*Math.sin(k*j*.5+a)]),t=>.065-.04*t,7)
  }
  m.turn(0xb9a393,0,0,[[5,6.72],[5,7.43],[5.38,7.45],[5.42,6.72]],24)
  m.turn(ivory,0,0,[[9,.79],[9.42,1.2],[10.18,.4],[10.84,.04]],12)
  return {m,body}
}

function slumber() {
  const m=new Form('petals over linen')
  for(const s of sides) m.at(pose(s*4.27,0,0,s*.28),()=>{
    m.oval(0x7b6669,0,.24,0,.88,.46,1.58,9)
    m.oval(0x553d48,0,.72,-.8,.25,.22,.31,9)
    m.oval(0xe1c9b8,0,.82,-.73,.157,.169,.205,10)
    m.oval(0xedd0b6,0,.959,-.71,.039,.057,.083,6)
    m.tube(0xab9c8e,[[0,.72,-.55],[0,.78,-.29],[.02,.66,.12],[.07,.55,.57],[.05,.47,.94]],
      t=>.14+.17*Math.sin(Math.sqrt(t)*3.14),11)
    for(const k of sides) {
      m.tube(0xc3b097,[[k*.18,.8,-.39],[k*.35,.76,-.11],[k*.2,.93,.053],[k*.04,.91,.09]],
        t=>.106-.05*t,7)
      m.tube(0xb3a69b,[[k*.12,.6,.32],[k*.13,.65,.59],[k*.14,.43,1.11],[k*.15,.52,1.19]],t=>.138-.048*t,7)
    }
    for(let j=0;j<95;j++) {
      const z=m.rand()*2.68-1.34,x=m.rand()-.5
      const y=.69-.17*Math.abs(z)+.37*Math.exp(-4*x*x-2*z*z)+.04*m.rand()
      m.oval(j%3?0xe9c8b9:0xcd969d,x,y,z,.119,.043,.102,5)
    }
  })
  return m
}

// Bake the centre of each bloom with its petals so only the flower swells in the wind.
function lilies(ctx:BakeContext) {
  const flowers=new Form('poppy eyes'),leaves=new Form('reeds'),axes:number[]=[]
  for(const a of [-34,0,38]) for(const s of sides) for(let i=0;i<33;i++) {
    const x=a+s*(2.39+flowers.rand()*1.16),z=32*flowers.rand()-12
    const y=.34+flowers.rand()*(Math.abs(z+5)<2?.32:1.23)
    leaves.rod(0x66813b,[x,-.14,z],[x,y+.04,z],.035,.023)
    for(const k of sides) leaves.tube(0x799843,[[x,.02,z],[x+.135*k,y*.43,z],[x+.473*k,y*.61,z-.14]],
      t=>.018+.09*Math.sin(t*3.14),4)
    const r=.22+flowers.rand()*.25
    const pos=pose(x,y,z)
    pos.multiply(new Matrix4().makeRotationZ(s*(.63+flowers.rand()*.67)))
    pos.multiply(new Matrix4().makeRotationX(.41))
    flowers.at(pos,()=>flower(flowers,0,0,0,r,i%4?pink[i%6]:0xffefd4))
    while(axes.length<2*flowers.vertices) axes.push(x,z)
  }
  const geometry=flowers.geometry()
  geometry.setAttribute('uv',new Float32BufferAttribute(axes,2))
  ctx.mesh({name:'blossom',position:[0,1,154],geometry,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('blossom',[pose(0,1,154)])
  repeat(ctx,'lilies',leaves,[pose(0,1,154)])
}

export const bake:Bake=async ctx=>{
  const {m,body}=bower()
  const outline=new Form('pergolas')
  const shrubs=grove(ctx,level)
  const frames=arbours.map(([x,z,s])=>{
    const h=level(x,z), matrix=pose(x,h,z,0,s)
    outline.oval(0xf79da2,x,h+6.3*s,z,8.7*s,3.45*s,8.7*s,6)
    for(const k of sides) outline.box(ivory,x+k*6*s,h-1,z,.9*s,7*s,1.4*s)
    // Ramblers sit on the ring beam and climb every second rib.
    for(let i=0;i<34;i++) {
      const a=i*tau/34,w=(7.1+.3*Math.sin(i*5))*s
      shrubs.add('rosebush',x+w*Math.sin(a),h+(4.75+.5*Math.sin(i*2.7))*s,z+w*Math.cos(a),i*2.4,(.62+.22*Math.sin(i*3.1))*s**.5)
    }
    for(let i=0;i<8;i+=2) for(let j=1;j<4;j++) {
      const a=(i+.5)*tau/8,t=j*.24,r=7*Math.cos(t*1.52)*s
      shrubs.add('rosebush',x+r*Math.sin(a),h+(4.9+4.4*Math.sin(t*1.52))*s,z+r*Math.cos(a),j+i,.48*s**.5)
    }
    ctx.collider('posts',body.geometry().applyMatrix4(matrix))
    return matrix
  })
  repeat(ctx,'arbours',m,frames.map(t=>t.clone().premultiply(new Matrix4().makeTranslation(0,-67,0))),102,[0,67,0])
  repeat(ctx,'sleepers',slumber(),frames,40)
  lilies(ctx)
  const rng=outline.rand
  for(let i=0;i<514;i++) {
    const x=rng()*520-260,z=rng()*351-170
    if(Math.abs(x)<8||z>margin(x)-6||z>147 && Math.abs(x)<90||arbours.some(([u,v,s])=>Math.hypot(u-x,v-z)<9*s+2)) continue
    shrubs.plant(i%3?'peach':'elm',x,z,.69+rng()*1.36,rng()*6)
    for(let j=0;j<2;j++) shrubs.plant(z>110?'roses':'hedge',x+1+rng()*3,z,.79+rng()*1.06,rng()*6)
  }
  for(let x=-149;x<=149;x+=2.71) {
    if(Math.abs(x)<5) continue
    const z=margin(x)-1
    shrubs.plant('roses',x,z,.89+rng()*.62,x)
    if(rng()>.57) shrubs.plant('rock',x,z+3,1.3+rng(),x)
    if(Math.abs(x)>89 && rng()>.73) shrubs.plant('peach',x,z-2,1.24+rng()*.68,x)
  }
  for(const s of sides) for(let z=-19;z<=180;z+=1.96) {
    if(Math.abs(z)<15||Math.abs(z-149)<11) continue
    shrubs.plant(z>159?'roses':'withered',s*(3.9+rng()*.97),z,.66+.4*rng(),rng()*6)
  }
  const fall=new Form('drifts')
  for(let i=0;i<172;i++) {
    const x=fall.rand()*8-4,z=fall.rand()*8-4
    const w=.062+fall.rand()*.09
    fall.face(pink[i%6],[x,.018,z-w],[x-w,.046,z],[x,.093,z+w],[x+w,.066,z])
  }
  repeat(ctx,'petal-fall',fall,frames,37)
  shrubs.bake()
  horizon(ctx,outline)
}
