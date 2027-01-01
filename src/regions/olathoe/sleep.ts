import { MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type BufferGeometry } from 'three'
import type { MeshBVH } from 'three-mesh-bvh'
import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import type { RenderPass } from '../../render/graph.ts'
import { plain, type SurfaceMaterial } from '../../render/material.ts'
import { release } from '../../travel/shapes.ts'
import { pole, tower } from './plan.ts'

function wind(ctx:AudioContext,bus:GainNode) {
  const rng=random('Lomar')
  const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const pcm=buffer.getChannelData(0)
  for(let j=0;j<pcm.length;j++) pcm[j]=2*rng()-1
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  filter.type='bandpass'
  filter.frequency.value=395
  filter.Q.value=1.94
  source.buffer=buffer
  source.loop=true
  source.connect(filter).connect(gain).connect(bus)
  gain.gain.value=0
  source.start()
  return {
    blow(t:number,awake:boolean) {
      const gust=.66+.18*Math.cos(.7*t)+.16*Math.sin(.42*t)
      filter.frequency.setTargetAtTime(126+434*gust,ctx.currentTime,.24)
      gain.gain.setTargetAtTime(awake?.58*gust:0,ctx.currentTime,.32)
    },
    dispose(){source.stop();source.disconnect();filter.disconnect();gain.disconnect()},
  }
}

export async function watcher({site,root,gpu,events}:SiteRuntime,show:(ice:boolean)=>void) {
  const lid=new Mesh(new PlaneGeometry(2,2),new MeshBasicMaterial())
  lid.renderOrder=1000
  lid.frustumCulled=lid.visible=false
  const closed={value:0}
  const mat=await gpu.mesh(lid,{site,factory:ctx=>{
    ctx.uniforms.closed=closed
    return {...plain(ctx),alpha:'black',
      vertex:`void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        p=transpose(mat3(viewMatrix))*vec3(p.x/projectionMatrix[0].x,p.y/projectionMatrix[1].y,-1.)-modelMatrix[3].xyz;
      }`,
      surface:`uniform float closed;
        float black;
        vec3 surface(){
          vec2 q=vUv*2.-1.;
          float edges=abs(q.y+.039)+.29*q.x*q.x;
          black=smoothstep(1.1-1.58*closed,1.52-1.61*closed,edges);
          return vec3(.0002,.0001,.0005);
        }`}
  }})
  mat.depthTest=false
  root.add(lid)
  const ray=new Vector3(),star=new Vector3(...pole)
  let ice=false,held=0,blink=0,armed=true
  let fade:RenderPass|undefined
  let gaze=0
  let gust:ReturnType<typeof wind>|undefined
  let sleeping:MeshBVH[]=[]
  function exchange(lower:boolean) {
    const {game,ui}=window.dreamlands
    const {sim,stream}=game!
    const trees=stream.entries.find(e=>e.site.id===site.id)!.stream.colliders
    ice=window.dreamlands.state.ice=!ice
    if(ice) {
      // The first tree is shared: each stump is inside its living pillar.
      sleeping=trees.splice(1)
      if(ui) gust??=wind(ui.audio.ctx,ui.audio.mix.motion)
      events.emit('sound',{site:site.id,name:'wind'})
    } else {
      trees.push(...sleeping)
      sleeping=[]
    }
    if(lower) {
      const p=sim.position
      if(ice) p.y=site.origin[1]
      else p.set(site.origin[0]+tower[0],site.origin[1]+tower[1],site.origin[2]+tower[2])
      sim.velocity.setScalar(0)
    }
    show(ice)
    events.emit('event',{site:site.id,name:ice?'ice':'olathoe'})
  }
  function update(seconds:number,time:number) {
    const view=window.dreamlands
    if(!view?.game) return
    const {sim}=view.game,p=sim.position
    const x=p.x-site.origin[0],z=p.z-site.origin[2]
    const away=sim.frame!=='surface'||x*x+z*z>295**2
    if(!ice && !away && view.state.ice) {
      armed=false
      exchange(false)
    }
    const dx=x-tower[0],dz=z-tower[2]
    const platform=Math.abs(p.y-site.origin[1]-tower[1])<.24 && Math.abs(dx)<14 && Math.abs(dz)<14
    const projection=view.camera.getWorldDirection(ray).dot(star)
    gaze=!away&&(ice||platform)?MathUtils.smoothstep(ray.y,.61,.86):0
    if(gaze>0&&!fade) {
      // Looking vertically folds the boom under the cloak. The actor writes
      // its own distance fade after tick, before the two geometry passes.
      const mesh=view.scene.getObjectByName('dreamer') as Mesh<BufferGeometry,SurfaceMaterial>
      const opacity=mesh.material.uniforms.opacity
      fade={stage:'shadow',render(){opacity.value*=1-gaze},setSize(){},dispose(){}}
      view.graph.passes.push(fade)
    }
    if(ice&&away) exchange(false)
    gust?.blow(time,ice&&seconds>0)
    if(away) {
      held=blink=0
      armed=true
      lid.visible=false
      return
    }
    if(blink>0) {
      const at=blink
      blink+=seconds
      closed.value=MathUtils.smoothstep(blink,0,1.4)*(1-MathUtils.smoothstep(blink,2.19,3.41))
      if(at<1.8&&blink>=1.8) exchange(true)
      if(blink>3.41) { blink=0; lid.visible=false }
      return
    }
    if(projection<.91) armed=true
    const standing=sim.mode==='walk'&&sim.world.contact.grounded&&sim.speed<.36
    const opening=Math.hypot(dx,dz+16*star.z/star.y)<3.7 || Math.max(Math.abs(dx),Math.abs(dz-1.63))>8.3
    held=standing && (ice||platform&&opening) && armed && projection>.979?held+seconds:0
    if(held>=3.3) {
      armed=false
      blink=.001
      lid.visible=true
      held=0
      events.emit('event',{site:site.id,name:'slumber'})
    }
  }
  return {update,dispose(){
    if(fade) {
      const passes=window.dreamlands.graph.passes
      passes.splice(passes.indexOf(fade),1)
    }
    for(const tree of sleeping) tree.geometry.dispose()
    gust?.dispose()
    release(lid)
  }}
}
