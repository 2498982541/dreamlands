import { Matrix4, Mesh, Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { measure, type Capture } from './metric.ts'

export function capture({ graph, camera, eye }: Pick<Window['dreamlands'], 'graph' | 'camera' | 'eye'> = window.dreamlands): Capture {
  const { buffers, renderer } = graph
  const { width, height } = buffers.visibility
  const gl = renderer.getContext() as WebGL2RenderingContext
  const size = width*height
  const data = new Float32Array(size*4), integers = new Uint32Array(size*4)
  const ids = new Uint32Array(size), z = new Float32Array(size), tone = new Float32Array(size)
  renderer.setRenderTarget(buffers.visibility)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,integers)
  gl.readBuffer(gl.COLOR_ATTACHMENT1)
  gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,data)
  for (let i=0; i<size; i++) {
    ids[i] = integers[4*i]
    z[i] = data[4*i]
  }
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  // Measure the linear colour pass before static paper, outlines and sRGB.
  renderer.setRenderTarget(null)
  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbo)
  const { __webglTexture } = renderer.properties.get(graph.colour.texture) as { __webglTexture: WebGLTexture }
  gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,__webglTexture,0)
  gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,data)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
  gl.deleteFramebuffer(fbo)
  for (let i=0; i<size; i++) tone[i] = .2126*data[4*i]+.7152*data[4*i+1]+.0722*data[4*i+2]
  if (gl.getError()) throw new Error('Visibility readback failed')
  return { width,height,ids,z,tone,world: new Matrix4().copy(camera.matrixWorld).setPosition(eye),
    projection: graph.projection.clone() }
}

export async function paths() {
  const { viewpoint, graph, scene, camera, eye, draw, stream } = window.dreamlands
  const { site } = viewpoint()
  const target = new Vector3(...localToFrame(site,site.views[0].target))
  const start = eye.clone(), orientation = camera.quaternion.clone()
  const up = new Vector3(0,1,0)
  const results = []
  function sequence(name: string, steps: number, move: (i: number) => void) {
    let previous: Capture
    for (let i=0; i<=steps; i++) {
      eye.copy(start)
      camera.quaternion.copy(orientation)
      move(i)
      draw(0)
      const current = capture()
      if (i) results.push({ name, step: i, ...measure(previous!,current) })
      previous = current
    }
  }
  const pan = (i: number) => camera.rotateY(i*.0034)
  sequence('pan',3,pan)
  sequence('orbit',3,i => {
    eye.sub(target).applyAxisAngle(up,.009*i).add(target)
    camera.lookAt(target.clone().sub(eye))
  })
  if (site.id==='_lab-border') {
    sequence('crossing',12,i => { eye.x += 14*(i-6) })
  } else {
    sequence('dolly',8,i => {
      eye.sub(target).multiplyScalar(2**(-i/8)).add(target)
    })
  }
  if (site.id==='_lab-carved') {
    scene.traverseVisible(obj => {
      if (!(obj instanceof Mesh)) return
      obj.material.fragmentShader = obj.material.coverage + `
        out vec4 frag;
        void main() { frag=vec4(vec3(.5+.47*sin(gl_FragCoord.x*1.2)),1.); }
      `
      obj.material.needsUpdate = true
    })
    sequence('screen hatch',2,pan)
    await switchLevel(0,true)
  }

  async function switchLevel(level: 0|1, reload=false) {
    if (reload) stream.unload()
    const job = stream.request(level)
    while (stream.state!=='active') {
      await new Promise(requestAnimationFrame)
      if (graph.gpu.queue.pendingCount) graph.render(scene,camera,viewpoint())
    }
    await job
    stream.rebase(eye.toArray(),1)
    scene.updateMatrixWorld()
    graph.render(scene,camera,viewpoint())
  }
  eye.copy(start)
  camera.quaternion.copy(orientation)
  draw(0)
  const base = capture()
  await switchLevel(1)
  if (stream.lod!==1) throw new Error('Missing LOD change')
  results.push({ name: 'LOD', step: 1, ...measure(base,capture()) })
  return results
}

export function landPaths() {
  const { draw } = window.relief
  const results: Awaited<ReturnType<typeof paths>> = []
  function sequence(name: string, steps: number, move: (i: number) => Parameters<typeof draw>) {
    let previous: Capture
    for (let i=0; i<=steps; i++) {
      draw(...move(i))
      const current = capture(window.relief)
      if (i) results.push({ name, step: i, ...measure(previous!,current) })
      previous = current
    }
  }
  for(const [x,y,z] of [[16000,33.98,-1600],[16384,36.1675,-1600],[-16000,59.98,-4600]]) {
    const offsets=[-.108,-.055,-.002,.001,.004,.057,.11]
    sequence('rebase '+x,6,i=>[[x+offsets[i],y,z],[.31,-.76,-1],'surface',50])
  }
  sequence('Leng pan',4,i => [[3465,499,-5412],[-.64+.006*i,-.19,1],'surface',49])
  sequence('Skai dolly',8,i => {
    const distance = 2**(-i/8)
    return [[-1344+26*(1-distance),39+18*distance,3590-37*(1-distance)],[26,-18,-37],'surface',58]
  })
  sequence('Ngranek orbit',4,i => {
    const a=.014*i-.58, x=1520*Math.sin(a), z=1520*Math.cos(a)
    return [[1200+x,790,9185+z],[-x,-231,-z],'surface',56,17.35]
  })
  sequence('forest crossing',12,i => [[-1180+18*i,98,2790],[1,-.64,-.27],'surface',60])
  sequence('coast flight',4,i => [[-397+4*i,122,2041],[1,-.16,-.19],'surface',62])
  return results
}
