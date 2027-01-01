import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { attachLife } from '../../life/index.ts'
import { backdrop, reach } from '../hatheg-kla/display.ts'

export const attach:Attach=async rt=>{
  const {root,site,events}=rt,nir=site.id==='nir'
  attachGarden(rt)
  const [ground,people,windows,smoke,cloth]=await Promise.all([
    backdrop(rt,96,0x7c8144),
    attachLife(rt,nir?[
      {kind:'merchant',action:'walk',path:[[2.2,0,14],[1,0,28],[-2,0,35],[-1.6,0,18]],awake:[6,19]},
      {kind:'gardener',action:'sweep',path:[[-6,0,24]],yaw:1.3,awake:[7,17]},
      // The old cotter and his wife, who still make the sign.
      {kind:'gardener',action:'sign',path:[[.04,0,-5.71]],yaw:1.37,awake:[6,20]},
      {kind:'woman-with-jar',action:'talk',path:[[1.06,0,-7.23]],yaw:.98,awake:[6,20]},
    ]:[
      {kind:'gardener',action:'walk',path:[[-3,0,5],[-2.5,0,26],[1.7,0,33],[2,0,11]],awake:[5,19]},
      {kind:'merchant',action:'talk',path:[[7.7,0,.14]],yaw:1.5,awake:[7,18]},
      // An old couple before their door, one of them making the sign.
      {kind:'gardener',action:'sign',path:[[5.45,0,5.1]],yaw:-.8,awake:[6,20]},
      {kind:'woman-with-jar',action:'talk',path:[[5.53,0,6.3]],yaw:-2.2,awake:[6,20]},
    ]),
    rt.use('leaded',ctx=>({...plain(ctx),surface:`
      uniform vec3 uDay;
      vec3 surface(){
        float evening=1.-smoothstep(.08,.51,uDay.x);
        return mix(vColour*.68,vec3(1.54,.684,.195),evening);
      }`})),
    rt.use('peat',ctx=>({...plain(ctx),side:DoubleSide,alpha:'haze',
      vertex:`
        uniform float uTime;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          float h=uv.y;
          p.x+=h*sin(uTime*.026-6.*h+p.z*.46);
          p.z+=h*(.55*cos(h*4.-uTime*.018)+${nir?'1.':'-4.'}*h);
        }`,
      surface:`
        uniform highp sampler2D uNoise;
        uniform float uTime;
        uniform vec3 uDay;
        float haze;
        vec3 surface(){
          float t=texture(uNoise,(vUv*vec2(4.,11.)-vec2(0.,uTime*.063))/128.).g;
          haze=.32*(1.-smoothstep(.0,1.,vUv.y))*sin(3.14159*vUv.x)*(.12+t);
          return vColour*(.22+uDay.x*.51);
        }`})),
    !nir&&rt.use('lustre',ctx=>({...plain(ctx),side:DoubleSide,
      vertex:`uniform float uTime;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          p.x+=(1.-uv.y)*(.28*sin(uTime*.073+2.*p.z)+.16*cos(7.*uv.y-uTime*.071));
        }`,
      surface:realmGLSL+`
        vec3 surface(){
          vec3 n=normalize(vNormal);
          float angle=abs(dot(n,normalize(vView)));
          vec3 s=vColour*.83+.139*(.5+.5*cos(6.*angle+vUv.y*8.+vec3(.1,2.,4.1)));
          float border=smoothstep(.79,.9,cos(vUv.y*17.));
          s*=1.-.53*border;
          s+=vec3(.22,.13,.04)*border*smoothstep(.57,.7,cos(vUv.x*24.+8.*vUv.y));
          return impasto(n,normalize(vFlow),vChart,1.,s,1.);
        }`})),
  ])
  root.add(smoke,windows)
  if(cloth) root.add(cloth)
  const detail=root.children.filter(m=>m.name!=='roofs'&&m.name!=='')
  // Let solid walls reject hidden landscape fragments before the costly brushwork.
  for(const m of detail) if(m.name.startsWith('cot-')||m.name==='shed'||m.name==='well') m.renderOrder=-1
  const far=root.getObjectByName('roofs')!
  reach(rt,{ploughed:120,flock:210,sheaves:260,'field-wall':300,'trim-0':27,'trim-1':27,'trim-2':27,'trim-3':27})
  const evening=new URLSearchParams(location.search).get('view')==='1'
  const off=events.on('tick',({clock})=>{
    const sim=window.dreamlands?.game?.sim
    const d=sim?Math.hypot(sim.position.x-site.origin[0],sim.position.z-site.origin[2]):0
    far.visible=d>184
    for(const m of detail) m.visible=!far.visible
    windows.visible=!far.visible
    smoke.visible=d<239
    if(cloth) cloth.visible=d<157
    if(!sim&&evening) clock.hours=17.95
  })
  return ()=>{ground();people();off();root.remove(smoke,windows);if(cloth) root.remove(cloth)}
}
