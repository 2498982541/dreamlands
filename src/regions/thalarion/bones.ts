import { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Form, pose, repeat, sides } from '../_kit-coast/form.ts'
import { road } from './plan.ts'

const chalk=0xeee5d5, white=0xfff7ee, socket=0x2e2633
function skull(m:Form) {
  m.oval(chalk,0,.135,-.024,.112,.106,.145,10)
  m.oval(0xe6d7b6,0,.075,.053,.085,.072,.087,8)
  for(const s of sides) {
    m.oval(socket,s*.046,.127,.108,.035,.038,.025,7)
    m.oval(white,s*.078,.091,.096,.023,.019,.026,6)
    m.rod(chalk,[s*.082,.085,.046],[s*.051,.018,.103],.017,.012)
    for(let i=0;i<4;i++) m.box(white,s*(i+.5)*.017,.02,.133-i*i*.002,.015,.036,.02)
  }
  m.oval(socket,0,.082,.137,.018,.025,.009,6)
}

function scatter(m:Form,detail:Form) {
  for(let i=0;i<9;i++) {
    const x=m.rand()*2.6-1.3,z=m.rand()*2.6-1.3,a=m.rand()*6
    const l=.16+m.rand()*.13
    const c=m.rand()>.4?white:chalk
    const turn=pose(x,0,z,a)
    m.at(turn,()=>m.rod(c,[-l,.028,0],[l,.028,0],.024,.019,5))
    if(i%2) continue
    detail.at(turn,()=>{
      for(const s of sides) {
        detail.oval(c,s*l,.037,0,.044,.037,.045,5)
        detail.oval(c,s*(l-.022),.034,.031,.034,.034,.044,5)
      }
    })
  }
}
export function bones(ctx:BakeContext) {
  const m=new Form('bone'), detail=new Form('knuckles'), heads=new Form('hollow')
  scatter(m,detail)
  skull(heads)
  const ribs=new Form('thorax')
  for(let i=0;i<7;i++) {
    const z=i*.045,r=.15-.002*(i-3)**2
    ribs.tube(chalk,Array.from({length:10},(_,k)=>{
      const t=k*Math.PI/9
      return [r*Math.cos(t),.015+1.34*r*Math.sin(t),z+.04*Math.sin(2*t)]
    }),()=>.015,4)
  }
  ribs.rod(chalk,[0,.196,-.04],[0,.196,.32],.023)
  const gravel=new Form('ossuary')
  for(let i=0;i<69;i++) {
    const a=6*gravel.rand(),x=2.44*gravel.rand()-1.22,z=2.8*gravel.rand()-1.4
    const h=.065+gravel.rand()*.093
    const u=.22*Math.sin(a),v=.22*Math.cos(a)
    gravel.face(i%3?0xded7c9:0xccc5bb,[x-u,.01,z-v],[x+v*.33,h,z-u*.33],[x+u,h*.84,z+v],[x-v*.36,.02,z+u*.36])
  }
  const splinters=[],remains=[],cages=[],drifts=[]
  for(let i=0;i<1650;i++) {
    const z=-46+244*m.rand(), x=Math.sign(m.rand()-.5)*(1-m.rand()**2)*12.2
    if(Math.abs(x)<2 && i%3) continue
    const slope=z>20 && z<162?-30/142:0
    const mat=pose(x,road(z)+.14,z).multiply(new Matrix4().makeShear(0,0,0,0,0,slope))
    mat.multiply(pose(0,0,0,m.rand()*6,.96+.41*m.rand()))
    if(Math.abs(x)>5 && i%3===0) drifts.push(mat)
    if(i%8===1) cages.push(mat)
    else if(i%4===0) remains.push(mat)
    else splinters.push(mat)
  }
  repeat(ctx,'drifts',gravel,drifts,43)
  repeat(ctx,'bones',m,splinters,56)
  repeat(ctx,'joints',detail,splinters,21)
  repeat(ctx,'skulls',heads,remains,32)
  repeat(ctx,'ribs',ribs,cages,32)
}
