import type { Ground } from '../stream/behind.ts'
import type { Quality } from '../core/quality.ts'
import {
  DataTexture, FloatType, HalfFloatType, InstancedBufferGeometry, WebGLRenderTarget, RGBAFormat, InstancedMesh, Mesh, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, SkinnedMesh, type Scene,
  type BufferGeometry, type Material, type Texture, type WebGLRenderer,
} from 'three'
import type { Chunk } from '../core/assets.ts'
import type { RealmId, SiteDef } from '../core/site.ts'
import { native } from '../core/mesh.ts'
import { UploadQueue } from '../stream/uploads.ts'
import { meshUniforms, plain, SurfaceMaterial, type Drawable, type MaterialFactory } from './material.ts'
import type { Targets } from './targets.ts'
import type { FrameUniforms } from './uniforms.ts'

interface Binding {
  site: SiteDef
  textures?: ReadonlyMap<string,Texture>
  factory?: MaterialFactory
  signal?: AbortSignal
  chunk?: Pick<Chunk,'name'|'offset'|'layers'>
}

function geometryBytes(geometry: BufferGeometry) {
  const buffers = new Set(Object.values(geometry.attributes).map(a => 'data' in a ? a.data : a))
  if (geometry.index) buffers.add(geometry.index)
  return [...buffers].reduce((sum,b) => sum + b.array.byteLength, 0)
}

