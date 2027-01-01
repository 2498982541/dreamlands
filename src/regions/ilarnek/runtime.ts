import { BoxGeometry } from 'three'
import { attachLife } from '../../life/index.ts'
import type { Attach } from '../../core/site.ts'
import { castShadows } from '../../render/sunmap.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { backdrop, reach } from '../hatheg-kla/display.ts'
import { district } from './district.ts'
import type { Town } from './plan.ts'

export const attach:Attach=async rt=>{
  attachGarden(rt)
  const {root,events,site}=rt,id=site.id as Town
  const shadows=district(id).map(({kind,x,z,yaw})=>{
    const h=kind===1||kind===3&&id!=='thraa'?8.8:5.1
    return new BoxGeometry(9.44,h,7.4).rotateY(yaw).translate(x,h*.5,z)
  })
  const h=id==='thraa'?9:12
  shadows.push(new BoxGeometry(20,2,19).translate(-19,h,0))
  if(id==='ilarnek')shadows.push(new BoxGeometry(11,15,11).translate(-19,19,0))
  const [ground,people,shade,oil]=await Promise.all([
    backdrop(rt,110,0x7d7651),
    attachLife(rt,[
      {kind:'merchant',action:'walk',path:[[-2,.04,-26],[.2,.04,-8],[.6,.04,12],[-1,.04,26],[-3,.04,16],[-3.6,.04,-13]],awake:[6,19]},
      {kind:'woman-with-jar',action:'carry',path:[[5,.04,2],[2,.04,3],[-8,.04,1.4],[-15,.04,.4],[-8,.04,-1.7],[2,.04,-2]],awake:[5,18]},
      {kind:'merchant',action:'talk',path:[[8.64,.04,-5.75]],yaw:1.46,awake:[6,20]},
      {kind:'camel-driver',action:'stand',path:[[10.47,.04,-5.54]],yaw:-1.62,awake:[6,20]},
      {kind:'merchant',action:'stand',path:[[9.5,.04,5.7]],yaw:2.82,awake:[6,18]},
      {kind:'camel',action:'kneel',path:[[13,.04,1.81]],yaw:1.68},
      {kind:'camel',action:'stand',path:[[17,.04,-2.25]],yaw:1.75},
      {kind:id==='ilarnek'?'priest':'merchant',action:id==='ilarnek'?'bow':'stand',path:[[-18,.04,-2.8]],yaw:Math.PI,awake:[5,22]},
    ]),
    castShadows(rt,shadows),
    rt.use('oil',ctx=>({...plain(ctx),surface:`
      uniform vec3 uDay;
      uniform float uTime;
      vec3 surface(){
        float lit=1.-smoothstep(.08,.64,uDay.x);
        return mix(vec3(.052,.029,.016),vec3(1.46,.51,.095),lit*(.94+.06*sin(uTime*.19+vView.x)));
      }`})),
  ])
  reach(rt,{pitchers:48,chronicles:53,'facade-0':42,'facade-1':42,'facade-2':42,'facade-3':42})
  root.add(oil)
  const far=root.getObjectByName('district')!
  const detail=root.children.filter(m=>m!==far)
  // Houses screen both the pavement and the landscape behind it.
  for(const pivot of root.children){
    if(pivot.name==='court')pivot.renderOrder=-1
    else if(pivot.name)pivot.renderOrder=-2
  }
  oil.renderOrder=-3
  const params=new URLSearchParams(location.search)
  const preview=params.has('shot')
  let opening=preview
  const off=events.on('tick',({clock})=>{
    const eye=rt.gpu.frame.uWorldEye.value
    if(opening){
      clock.hours=[9.7,11,17.75][Number(params.get('view'))]
      opening=false
    }
    far.visible=!preview&&Math.hypot(eye.x-site.origin[0],eye.z-site.origin[2])>168
    for(const m of detail)m.visible=!far.visible
  })
  return ()=>{off();ground();people();shade();root.remove(oil)}
}
