import {
  Color, DepthTexture, DoubleSide, FloatType, Mesh, MeshBasicMaterial, PlaneGeometry, Scene,
  WebGLRenderTarget, type IUniform,
} from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { stableId } from '../../core/random.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { skyLight } from '../../render/realms/sky.ts'
import { release } from '../../travel/shapes.ts'
import { face } from '../akurion/site.ts'
import { origin, rock, water } from './plan.ts'
import { reflection, preview } from './shore.ts'
import { windows } from './windows.ts'
import { overcast, weather } from './air.ts'

const pool=weather+'uniform float fog;'

const reflectionSample=pool+`
  #define CITY ${(origin[0]-648).toFixed(1)},${(origin[2]+124).toFixed(1)}
  uniform highp sampler2D city,depth;
  uniform vec2 crag;
  uniform vec2 uResolution;
  uniform float brightness;
  vec3 ray,skin;
  vec2 p,ripple,uv;
  vec4 reflected;
  float angle,close;
  bool clipped(){
    ray=normalize(vView)*mat3(viewMatrix);
    p=(uWorldEye+vView*mat3(viewMatrix)).xz;
    float t=uTime/30.;

    vec2 q=p*vec2(2.8,.61);
    vec3 wave=noiseAt(q+vec2(t*.23,0.));
    skin=noiseAt(p*.37+wave.xy*.27+vec2(0.,t*.14));
    ripple=(wave.xy-.5)*.82+(skin.yz-.5)*.59;
    angle=max(.0,-ray.y);
    uv=gl_FragCoord.xy/uResolution+ripple*vec2(.0018,.0042)*smoothstep(.0,.28,angle);
    reflected=texture(city,uv);
    // From the far shore the city hangs whole in the lake. Who stands beside it finds only its light,
    // in long broken gleams: at that distance its edges would be larger than the ripples.
    close=min(1.,brightness*4.)*(1.-smoothstep(330.,500.,distance(uWorldEye.xz,vec2(CITY))));
    if(close>0.){
      vec2 shaken=(wave.yz-.5)*.055+(noiseAt(p*vec2(.9,1.3)-vec2(0.,t*.4)).xy-.5)*.075;
      vec4 sum=vec4(0.);
      for(int i=-3;i<=3;i++) sum+=texture(city,uv+shaken*(1.+.18*float(i))+vec2(0.,.030*float(i)));
      sum/=7.;
      float gleam=smoothstep(.50,.71,.55*noiseAt(p*vec2(1.9,.7)+vec2(t*.5,0.)).y+.45*noiseAt(p*vec2(4.7,1.9)-vec2(0.,t*.8)).x);
      gleam*=smoothstep(4.,45.,length(vView));
      reflected=mix(reflected,vec4(sum.rgb*1.5,1.-(1.-sum.a)*.62*gleam),close);
    }
    return false;
  }
  float fromCrag(){
    vec3 hit=uWorldEye+fromDepth(uv,textureLod(depth,uv,0.).r)*mat3(viewMatrix);
    return length(hit.xz-crag);
  }`

const lake=skyLight+`
  vec3 surface(){
    vec3 r=reflect(ray,normalize(vec3(.017*ripple.x,1.,.019*ripple.y)));
    float pearly=pow(max(dot(r,uMoon),0.),220.);
    float glint=pow(max(dot(r,uSun),0.),390.);
    float glass=.13+.62*exp(-5.1*angle);
    vec3 low=mix(vec3(.008,.034,.023),vec3(.025,.095,.077),uDay.x);
    vec3 light=twilight(r,uHorizon)*vec3(.57,.71,.61)+uDirect*glint;
    vec3 c=mix(low,light,glass)+vec3(.27,.36,.43)*pearly*(1.-uDay.x);
    float oil=cloud(p*.13+skin.xy*.3);
    c*=.74+.4*oil;
    float shine=.87+.12*oil;
    if(reflected.a<1.){
      vec3 below=reflected.rgb*vec3(.86,.83,.69);
      float visible=smoothstep(.004,.045,angle);
      float fade=brightness*shine;
      if(brightness<1.){
        fade=mix(.76,fade,smoothstep(46.,56.,fromCrag()));
      }
      c=mix(c,below+c*.19,(1.-reflected.a)*fade*visible);
    }
    if(brightness>0.){
      float amber=texture(city,uv+vec2(.0,.009)).r+texture(city,uv-vec2(.0,.009)).r;
      c+=vec3(.063,.036,.01)*amber*brightness*(1.-close);
    }
    c+=vec3(.009,.058,.032)*fog*smoothstep(.34,.78,oil)*(.22+.7*glass);
    c+=vec3(.005,.017,.009)*smoothstep(.54,.8,skin.y)*angle;
    return c;
  }`

