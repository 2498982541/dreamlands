import { print } from './print.ts'
import { viewer } from '../moon-city/viewer.ts'
import { DoubleSide, FrontSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { materials } from '../../render/material-layout.ts'
import { smooth } from '../../terrain/field.ts'
import { batches, buildings } from '../moon-city/batches.ts'
import { sky } from './sky.ts'
import { chorus } from './chorus.ts'
import { legion } from './legion.ts'

const retreat=`
  uniform vec3 uTraveller,uWorldEye;
  void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
    vInk=int(inkTone.x);
    vec3 at=instanceMatrix[3].xyz+vec3(780.,80.,-620.);
    float s=length(instanceMatrix[0].xyz);
    vec2 away=at.xz-uTraveller.xz;
    vec2 boom=uWorldEye.xz-uTraveller.xz;
    float along=clamp(dot(away,boom)/max(.01,dot(boom,boom)),0.,1.);
    if(length(boom)<5.5) away-=boom*along;
    float d=length(away);
    float flinch=1.-smoothstep(.5+.43*s,2.47+.56*s,d);
    vec2 pull=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*away/max(.1,d);
    p.xz=p.xz*(1.-uv.x*.67*flinch)+pull*(flinch*max(0.,p.y)*.36/s);
    p.y*=1.-.86*flinch;
  }
`

export const attach:Attach=async rt=>{
  const {root,events}=rt
  const age={value:new URLSearchParams(location.search).has('shot')?18:-1},time={value:0}
  const crops=['white-field','trumpets','cowls']
  const factory=(name:string):MaterialFactory=>ctx=>{
    ctx.uniforms.age=age
    ctx.uniforms.seconds=time
    const animal=name==='cats'
    const crop=crops.includes(name)
    if(crop||name==='moon-trees') ctx.uniforms.uShadowFloor.value=crop?.42:.31
    const desc=plain(ctx)
    return {...desc,side:crop?DoubleSide:FrontSide,
      vertex:animal?legion:crop?retreat:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){vInk=int(inkTone.x);}',
      surface:`
        ${realmGLSL}
        vec3 surface(){
          vec3 n=normalize(vNormal);
          if(!gl_FrontFacing) n=-n;
          vec3 ink=carved(n,normalize(vFlow),vChart,vTone,vColour,1.);
          ${animal?`
            if(vInk==${materials.bone.layer}) return vec3(2.);
            ink+=vec3(.64*pow(max(0.,1.-abs(dot(n,normalize(vView)))),3.));
          `:''}
          return ink;
        }`}
  }
  const [dome,remove,clearBuildings]=await Promise.all([
    sky(rt),batches(rt,[
      {name:'moon-trees',distances:[38,112,485],margin:23},
      {name:'hut-door',distances:[167],margin:7},
      ...crops.map(name=>({name,distances:[8.3,16,33,79],margin:5})),
      ...Array.from({length:5},(_,k)=>({name:'talus'+k,distances:[21,64,186],margin:10})),
      {name:'cats',distances:[7,14,26,120],margin:9},
    ],factory),
    buildings(rt,['dead-temples','huts'],factory),
  ])
  const silence=chorus(rt,age)
  const ranks=['cats','cats-1','cats-2','cats-3'].map(name=>root.getObjectByName(name)!)
  let removePrint:(()=>void)|undefined
  const off=events.on('tick',({seconds})=>{
    if(window.dreamlands?.game?.sim.frame==='moon') removePrint??=print()
    time.value+=seconds
    dome.show(smooth((age.value-6.4)/8.6))
    for(const rank of ranks) rank.visible=age.value>1.9
  })
  const params=new URLSearchParams(location.search)
  const clear=params.has('shot')||params.has('fly')?await viewer(rt):undefined
  return ()=>{ clear?.();removePrint?.();silence();off();remove();clearBuildings();dome.dispose() }
}
