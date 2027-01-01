import { GLSL3, HalfFloatType, MathUtils, RawShaderMaterial, Vector3, WebGLRenderTarget, type DepthTexture, type IUniform } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { stableId } from '../core/random.ts'
import type { Frame, RenderExtension, RenderPass } from '../render/graph.ts'
import type { Resources } from '../render/resources.ts'
import { screenVertex } from '../render/shaders.ts'
import { site as kadath } from '../regions/kadath/site.ts'
import { armada } from './fleet.ts'
import { hush } from './hush.ts'
import { paint } from './paint.ts'
import { names, rules, showing, type Name, type Showing } from './programme.ts'
import { secondShadow } from './shade.ts'

export interface SkyPass extends RenderPass {
  // For ?sky= and the pictures: this event, whatever was drawn, at this share of its time.
  force(name?:Name,t?:number):void
}

const smooth=MathUtils.smoothstep
// Rising and sinking, as shares of the time an event has.
const slope:Record<Name,number>={shadow:.06,fleet:.16,rising:.02,moon:.05,rainbow:.14,aurora:.12,comet:.07,absence:.07}
const quiet:Record<Name,number>={shadow:.9,fleet:.7,rising:.85,moon:1,rainbow:.8,aurora:.9,comet:.6,absence:.6}
const second=new Vector3(.62,.44,.65).normalize()

