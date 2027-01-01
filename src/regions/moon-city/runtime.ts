import { flight } from '../../routes/cats/flight.ts'
import { streets, occluded } from './depth.ts'
import { viewer } from './viewer.ts'
import { landing } from '../../routes/black-galley/landing.ts'
import { DataTexture, DoubleSide, FrontSide, LinearFilter } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { fire, light as burn, together } from '../pnath/flames.ts'
import { batches, buildings } from './batches.ts'

export const attach:Attach=async rt=>{
  const {gpu,events}=rt
  const time={value:0}
  const {data,width,height}=(rt.textures.get('light/0/0') as DataTexture).image
  const light=new DataTexture(data as Uint8Array,width,height)
  light.minFilter=light.magFilter=LinearFilter
  await gpu.texture(light,data!.byteLength)
  const factory=(name:string):MaterialFactory=>ctx=>{
    ctx.uniforms.fires={value:light}
    if(name==='beast') ctx.uniforms.uShadowFloor.value=.39
    ctx.uniforms.seconds=time
    ctx.uniforms.kind={value:name==='beast'?1:name==='bearers'?3:0}
    return {...plain(ctx),discard:occluded,side:name==='quay'||name==='bearers'?DoubleSide:FrontSide,
      vertex:`
        uniform int kind;
        uniform float seconds;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          #ifdef USE_INSTANCING
          vInk=int(inkTone.x);
          float h=dot(instanceMatrix[3].xz,vec2(.81,1.77));
          if(kind==1) {
            float f=seconds*1.8+h;
            float pulse=(.137*sin(f)+.046*cos(2.1*f))*smoothstep(.1,1.5,p.y);
            p*=vec3(1.+pulse*.83,1.+pulse,1.-.56*pulse);
            p.x+=.084*sin(f*.6)*p.y;
            float w=smoothstep(1.9,2.65,p.z)*uv.x;
            p.xy+=w*.13*vec2(sin(seconds*18.+h+14.*p.y),cos(seconds*20.+7.*p.x));
          }
          if(kind==3) p.x+=.029*sin(seconds*.65+h)*p.y;
          #endif
        }`,
      surface:`
        ${realmGLSL}
        uniform highp sampler2D fires;
        uniform vec3 uWorldEye;
        uniform float seconds;
        vec3 surface(){
          vec3 n=normalize(vNormal);
          if(!gl_FrontFacing)n=-n;
          vec3 p=uWorldEye+vView*mat3(viewMatrix);
          vec4 fire=texture(fires,(p.xz+vec2(156.,120.))/240.);
          vec3 delta=vec3((fire.gb*255.-128.)/14.,fire.a*4.+12.-p.y).xzy;
          float reach=max(0.,1.-abs(delta.y)*.17);
          float intensity=fire.r*reach*reach*(.84+.16*cos(seconds*10.+p.z*.21));
          float amount=.13+.87*max(0.,dot(n,mat3(viewMatrix)*normalize(delta)));
          vec3 print=carved(n,normalize(vFlow),vChart,vTone,vColour,1.);
          return print+vec3(1.,.009,.002)*(intensity*amount*.5);
        }`}
  }
  const [off,clearBuildings,leaveCats]=await Promise.all([
    batches(rt,[
      {name:'beast',distances:[32,176],margin:5},{name:'bearers',distances:[135],margin:3},
      {name:'torches',distances:[31,560],margin:5},{name:'bales',distances:[102],margin:3},
      {name:'door',distances:[202],margin:6},{name:'vault',distances:[202],margin:7},
    ],factory),
    buildings(rt,['towers','paving','quay'],factory),
    flight(rt),
  ])
  const poses=new Float32Array((rt.textures.get('poses-torches/0/0') as DataTexture).image.data!.buffer)
  const {halo,...red}=together(...Array.from({length:poses.length/16},(_,i)=>poses.subarray(16*i,16*i+16))
    .filter(m=>m[15]).map(m=>fire(m[12],m[13]+2.56*m[5],m[14],1.25*m[5],[2.3,.10,.02],'red fires')))
  // A hundred halos stand one behind the other along a street.
  const flames=await burn(rt,{...red,halo:halo!.map(p=>({...p,ink:[.55,.02,.005]}))})
  const release=await streets(rt)
  const leave=landing(rt)
  const tick=events.on('tick',({seconds})=>{
    time.value+=seconds
  })
  const params=new URLSearchParams(location.search)
  const clear=params.has('shot')||params.has('fly')?await viewer(rt):undefined
  return ()=>{ clear?.();flames.put();release();clearBuildings();leaveCats();off();tick();leave();light.dispose() }
}
