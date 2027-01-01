import { cloudWind } from '../../render/clouds/wind.ts'
import { BackSide, Color, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, type Object3D, type Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { plain, SurfaceMaterial } from '../../render/material.ts'
import { nearFirst } from './gilt.ts'
import { release } from '../../travel/shapes.ts'

export async function grey(rt:SiteRuntime,reach:number) {
  const {light,origin}=rt.site,air=new Color(light.horizon),sky=new Color(light.ambient)
  const sortWalls=nearFirst(rt)
  const deck=new Mesh(new SphereGeometry(1,32,18),new MeshBasicMaterial())
  rt.root.renderOrder=-1
  deck.name='firmament'
  deck.renderOrder=99
  await rt.gpu.mesh(deck,{site:rt.site,factory:ctx=>({...plain(ctx),side:BackSide,
    surface:`
      uniform mat4 viewMatrix;
      uniform float uTime;
      uniform highp sampler2D uNoise;
${cloudWind}
      vec3 surface(){
        vec3 ray=normalize(vView)*mat3(viewMatrix);
        ray=cloudRay(ray,uTime);
        vec2 p=ray.xz/(max(ray.y,0.)+.28);
        p.y+=.37*ray.y;
        vec2 a=texture(uNoise,p*.017).rg;
        vec2 b=texture(uNoise,p*.044+.0012*a).ba;
        vec2 c=texture(uNoise,p*.14+.002*b).gr;
        float veil=dot(vec3(a.x+b.y,b.x+c.y,c.x+a.y),vec3(.47,.25,.28))*.5;
        float cells=texture(uNoise,p*.51+.1*a).r;
        float bank=.23+.41*smoothstep(.23,.81,.88*veil+.12*cells)-.16*smoothstep(.04,.78,ray.y);
        return vec3(.78,.84,.96)*bank;
      }`})})
  rt.root.add(deck)
  let cloth:Vector3|undefined
  const garments=new Map<Object3D,number>()
  function order(inside:boolean) {
    for(const [layer,normal] of garments) layer.renderOrder=inside?-3:normal
  }
  const off=beforePlants(rt.gpu,({eye,frame,scene,uniforms:u})=>{
    if(frame!=='surface') {order(false);return}
    const d=Math.hypot(eye[0]-origin[0],eye[1]-origin[1],eye[2]-origin[2])
    if(d>reach*1.31&&rt.root.visible&&rt.root.parent!.visible) {
      rt.root.visible=false
      rt.root.parent!.getObjectByName('offshore')!.visible=true
    }
    if(rt.root.visible) sortWalls()
    const k=1-MathUtils.smoothstep(d,reach*.98,reach*1.295)
    deck.visible=k>0&&eye[1]>0
    if(!deck.visible) {order(false);return}
    const r=reach*1.37/(k*k)
    deck.scale.set(r,.665*r,r)
    deck.updateMatrixWorld()
    u.uAmbient.value.lerp(sky,k)
    u.uHorizon.value.lerp(air,k)
    u.uDirect.value.multiplyScalar(1-k)
    u.uHazeDistance.value=1/MathUtils.lerp(1/u.uHazeDistance.value,1/light.hazeDistance,k)
    // The quarry and the sentinels are pinned by the journey. Their routes and
    // collision stay resident under the cloud, only their far outline is needed.
    const game=window.dreamlands?.game
    if(!game) return
    // The quarry's engraved terrain mask extends across the harbour. The
    // traveller gets a fresh style vector from the land on each prepare.
    if(rt.site.id!=='selarn') {
      if(!cloth) {
        // Ogrothan can also have a baked group called dreamer in residence.
        for(const actor of scene.getObjectsByProperty('name','dreamer')) {
          if(!(actor instanceof Mesh&&actor.material instanceof SurfaceMaterial&&actor.material.uniforms.styles)) continue
          cloth=actor.material.uniforms.styles.value as Vector3
          if(rt.site.id==='inganok') garments.set(actor.parent!,actor.parent!.renderOrder)
        }
      }
      // Backed against the shrine, the cloak covers much of the lower town.
      // Give its opaque fragments the first turn at the depth buffer.
      order(true)
      cloth!.x*=1-.94*k
    }
    for(const {site,stream} of game.stream.entries) {
      if(site.frame!==frame||!stream.root.visible||site.id===rt.site.id) continue
      const distance=stream.root.position.length()
      // The pass begins behind Urg, where the cloud of Inganok still reaches. The land there is cut open
      // for its rock, and without the rock one looks into the holes.
      if(site.id==='onyx-path'&&distance<840) continue
      if(distance>site.radius+r+d) stream.root.visible=false
      else if(distance>Math.min(r,reach*2)) stream.rebase(eye,rt.gpu.quality.lodScale,false)
    }
  })
  return ()=>{off();order(false);release(deck)}
}