export function skyEvents(gpu:Resources):RenderExtension {
  const target=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false}), quad=new FullScreenQuad()
  const uAxis={value:new Vector3()}, uTail={value:new Vector3()}, uPole={value:new Vector3()}
  const uShare={value:0}, uSeconds={value:0}, uBearing={value:0}, uTurn={value:0}, uLit={value:0}, uGrown={value:0}
  const isle={value:[0,0,1,0]}, image:IUniform={value:null}, vectors:IUniform={value:null}, cameraWorld:IUniform={value:null}
  const uSecond={value:null as DepthTexture | null}, uMapped={value:false}, uSecondSpace:IUniform={value:null}, uSecondCentre:IUniform={value:null}
  const shared={
    uAxis,uTail,uPole,uShare,uSeconds,uBearing,uTurn,uLit,uGrown,uIsle:isle,image,vectors,cameraWorld,distances:gpu.frame.uSeen,
    uSecond,uMapped,uSecondSpace,uSecondCentre,
  }
  const ships=armada(gpu,shared)
  const materials=Object.fromEntries(names.map(name=>[name,new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:screenVertex,fragmentShader:paint(name,gpu.depth),depthTest:false,depthWrite:false,
    uniforms:{...gpu.frame,...shared,...ships.uniforms},
  })])) as Record<Name,RawShaderMaterial>

  let release:(()=>void) | undefined, map:ReturnType<typeof secondShadow> | undefined
  let forced:{name:Name;t?:number} | undefined
  let current:Omit<Showing,'share'> | undefined, presence=0, last=0
  const from=new Vector3(), eye=new Vector3(), forward=new Vector3(), throne=new Vector3(...kadath.origin)

  function wanted(f:Frame,hours:number):Showing | undefined {
    const {uClimate,uRealm}=f.uniforms, {x:polar,y:roof,w:sea}=uClimate.value
    if(f.frame!=='surface' || roof===1 || sea>0) return
    if(!forced) {
      const s=showing(hours,f.eye)
      // Where the clouds are cut in wood no star is seen.
      // Nor in the towns where evening never ends.
      if(!s || s.name==='shadow') return s
      const light=s.name==='fleet' ? 0 : smooth(f.uniforms.uDay.value.x,.25,.6)
      return {...s,share:s.share*(1-light)*(1-smooth(Math.max(uRealm.value.x,polar),.05,.6))}
    }
    const {name,t}=forced, {from,late=0,length}=rules[name]
    if(t!==undefined) return {name,begin:hours-t*length,share:1}
    const day=24*Math.floor((hours-9)/24)+from+late/2
    return hours>=day && hours<day+length ? {name,begin:day,share:1} : undefined
  }

  function begin(name:Name,f:Frame) {
    from.copy(eye)
    f.camera.getWorldDirection(forward)
    uBearing.value=Math.atan2(forward.z,forward.x)
    if(name==='fleet') ships.begin(eye)
    if(name==='moon') map=secondShadow(gpu,second)
    release ??= gpu.queue.reserve('targets',target.width*target.height*8)
  }
  function end() {
    current=undefined
    presence=hush.value=0
    map?.dispose()
    map=undefined
    ships.end()
    uMapped.value=false
    uSecond.value=null
    release?.()
    release=undefined
    target.dispose()
  }

  function lay(name:Name,seconds:number,t:number,f:Frame) {
    if(name==='comet' || name==='absence') {
      // Kadath, the head above it, the end of the tail: one great circle.
      const k=forward.copy(throne).sub(eye).normalize(), up=Math.asin(k.y), turn=Math.atan2(k.x,-k.z)+.62
      uTail.value.set(Math.sin(turn)*Math.cos(1.15),Math.sin(1.15),-Math.cos(turn)*Math.cos(1.15))
      uPole.value.crossVectors(k,uTail.value).normalize()
      const lift=.13+.25*Math.max(0,.3-up)
      uAxis.value.copy(k).applyAxisAngle(uPole.value,lift)
      uTail.value.crossVectors(uPole.value,uAxis.value)
    } else if(name==='moon') {
      uAxis.value.copy(second)
      const T=60, rise=14, turn=seconds<rise ? smooth(seconds,0,rise)*2.75 : 2.75+smooth(seconds,T-rise,T)*(2*Math.PI-2.75)
      uTurn.value=turn
      uLit.value=.5-.5*Math.cos(turn)
      const depth=map!.render(f)
      uSecond.value=depth ?? null
      uMapped.value=!!depth
      uSecondSpace.value=map!.space
      uSecondCentre.value=map!.centre
    } else if(name==='aurora') uAxis.value.set(.16,.55,-.86).normalize()
    else if(name==='rainbow') uGrown.value=smooth(t,.02,.34)-smooth(t,.72,.98)
    else if(name==='shadow') {
      // From the sea in the south-east, over the traveller, away into the hills.
      const way=(seconds-90)*21, x=-.86, z=-.51, side=70+120*(stableId('isle/'+Math.floor(from.x))/2**32)
      isle.value=[from.x+x*way-z*side,from.z+z*way+x*side,x,z]
    }
  }

  const sky:SkyPass={
    stage:'clouds',
    screens:()=>[...Object.values(materials),ships.material],
    force(name,t) {
      end()
      forced=name && {name,t}
    },
    setSize(w,h) {
      target.setSize(w,h)
      if(release) {
        release()
        release=gpu.queue.reserve('targets',w*h*8)
      }
    },
    render(f) {
      const now=performance.now(), dt=Math.min(.1,(now-last)/1000), hours=f.uniforms.uTime.value/3600
      last=now
      const next=wanted(f,hours)
      if(!current && next) {
        eye.set(...f.eye)
        current=next
        begin(next.name,f)
      }
      if(!current) return
      // What leaves its country fades before another may come.
      const goal=next?.name===current.name ? next.share : 0
      if(goal) current.begin=next!.begin
      presence=forced ? goal : presence+MathUtils.clamp(goal-presence,-dt/6,dt/6)
      if(!presence && !goal) return void end()
      const {name}=current, {length}=rules[name], t=(hours-current.begin)/length, s=slope[name]
      const share=presence*smooth(t,0,s)*(1-smooth(t,1-s,1))
      hush.value=quiet[name]*share
      if(!share) return
      eye.set(...f.eye)
      uShare.value=share
      uSeconds.value=t*length*120
      lay(name,uSeconds.value,t,f)
      if(name==='fleet') ships.draw(f,uSeconds.value,t)
      image.value=f.input
      vectors.value=f.targets.surface
      cameraWorld.value=f.camera.matrixWorld
      quad.material=materials[name]
      f.renderer.setRenderTarget(target)
      quad.render(f.renderer)
      return target.texture
    },
    dispose() {
      end()
      ships.dispose()
      for(const material of Object.values(materials)) material.dispose()
      quad.dispose()
    },
  }
  const query=new URLSearchParams(location.search).get('sky') as Name | null
  if(query) sky.force(query)
  return {passes:[sky]}
}