export function resources(renderer: WebGLRenderer, targets: Targets, frame: FrameUniforms, depth: string,
  materials: Partial<Record<RealmId, MaterialFactory>>, quality:Quality, film=false) {
  const queue = new UploadQueue()
  const camera = new PerspectiveCamera()
  const resident = new WeakSet<BufferGeometry>()
  const layouts = new Set<string>()
  const compiling = new Map<string,Promise<void>>(), warming = new Map<string,Promise<void>>()
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile')
  const pendingBones = new Set<DataTexture>()

  function layout(shader:SurfaceMaterial) {
    return JSON.stringify(shader.visibility.defines) + shader.vertexShader + shader.fragmentShader
  }

  // One by one the full-screen programs take the driver seconds. Side by side they
  // are done before the towns are.
  async function link(screens:RawShaderMaterial[]) {
    if(parallel) await renderer.compileAsync(new Mesh(new PlaneGeometry(),screens),camera)
  }

  // The first use of a program asks the graphics process for its names and waits until that has done
  // all it was given. Directly after the wait for an earlier picture there is nothing left to wait for.
  const introduced=(material:Material)=>queue.first(()=>{
    // Its place may have been left in the meantime.
    const {currentProgram}=renderer.properties.get(material) as {currentProgram?:{getUniforms():void}}
    currentProgram?.getUniforms()
  })

  function texture(image: Texture, bytes: number, signal?:AbortSignal) {
    return queue.schedule(bytes, () => {
      image.needsUpdate = true
      renderer.initTexture(image)
      image.addEventListener('dispose', queue.reserve('textures',bytes))
    },signal)
  }

  // The isolated viewer has no game roster. Keep its programs through
  // controlled unloads without retaining meshes, site uniforms or textures.
  const programs=new Map<string,RawShaderMaterial>()
  function retain(scene:Scene) {
    scene.traverse(object=>{
      if (!(object instanceof Mesh) || !(object.material instanceof SurfaceMaterial)) return
      for (const {defines,vertexShader,fragmentShader,glslVersion} of [object.material,object.material.visibility,object.material.caster]) {
        const key=JSON.stringify(defines)+vertexShader+fragmentShader
        if (programs.has(key)) continue
        const material=new RawShaderMaterial({defines,vertexShader,fragmentShader,glslVersion})
        renderer.compile(new Mesh(object.geometry,material),camera)
        programs.set(key,material)
      }
    })
  }
  // Bind the colour VAO during the same upload as the ID pass. Avoid
  // resolving the full multisample surface once per newly streamed mesh.
  const swatch=new WebGLRenderTarget(1,1,{ type:HalfFloatType, depthBuffer:false })
  const releaseSwatch=queue.reserve('targets',8)
  // What all places share, such as the leaves of the plants, belongs to no site. It goes with the card.
  const stock:(()=>void)[]=[]
  function keep(release:()=>void) { stock.push(release) }
  // Known once the world is open. Until then nothing hides behind it.
  const ground:{height:Ground}={height:()=>-Infinity}
  function dispose() {
    for(const release of stock) release()
    frame.uMatColour.value?.dispose()
    frame.uMatRelief.value?.dispose()
    queue.collect()
    for(const program of programs.values()) program.dispose()
    swatch.dispose()
    releaseSwatch()
  }

  // r188 updates its own bone texture per render. Sample one queued pose for both passes.
  function pose(object: SkinnedMesh, image: DataTexture) {
    if (pendingBones.has(image)) return
    pendingBones.add(image)
    void queue.schedule(image.image.data!.byteLength, () => {
      if (!pendingBones.delete(image)) return
      object.skeleton.update()
      image.needsUpdate = true
      renderer.initTexture(image)
    },undefined,true)
  }

  // A zero-range render transfers dirty attributes and indices even when culled.
  // The first draw of a program may wait a tenth of a second for the driver. While the world is
  // seen, its three programs take their first draws in frames of their own.
  function flush(object:Drawable,warm=false,only?:'visibility'|'colour'|'caster') {
    const {geometry,material}=object
    const { start, count } = geometry.drawRange
    const { frustumCulled, children, visible: shown } = object
    const target = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel()
    object.children = []
    object.visible = true
    object.frustumCulled = false
    const shader = material as SurfaceMaterial
    const gl = renderer.getContext() as WebGL2RenderingContext
    const instances=geometry instanceof InstancedBufferGeometry && geometry.instanceCount===0
    if (warm && instances) geometry.instanceCount=1
    if (warm) gl.enable(gl.RASTERIZER_DISCARD)
    geometry.setDrawRange(0,warm ? 3 : 0)
    if (!only || only==='visibility') {
      object.material = shader.visibility
      shader.visibility.visible=true
      renderer.setRenderTarget(targets.visibility)
      renderer.render(object,camera)
      shader.visibility.visible=shader.seen
      object.material = material
    }
    if (only) {
      if (only!=='visibility') {
        renderer.setRenderTarget(swatch)
        const shown=material.visible
        object.material = only==='caster' ? shader.caster : material
        material.visible = true
        renderer.render(object,camera)
        material.visible = shown
        object.material = material
      }
    } else if (warm || queue.controlled && (!material.visible || object instanceof InstancedMesh)) {
      renderer.setRenderTarget(swatch)
      if (warm && shader.caster.visible) {
        object.material = shader.caster
        renderer.render(object,camera)
        object.material = material
      }
      material.visible = true
      renderer.render(object,camera)
    } else if (!material.visible) renderer.compile(object,camera)
    if (warm) gl.disable(gl.RASTERIZER_DISCARD)
    if (warm && instances) geometry.instanceCount=0
    geometry.setDrawRange(start,count)
    object.frustumCulled = frustumCulled
    object.visible = shown
    object.children = children
    renderer.setRenderTarget(target,face,mip)
  }

  // ANGLE only compiles the native input layout after a nonempty draw.
  // Warm each program and layout before the first camera turn. A game that begins
  // at the Gate first sees the upper world when it comes out of the hollow oak.
  async function upload(object: Drawable, visible = object.material.visible, signal?:AbortSignal) {
    const { geometry, material } = object
    const first = !resident.has(geometry)
    const bytes = first ? geometryBytes(geometry) : 0
    resident.add(geometry)
    let key = '', warm = false, staged = false, others:Promise<void> | undefined
    const instances = object instanceof InstancedMesh
      ? object.instanceMatrix.array.byteLength + (object.instanceColor?.array.byteLength ?? 0) : 0
    await queue.schedule(bytes + instances, () => {
      if (first) {
        const free = queue.reserve('geometry',bytes)
        geometry.addEventListener('dispose', function release() {
          resident.delete(geometry)
          geometry.removeEventListener('dispose',release)
          free()
        })
      }
      if (instances) object.addEventListener('dispose',queue.reserve('geometry',instances))
      const shader=material as SurfaceMaterial
      warm = object.parent?.name === 'hull'
      if (!shader.defines.USE_INSTANCING || instances) {
        key = layout(shader)
        warm = !layouts.has(key)
        layouts.add(key)
      }
      staged = warm && queue.controlled
      others = warming.get(key)
      flush(object,warm,staged ? 'visibility' : undefined)
      material.visible = visible && !staged && !others
      if (staged) warming.set(key,rest(object,signal).finally(()=>warming.delete(key)))
    },signal)
    if (staged) others = warming.get(key)
    if (others) {
      await others
      material.visible = visible
    }
  }
  async function rest(object:Drawable,signal?:AbortSignal) {
    const {caster}=object.material as SurfaceMaterial
    for (const pass of caster.visible ? ['colour','caster'] as const : ['colour'] as const)
      await queue.turn(()=>{ if (!signal?.aborted) flush(object,true,pass) })
  }

  async function mesh(object: Drawable, { site, textures = new Map(), chunk, signal, factory = materials[site.realm.id] ?? plain }: Binding) {
    if (chunk) native(object.geometry,'position','inkTone')
    const uniforms = meshUniforms(frame,site,object,chunk)
    const material = new SurfaceMaterial({ site, object, chunk, depth, uniforms, textures },factory)
    const visible = object.material.visible
    object.material = material
    material.visible = false
    // A synchronous first draw waits for the entire ANGLE link inside one
    // upload. Let the old LOD draw while the programs link in parallel. The very
    // first start links nearly two hundred of them, one by one more than a minute.
    if (parallel) {
      const key=layout(material)
      if (!layouts.has(key)) {
        if (!compiling.has(key)) {
          const all=new Mesh(object.geometry,material.caster.visible ? [material.visibility,material,material.caster] : [material.visibility,material])
          const linking=renderer.compileAsync(all,camera)
          // Whoever comes back to a place would link its programs again, in the frame that shows it.
          for (const m of all.material) (renderer.properties.get(m) as {currentProgram:{usedTimes:number}}).currentProgram.usedTimes++
          // Linked is not finished: for a while longer the driver builds the program in the
          // background, and a frame that asks for it waits for it.
          compiling.set(key,linking.then(async ()=>{
            if (queue.controlled) {
              await new Promise(done=>setTimeout(done,2500))
              await Promise.all(all.material.map(introduced))
            }
            compiling.delete(key)
          }))
        }
        await compiling.get(key)
      }
    }
    if (object instanceof SkinnedMesh) {
      const skeleton = object.skeleton
      if (!skeleton.boneTexture) skeleton.computeBoneTexture()
      skeleton.update()
      const { data, width, height } = skeleton.boneTexture!.image
      const image = new DataTexture(data,width,height,RGBAFormat,FloatType)
      material.uniforms.uBones = { value: image }
      material.addEventListener('dispose', () => {
        pendingBones.delete(image)
        image.dispose()
      })
      await texture(image,data!.byteLength)
    }
    await upload(object,visible,signal)
    return material
  }
  return { renderer, depth, link, film, quality, budget:quality.budget, frame, queue, retain, keep, ground, dispose, flush, mesh, texture, pose, upload }
}
export type Resources = ReturnType<typeof resources>