const mist=pool+`
  float veil;
  vec3 surface(){
    vec3 p=uWorldEye+vView*mat3(viewMatrix);
    float h=max(0.,p.y-38.);
    vec2 q=vec2((p.x+.81*p.z)*.043,h*.14);
    q.x+=.006*uTime;
    q+=1.8*vec2(cloud(q*.67),cloud(q*.53+4.1));
    float billow=cloud(q+vec2(.0,-uTime*.005));
    float trails=cloud(q*vec2(3.,1.42)+billow);
    float density=smoothstep(.34,.76,.67*billow+.33*trails);
    float thickness=exp(-h/(1.76+fog*8.3));
    veil=(.21+.74*fog)*density*thickness*smoothstep(1.,11.,length(vView))*
      (1.-smoothstep(22.,26.,h))*smoothstep(.0,.17,min(vUv.x,1.-vUv.x));
    return mix(vec3(.036,.079,.061),vec3(.21,.47,.29),density)*(.62+.51*uDay.x);
  }`

export async function stillLake(rt:SiteRuntime,brightness:IUniform<number>,fog:IUniform<number>){
  const {root,gpu,site}=rt
  const [air,city,crag,fumes]=await Promise.all([
    overcast(rt),rt.use('feast',windows),rt.use('rock-reflection',reflection),
    rt.use('vapour',ctx=>{
      ctx.uniforms.fog=fog
      return {...plain(ctx),side:DoubleSide,surface:mist,alpha:'veil',
        vertex:`
          uniform float fog;
          void deform(inout vec3 p,inout vec3 n,inout vec3 t){
            p.y=-.322+(p.y+.322)*(.23+.66*fog);
          }`,
      }
    }),
  ])
  fumes.scale.setScalar(10)
  const target=new WebGLRenderTarget(1,1,{depthTexture:new DepthTexture(1,1,FloatType)})
  const sheet=new Mesh(new PlaneGeometry(1160,638).rotateX(-Math.PI/2),new MeshBasicMaterial())
  sheet.name='nameless-lake'
  // Reject the submerged terrain before its brushwork runs.
  sheet.renderOrder=-2
  sheet.position.set(-278,water-origin[1],189)
  await gpu.mesh(sheet,{site,factory:ctx=>{
    Object.assign(ctx.uniforms,{city:{value:target.texture},depth:{value:target.depthTexture},
      crag:{value:[rock[0]+face,rock[2]]},brightness,fog})
    // The lost city only appears in reflection. Exclude the rock from its share.
    return {...plain(ctx),discard:ctx.depth+reflectionSample,surface:lake,
      objectId:`brightness>.25 && reflected.a<.95 && angle>.025 && fromCrag()>56. ? ${stableId('sarnath/feast')}u : uId`}
  }})
  root.add(sheet,fumes)

  // Only this scene contains the city. The lake owns the depth in both
  // world passes, so earth, reeds and feet always occlude the submerged view.
  const drowned=new Scene()
  drowned.add(city,crag)
  city.rotation.y=Math.PI/2+.04
  city.scale.set(16,-16,16)
  city.position.set(-648,water,124)
  crag.position.set(rock[0]-origin[0],2*water-rock[1],rock[2]-origin[2])
  crag.scale.y=-1
  const above=preview?crag.clone():undefined
  if(above){
    above.position.y=rock[1]-origin[1]
    above.scale.y=1
    root.add(above)
  }
  const clear=new Color()
  let free:()=>void
  const stop=beforePlants(gpu,({renderer,camera,eye,frame})=>{
    const d=Math.hypot(eye[0]-origin[0]+265,eye[2]-origin[2]-117)
    air.visible=frame==='surface'&&d<790
    sheet.visible=frame==='surface'&&d<869&&eye[1]>water
    fumes.visible=sheet.visible&&d<740
    if(!sheet.visible){
      if(target.width>1){
        free()
        target.setSize(1,1)
      }
      return
    }
    const {x,y}=gpu.frame.uResolution.value
    // The caravan road still has the town shadow map as the lake comes into view.
    const scale=eye[2]<origin[2]-142?4:2
    if(target.width!==Math.ceil(x/scale)||target.height!==Math.ceil(y/scale)){
      if(target.width>1)free()
      target.setSize(Math.ceil(x/scale),Math.ceil(y/scale))
      free=gpu.queue.reserve('targets',target.width*target.height*8)
    }
    city.visible=brightness.value>0
    drowned.position.set(origin[0]-eye[0],-eye[1],origin[2]-eye[2])
    const dest=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,1)
    renderer.clear()
    renderer.render(drowned,camera)
    renderer.setRenderTarget(dest)
    renderer.setClearColor(clear,alpha)
  })
  return ()=>{
    stop()
    if(target.width>1)free()
    target.dispose()
    release(sheet)
    root.remove(fumes)
    above?.removeFromParent()
    release(air)
  }
}
